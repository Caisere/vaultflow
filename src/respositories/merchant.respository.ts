import { PoolClient } from "pg";
import {
  AcceptInvitationData,
  Merchant,
  MerchantMemberShip,
  Merchants,
} from "../types";
import { pool } from "../lib/db";

export async function createMerchant(
  client: PoolClient,
  name: string,
  slug: string,
): Promise<Merchant> {
  const result = await client.query<Merchant>(
    `
      INSERT INTO merchants (name, slug)
      VALUES ($1, $2)
      RETURNING id, name, slug, status
    `,
    [name, slug],
  );

  return result.rows[0] ?? null;
}

export async function createMerchantMembership(
  client: PoolClient,
  merchantId: string,
  userId: string,
  role: string,
): Promise<{ id: string } | null> {
  const result = await client.query(
    `
      INSERT INTO merchant_memberships (merchant_id, user_id, role)
      VALUES ($1, $2, $3)
      RETURNING id
    `,
    [merchantId, userId, role],
  );

  return result.rows[0] ?? null;
}

export async function fetchMyMerchants(userId: string): Promise<Merchants[]> {
  const result = await pool.query(
    `
      SELECT m.id, m.name, m.slug, m.status, mm.role
      FROM merchant_memberships AS mm
      LEFT JOIN merchants AS m ON m.id = mm.merchant_id
      WHERE mm.user_id = $1
      ORDER BY m.name
    `,
    [userId],
  );

  return result.rows ?? null;
}

export async function findMerchantByUserIdAndMerchantId(
  userId: string,
  merchantId: string,
  client?: PoolClient,
): Promise<{ role: string; name: string }> {
  const queryClient = client ? client : pool;
  const result = await queryClient.query(
    `
      SELECT mm.role, m.name
      FROM merchant_memberships AS mm
      LEFT JOIN merchants AS m ON m.id = mm.merchant_id
      WHERE mm.merchant_id = $1
        AND mm.user_id = $2
    `,
    [merchantId, userId],
  );

  return result.rows[0] ?? null;
}

// ================================
// create merchant invitation data
// ================================
export async function createMerchantInvitation(
  merchantId: string,
  userId: string,
  email: string,
  role: string,
  tokenHash: string,
  expiresAt: string,
): Promise<{ email: string; role: string; expires_at: Date }> {
  const result = await pool.query(
    `
      INSERT INTO merchant_invitations (merchant_id, invited_by_user_id, email, role, token_hash, expires_at)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING email, role, expires_at
    `,
    [merchantId, userId, email, role, tokenHash, expiresAt],
  );

  return result.rows[0] ?? null;
}

export async function findInvitationByTokenHash(
  client: PoolClient,
  token: string,
): Promise<AcceptInvitationData | null> {
  const result = await client.query(
    `
      SELECT id, merchant_id, email, role, expires_at, accepted_at 
      FROM merchant_invitations
      WHERE token_hash = $1
      FOR UPDATE
    `,
    [token],
  );

  return result.rows[0] ?? null;
}

export async function updateInvitationAcceptedAt(
  client: PoolClient,
  id: string,
): Promise<boolean> {
  const result = await client.query(
    `
      UPDATE merchant_invitations
      SET accepted_at = NOW()
      WHERE id = $1
        AND accepted_at IS NULL
        AND expires_at > NOW()
      RETURNING id;
    `,
    [id],
  );

  return result.rowCount === 1;
}

export async function fetchMerchantMembers(
  merchantId: string,
): Promise<MerchantMemberShip[] | null> {
  const result = await pool.query(
    `
      SELECT mm.id, mm.user_id, mm.merchant_id, u.name, u.status, u.email, mm.role, mm.created_at, mm.updated_at
      FROM merchant_memberships AS mm
      LEFT JOIN users AS u ON u.id = mm.user_id
      WHERE merchant_id = $1
      ORDER BY role   
    `,
    [merchantId],
  );

  return result.rows ?? null;
}

export async function deleteMerchantMembership(
  merchantId: string,
  userId: string,
): Promise<{ user_id: string } | null> {
  const result = await pool.query<{ user_id: string }>(
    `
      DELETE FROM merchant_memberships
      WHERE merchant_id = $1
        AND user_id = $2
      RETURNING user_id
    `,
    [merchantId, userId],
  );

  return result.rows[0] ?? null;
}
