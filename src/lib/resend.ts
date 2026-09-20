import { Resend } from "resend";
import { env } from "../config/env";
import { logger } from "./logger";

export const resend = new Resend(env.resend_key);

export async function SendVerificationCodeEmail(email: string, otp: string) {
  // Capture both data and error properties returned by Resend
  const { data, error } = await resend.emails.send({
    from: "onboarding@resend.dev",
    to: email,
    subject: "Verify your email",
    html: `
      <h1> Email Verification from Vaultflow </h1>
      <p> Your verification code is: </p>
      <h2> ${otp} </h2>
      <p> This code expires in 10 minutes </p>
    `,
  });

  if (error) {
    throw new Error(`[Resend API Error] ${error.name}: ${error.message}`);
  }

  logger.info(
    `✉️ Verification email sent successfully. Resend ID: ${data?.id}`,
  );
  return data;
}
