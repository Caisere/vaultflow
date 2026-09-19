import bcrypt from "bcrypt";
import { env } from "../config/env";

export async function hashPassword(password: string): Promise<string> {
  return await bcrypt.hash(password, env.ps_hash_salt);
}
