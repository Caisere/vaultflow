import { AppError } from "../lib/appError";
import { pool } from "../lib/db";
import {
  generateInvitationToken,
  generateMerchantSlug,
  hashSecret,
  // hashToken,
  isDuplicateMembershipError,
  isDuplicateSlugError,
  normalizedEmail,
} from "../lib/helper";
import { sendInvitationMail } from "../queues/invitation.email.queue";
import {
  createMerchant,
  createMerchantInvitation,
  createMerchantMembership,
  deleteMerchantMembership,
  fetchMerchantMembers,
  fetchMyMerchants,
  findInvitationByTokenHash,
  findMerchantByUserIdAndMerchantId,
  updateInvitationAcceptedAt,
} from "../respositories/merchant.respository";
import { Merchant, MerchantMemberShip, Merchants } from "../types";

const SLUG_MAX_ATTEMPTS = 3;

export async function createMerchantService(
  name: string,
  role: string,
  userId: string,
): Promise<Merchant> {
  const client = await pool.connect();

  try {
    for (let attempt = 1; attempt <= SLUG_MAX_ATTEMPTS; attempt++) {
      try {
        await client.query("BEGIN");

        const merchant = await createMerchant(
          client,
          name,
          generateMerchantSlug(name),
        );

        await createMerchantMembership(client, merchant!.id, userId, role);

        await client.query("COMMIT");

        return merchant;
      } catch (error) {
        await client.query("ROLLBACK");

        if (!isDuplicateSlugError(error)) throw error;
      }
    }

    throw new AppError(500, "Unable to generate a unique merchant slug");
  } finally {
    client.release();
  }
}

export async function getMyMerchants(userId: string): Promise<Merchants[]> {
  const merchant = await fetchMyMerchants(userId);
  if (!merchant) {
    throw new AppError(404, "No merchants found");
  }
  return merchant;
}

export async function membershipInvitation(
  merchantId: string,
  email: string,
  role: string,
  expiresAt: string,
  userId: string,
): Promise<void> {
  const membership = await findMerchantByUserIdAndMerchantId(
    userId,
    merchantId,
  );

  if (!membership || !["OWNER", "ADMIN"].includes(membership.role)) {
    throw new AppError(
      403,
      "You are not authorized to invite members to this merchant.",
    );
  }

  const { token, tokenHash } = generateInvitationToken();

  // TO DO: ill like to make the membership and create a one db call
  const invite = await createMerchantInvitation(
    merchantId,
    userId,
    email,
    role,
    tokenHash,
    expiresAt,
  );

  if (!invite) {
    throw new AppError(500, "failed to create invitation record");
  }

  await sendInvitationMail(
    membership.name,
    invite.email,
    invite.role,
    token,
    invite.expires_at,
  );
}

export async function acceptInvitation(
  userEmail: string,
  userId: string,
  token: string,
): Promise<void> {
  const tokenHash = hashSecret(token);

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // find invitation record by invitation hashToken
    const invitation = await findInvitationByTokenHash(client, tokenHash);

    if (!invitation) {
      throw new AppError(404, "Invitation not found");
    }

    if (normalizedEmail(userEmail) !== normalizedEmail(invitation.email)) {
      throw new AppError(
        400,
        "This invitation was sent to a different email address.",
      );
    }

    if (invitation.accepted_at) {
      throw new AppError(
        400,
        "Invitation has already been accepted. Proceed to dashboard to see merchant environment",
      );
    }

    if (invitation.expires_at < new Date()) {
      throw new AppError(
        400,
        "Invitation link has expired, please contact the merchant to resend a new invitation link",
      );
    }

    // create membership
    await createMerchantMembership(
      client,
      invitation.merchant_id,
      userId,
      invitation.role,
    );

    // update invitation accpeted_at
    await updateInvitationAcceptedAt(client, invitation.id);

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");

    if (isDuplicateMembershipError(error)) {
      throw new AppError(409, "You're already a member of this merchant");
    }

    throw error;
  } finally {
    client.release();
  }
}

export async function getMerchantMembers(
  merchantId: string,
  userId: string,
): Promise<MerchantMemberShip[]> {
  const membership = await findMerchantByUserIdAndMerchantId(
    userId,
    merchantId,
  );

  if (!membership || !["OWNER", "ADMIN"].includes(membership.role)) {
    throw new AppError(
      403,
      "You are not authorized to view members to this merchant.",
    );
  }

  const members = await fetchMerchantMembers(merchantId);

  if (!members || members.length === 0) {
    throw new AppError(404, "No members yet for this merchant");
  }

  return members;
}

export async function removeMerchantMember(
  authUserId: string,
  merchantId: string,
  userId: string,
): Promise<void> {
  const membership = await findMerchantByUserIdAndMerchantId(
    authUserId,
    merchantId,
  );

  if (!membership || !["OWNER"].includes(membership.role)) {
    throw new AppError(
      403,
      "You are not authorized to remove members from this merchant. Please, contact your organization owner to help perform this action",
    );
  }

  const deletedRecord = await deleteMerchantMembership(merchantId, userId);

  if (!deletedRecord) {
    throw new AppError(
      404,
      "The specified user is not a member of this merchant",
    );
  }
}
