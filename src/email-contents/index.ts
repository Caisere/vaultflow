export const MailBody = {
  verificationCodeMail: {
    subject: "Verify your email",
    html: (otp: string): string => {
      return `
      <h1> Email Verification from Vaultflow </h1>
      <p> Your verification code is: </p>
      <h2> ${otp} </h2>
      <p> This code expires in 10 minutes </p>
    `;
    },
  },
  welcomeEmail: {
    subject: (userName: string): string => {
      return `Welcome to Vaultflow, ${userName}! 🎉`;
    },
    html: (userName: string, dashboardUrl?: string): string => {
      return `
      <h1> Welcome, ${userName}! 👋</h1>
      <p> Thanks for signing up. We're excited to have you on board. Your account is ready, and you can start using Vaultflow right away.</p>
      <a href="${dashboardUrl ?? ""}" style="display:inline-block;background-color:#4f46e5;color:#ffffff;text-decoration:none;font-size:16px;font-weight:bold;padding:14px 32px;border-radius:6px;">
        Go to my dashboard
      </a>
    `;
    },
    htmlT: (userName: string, dashboardUrl?: string): string => {
      return `
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Welcome to Vaultflow</title>
        </head>
        <body style="margin:0;padding:0;background-color:#f4f5f7;font-family:Arial,Helvetica,sans-serif;">
          <div style="display:none;max-height:0;overflow:hidden;opacity:0;">
            Your account is ready. Here's how to get started.
          </div>

          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f5f7;padding:24px 0;">
            <tr>
              <td align="center">
                <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background-color:#ffffff;border-radius:8px;overflow:hidden;">

                  <tr>
                    <td align="center" style="background-color:#4f46e5;padding:32px 24px;">
                      <h1 style="margin:0;font-size:24px;color:#ffffff;">Vaultflow</h1>
                    </td>
                  </tr>

                  <tr>
                    <td style="padding:32px 32px 8px;color:#1f2937;">
                      <h2 style="margin:0 0 16px;font-size:22px;">Welcome, ${userName}! 👋</h2>
                      <p style="margin:0 0 16px;font-size:16px;line-height:1.6;">
                        Thanks for signing up. We're excited to have you on board. Your account is ready, and you can start using Vaultflow right away.
                      </p>
                      <p style="margin:0 0 8px;font-size:16px;line-height:1.6;">Here are three quick ways to get started:</p>
                      <ol style="margin:0 0 24px;padding-left:20px;font-size:16px;line-height:1.8;">
                        <li>Complete your profile</li>
                        <li>Explore your dashboard</li>
                        <li>Create API Keys (Test or Live) with expiry</li>
                        <li>Invite a teammate</li>
                      </ol>
                    </td>
                  </tr>

                  <tr>
                    <td align="center" style="padding:0 32px 32px;">
                      <a href="${dashboardUrl ?? ""}" style="display:inline-block;background-color:#4f46e5;color:#ffffff;text-decoration:none;font-size:16px;font-weight:bold;padding:14px 32px;border-radius:6px;">
                        Go to my dashboard
                      </a>
                    </td>
                  </tr>

                  <tr>
                    <td style="padding:0 32px 32px;color:#4b5563;font-size:14px;line-height:1.6;">
                      Questions? Just reply to this email or reach us at
                      <a href="mailto:support@vaultflow.com" style="color:#4f46e5;">support@vaultflow.com</a>. We're happy to help.
                    </td>
                  </tr>

                  <tr>
                    <td align="center" style="background-color:#f9fafb;padding:24px;color:#9ca3af;font-size:12px;line-height:1.6;">
                      © ${new Date().getFullYear()} Vaultflow. All rights reserved.
                    </td>
                  </tr>

                </table>
              </td>
            </tr>
          </table>
        </body>
        </html>
      `;
    },
  },
  invitationEmail: {
    subject: (name: string): string => {
      return `Membership Invitation from, ${name}! 🎉`;
    },
    merchantInvitation: (
      merchantName: string,
      role: string,
      acceptUrl: string,
      expiresAt: Date,
    ): string => {
      return `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Merchant Invitation - Vaultflow</title>
      </head>

      <body style="margin:0;padding:24px;background-color:#f4f5f7;font-family:Arial,Helvetica,sans-serif;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td align="center">
              <table role="presentation" width="600" cellpadding="0" cellspacing="0"
                style="max-width:600px;width:100%;background:#ffffff;border-radius:8px;">

                <tr>
                  <td align="center" style="background:#4f46e5;padding:24px;">
                    <h1 style="margin:0;font-size:24px;color:#ffffff;">Vaultflow</h1>
                  </td>
                </tr>

                <tr>
                  <td style="padding:28px;color:#1f2937;font-size:16px;line-height:1.6;">
                    <h2 style="margin:0 0 16px;font-size:21px;">
                      You're invited!
                    </h2>

                    <p>
                      You've been invited to join
                      <strong>${merchantName}</strong> on Vaultflow
                      as a <strong>${role}</strong>.
                    </p>

                    <p>Accept the invitation to get started.</p>

                    <p style="text-align:center;margin:28px 0;">
                      <a href="${acceptUrl}"
                        style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 28px;border-radius:6px;">
                        Accept Invitation
                      </a>
                    </p>

                    <p style="font-size:14px;color:#6b7280;">
                      This invitation expires on
                      <strong>${expiresAt}</strong>.
                      If you weren't expecting this invitation, you can ignore this email.
                    </p>
                  </td>
                </tr>

                <tr>
                  <td align="center"
                    style="background:#f9fafb;padding:16px;color:#9ca3af;font-size:12px;">
                    &copy; ${new Date().getFullYear()} Vaultflow. All rights reserved.
                  </td>
                </tr>

              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;
    },
  },
};
