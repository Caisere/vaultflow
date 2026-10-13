import { AppError } from "../lib/appError";
import { pool } from "../lib/db";
import {
  generateInvitationToken,
  generateMerchantSlug,
  isDuplicateSlugError,
} from "../lib/helper";
import { logger } from "../lib/logger";
import { sendInvitationMail } from "../queues/invitation.email.queue";
import {
  createMerchant,
  createMerchantInvitation,
  createMerchantMembership,
  fetchMyMerchants,
  findMerchantByUserIdAndMerchantId,
} from "../respositories/merchant.respository";
import { Merchant, Merchants } from "../types";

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
