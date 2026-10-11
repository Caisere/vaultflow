import { PoolClient } from "pg";
import { Merchant } from "../types";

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
