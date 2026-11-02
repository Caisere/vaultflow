import { AppError } from "../lib/appError";
import { pool } from "../lib/db";
import { generateApiKey } from "../lib/helper";
import {
  createKey,
  fetchApiKey,
  fetchApiKeys,
  revokeKey,
  selectApiKeyForUpdate,
} from "../respositories/api.key.respository";
import { findMerchantByUserIdAndMerchantId } from "../respositories/merchant.respository";
import {
  ApiKeyData,
  ApiKeyEnvironment,
  CreateApiKeyData,
  GetApiKeysQueryType,
  RevokeApiKeyData,
} from "../types";

const PERMITTED_ROLES = ["OWNER", "ADMIN", "DEVELOPER"];

type CreateApiKeyResponse = CreateApiKeyData & {
  api_key: string;
};

export async function createApiKey(
  name: string,
  environment: ApiKeyEnvironment,
  expiresAt: string | undefined,
  userId: string,
  merchantId: string,
): Promise<CreateApiKeyResponse> {
  const membership = await findMerchantByUserIdAndMerchantId(
    userId,
    merchantId,
  );

  if (!membership || !PERMITTED_ROLES.includes(membership.role)) {
    throw new AppError(
      403,
      "You do not have the permission to create api-key for this merchant.",
    );
  }

  const { keyIdentifier, keyPrefix, fullApiKey, hashSecretToken } =
    generateApiKey(environment);

  const expires = expiresAt ? new Date(expiresAt) : null;

  const keyDetails = await createKey(
    merchantId,
    name,
    keyIdentifier,
    keyPrefix,
    hashSecretToken,
    environment,
    userId,
    expires,
  );

  if (!keyDetails) {
    throw new AppError(
      500,
      "Failed to create API_KEY. Please, try again later",
    );
  }

  return { ...keyDetails, api_key: fullApiKey };
}

export async function getApiKeys(
  userId: string,
  merchantId: string,
  query: GetApiKeysQueryType,
) {
  const membership = await findMerchantByUserIdAndMerchantId(
    userId,
    merchantId,
  );

  if (!membership || !PERMITTED_ROLES.includes(membership.role)) {
    throw new AppError(
      403,
      "You do not have the permission to view api-keys of this merchant.",
    );
  }

  const rows = await fetchApiKeys(merchantId, query);

  if (rows.length === 0) {
    return { total: 0, apiKeys: [] };
  }

  const total = rows[0].total;
  const apiKeys = rows.map(({ total, ...apiKeyDetails }) => apiKeyDetails);

  return { total, apiKeys };
}

export async function getApiKey(
  userId: string,
  merchantId: string,
  apiKeyId: string,
): Promise<ApiKeyData> {
  const membership = await findMerchantByUserIdAndMerchantId(
    userId,
    merchantId,
  );

  if (!membership || !PERMITTED_ROLES.includes(membership.role)) {
    throw new AppError(
      403,
      "You do not have the permission to view this api-key details of this merchant.",
    );
  }

  const apiKeyDetails = await fetchApiKey(merchantId, apiKeyId);

  if (!apiKeyDetails) {
    throw new AppError(404, "Api-Key not found. Might have been deleted");
  }

  return apiKeyDetails;
}

export async function revokeApiKey(
  userId: string,
  merchantId: string,
  apiKeyId: string,
): Promise<RevokeApiKeyData> {
  const membership = await findMerchantByUserIdAndMerchantId(
    userId,
    merchantId,
  );

  if (!membership || !PERMITTED_ROLES.includes(membership.role)) {
    throw new AppError(
      403,
      "You do not have the permission to revoke this api-key for this merchant.",
    );
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const apiKey = await selectApiKeyForUpdate(merchantId, apiKeyId, client);

    if (!apiKey) {
      throw new AppError(404, "Api key not found");
    }

    if (apiKey.status === "REVOKED") {
      await client.query("COMMIT");
      return {
        ...apiKey,
        alreadyRevoked: true,
      };
    }

    const revokedKey = await revokeKey(merchantId, apiKeyId, userId, client);

    if (!revokedKey) {
      throw new AppError(500, "Api-key could not be revoked");
    }

    await client.query("COMMIT");

    return {
      ...revokedKey,
      alreadyRevoked: false,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function rotateApiKey(
  userId: string,
  merchantId: string,
  apiKeyId: string,
) {
  const membership = await findMerchantByUserIdAndMerchantId(
    userId,
    merchantId,
  );

  if (!membership || !PERMITTED_ROLES.includes(membership.role)) {
    throw new AppError(
      403,
      "You do not have the permission to rotate this api-key for this merchant.",
    );
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const retrievedApiKey = await selectApiKeyForUpdate(
      merchantId,
      apiKeyId,
      client,
    );

    if (!retrievedApiKey) {
      throw new AppError(404, "Api-keys not found for rotation");
    }

    if (retrievedApiKey.revoked_at) {
      throw new AppError(
        400,
        "Api-key already revoked. A revoke api-key cannot be rotated",
      );
    }

    if (retrievedApiKey.status === "INACTIVE") {
      throw new AppError(
        400,
        "Api_key in-active. An in-active key cannot be rotated",
      );
    }

    const { keyIdentifier, keyPrefix, fullApiKey, hashSecretToken } =
      generateApiKey(retrievedApiKey.environment);

    const revokedKey = await revokeKey(merchantId, apiKeyId, userId, client);

    if (!revokedKey) {
      throw new AppError(
        500,
        "Api-key could not be rotated. Please try again later.",
      );
    }

    const newExpiresAt = retrievedApiKey.expires_at
      ? new Date(
          Date.now() +
            (retrievedApiKey.expires_at.getTime() -
              retrievedApiKey.created_at.getTime()),
        )
      : null;

    const keyDetails = await createKey(
      merchantId,
      retrievedApiKey.name,
      keyIdentifier,
      keyPrefix,
      hashSecretToken,
      retrievedApiKey.environment,
      userId,
      newExpiresAt,
      client,
    );

    if (!keyDetails) {
      throw new AppError(
        500,
        "Failed to rotate Api_key. Please, try again later",
      );
    }

    await client.query("COMMIT");

    return { ...keyDetails, api_key: fullApiKey };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
