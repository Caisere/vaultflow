declare global {
  namespace Express {
    interface Request {
      refreshToken?: string;
      refreshPayload?: {
        id: string;
        email: string;
        status: string;
        jti: string;
      };
      user?: {
        id: string;
        email: string;
        status: string;
      };
    }
  }
}

export {};
