export const bgJobConstants = {
  userCreateJob: {
    VERIFICATION_CODE_QUEUE_NAME: "user-creation-verication-code",
    VERIFICATION_CODE_JOB_NAME: "verification-code-email",
    WELCOME_EMAIL_QUEUE_NAME: "welcome-email-queue",
    WELCOME_EMAIL_JOB_NAME: "welcome-email-job",
  },
  merchantsJob: {
    INVITATION_EMAIL_QUEUE_NAME: "merchant-invitation-email-queue",
    INVITAION_EMAIL_JOB_NAME: "merchant-invitation-email-job",
  },
} as const;
