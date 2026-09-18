import { NextFunction, Request, Response, Router } from "express";
import { registerUser } from "../services/auth.services";

export const authRouters = Router();

// register user
authRouters.post(
  "/register",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { name, email, password } = req.body;

      await registerUser(name, email, password);

      res.status(201).json({
        success: true,
        message: "User Created Successfully. Please, login to continue",
      });
    } catch (error) {
      next(error);
    }
  },
);
