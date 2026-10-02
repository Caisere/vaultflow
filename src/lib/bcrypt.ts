import bcrypt from "bcrypt";
import { env } from "../config/env";

export async function hashPassword(password: string): Promise<string> {
  return await bcrypt.hash(password, env.ps_hash_salt);
}

export async function comparePassword(
  password: string,
  hashedPassword: string,
): Promise<boolean> {
  return await bcrypt.compare(password, hashedPassword);
}
