import { Resend } from "resend";
import { env } from "../config/env";
import { logger } from "./logger";

export const resend = new Resend(env.resend_key);

export async function SendEmail(
  email: string,
  subject: string,
  html: string,
  title: string,
) {
  const { data, error } = await resend.emails.send({
    from: "onboarding@resend.dev",
    to: email,
    subject: subject,
    html: html,
  });

  if (error) {
    throw new Error(`[Resend API Error] ${error.name}: ${error.message}`);
  }

  logger.info(`✉️ ${title} email sent successfully. Resend ID: ${data?.id}`);
  return data;
}
