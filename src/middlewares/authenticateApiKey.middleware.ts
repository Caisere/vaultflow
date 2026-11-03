import { NextFunction, Request, Response } from "express";
import { confirmIsValidApiKey } from "../lib/helper";
import { getAuthenticateApiKey } from "../respositories/transaction.repository";

export async function authenticateApiKey(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const authorization = req.headers?.authorization;

    if (!authorization?.startsWith("Bearer ")) {
      res.status(401).json({
        success: false,
        message: "Unauthorized!. API key is required",
      });
      return;
    }

    const apiKey = authorization.split(" ")[1].slice(8);
    const [keyIdentifier, secret] = apiKey.split("_");

    if (!keyIdentifier || !secret || apiKey.split("_").length !== 2) {
      res.status(401).json({
        success: false,
        message: "Invalid API key",
      });
      return;
    }

    const apiKeyRecord = await getAuthenticateApiKey(keyIdentifier);

    if (!apiKeyRecord) {
      res.status(401).json({
        success: false,
        message: "Invalid API key.",
      });
      return;
    }

    const isValidApiKey = confirmIsValidApiKey(
      secret,
      apiKeyRecord.secret_hash,
    );

    if (!isValidApiKey) {
      res.status(401).json({
        success: false,
        message: "Invalid API key.",
      });
      return;
    }

    if (apiKeyRecord.status !== "ACTIVE" || apiKeyRecord.revoked_at !== null) {
      res.status(401).json({
        success: false,
        message: "API key is inactive.",
      });
      return;
    }

    if (
      apiKeyRecord.expires_at &&
      apiKeyRecord.expires_at.getTime() < Date.now()
    ) {
      res.status(401).json({
        success: false,
        message: "API key has expired.",
      });
      return;
    }

    if (apiKeyRecord.merchant_status !== "ACTIVE") {
      res.status(403).json({
        message: "Merchant account is not active.",
      });
      return;
    }
    req.merchant = {
      merchantId: apiKeyRecord.merchant_id,
      apiKeyId: apiKeyRecord.api_key_id,
      environment: apiKeyRecord.environment,
    };
    next();
  } catch (error) {
    next(error);
  }
}
