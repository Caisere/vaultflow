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
  transactionJob: {
    TRANSACTION_RISK_CHECK_QUEUE_NAME: "transaction-risk-check-queue",
    TRANSACTION_RISK_CHECK_JOB_NAME: "transaction-risk-check-job",
  },
  webhookOutboxEvent: {
    WEBHOOK_OUTBOX_EVENT_QUEUE_NAME: "webhook-outbox-event-queue",
    WEBHOOK_OUTBOX_EVENT_JOB_NAME: "webhook-outbox-even-job",
  },
  webhookDelivery: {
    WEBHOOK_DELIVERY_QUEUE_NAME: "webhook-delivery-queue",
    WEHBOOK_DELIVERY_JOB_NAME: "webhook-delivery-job",
  },
  approvedTransaction: {
    APPROVED_TRANSACTION_PROCESSOR_QUEUE_NAME:
      "approved-transaction-processor-queue",
    APPROVED_TRANSACTION_PROCESSOR_JOB_NAME:
      "approved-transaction-processor-job",
  },
} as const;
