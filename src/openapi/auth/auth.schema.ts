import { registerSchema } from "../../validations/auth.validation";
import {z} from '../../lib/zod'

export const RegisterSchema = registerSchema.openapi("RegisterRequest");

export const RegisterRequestResponseData = z.object({
  userId: z.string().uuid(),
  userEmail: z.string()
}).openapi('RegisterRequestResponseData')
