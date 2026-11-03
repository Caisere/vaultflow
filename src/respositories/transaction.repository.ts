import { pool } from "../lib/db";
import { AuthenticateApiKeyDBData } from "../types";

export async function getAuthenticateApiKey(
  keyIdentifier: string,
): Promise<AuthenticateApiKeyDBData> {
  const result = await pool.query<AuthenticateApiKeyDBData>(
    `
        SELECT ak.id AS api_key_id, ak.merchant_id, ak.status, ak.environment, ak.secret_hash, ak.revoked_at, ak.expires_at, m.status AS merchant_status 
        FROM api_keys as ak
        INNER JOIN merchants AS m ON m.id = ak.merchant_id 
        WHERE key_identifier = $1
      `,
    [keyIdentifier],
  );

  return result.rows[0];
}
