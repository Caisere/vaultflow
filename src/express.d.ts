import { AuthenticatedMerchant, RefreshPaylaod } from "./types";

declare global {
  namespace Express {
    interface Request {
      refreshToken?: string;
      refreshPayload?: RefreshPaylaod;
      user?: {
        id: string;
        email: string;
        status: string;
      };
      merchant?: AuthenticatedMerchant;
      idempotencyKey: string;
    }
  }
}

export {};
