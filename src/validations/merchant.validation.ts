import z, { ZodError } from "zod";
import { AppError } from "../lib/appError";

export const createMerchantSchema = z.object({
  name: z.string().trim().min(2).max(100),
  role: z.string(),
});

export function validationErrorsFormat(error: ZodError): void {
  const fieldError = error.flatten().fieldErrors;
  const errorMessages = Object.entries(fieldError).flat().join(". ");
  throw new AppError(400, errorMessages);
}
