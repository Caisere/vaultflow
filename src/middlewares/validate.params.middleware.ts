import { NextFunction, Request, Response } from "express";
import { AnyZodObject, ZodSchema } from "zod/v3";
import { AppError } from "../lib/appError";
import { ZodObject } from "zod";

export function validateParams(schema: ZodObject) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.params);

    if (!result.success) {
      const fieldError = result.error.flatten().fieldErrors;
      const errorMessages = Object.entries(fieldError).flat().join(". ");
      throw new AppError(400, errorMessages);
    }

    // req.params = result.data;
    next();
  };
}
