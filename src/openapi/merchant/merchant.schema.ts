import { createMerchantInvitationSchema, createMerchantSchema } from "../../validations/merchant.validation";
import { z } from "../../lib/zod";

export const MerchantSchema = createMerchantSchema.openapi("MerchantSchema");
export const CreateMerchantMembershipRequest =
  createMerchantInvitationSchema.openapi("createMerchantInvitationSchema");

export const MerchantSuccessResponse = z.object({
  success: z.boolean().openapi({ example: true }),
  message: z
    .string()
    .openapi({ example: "Merchant account successfully created" }),
  data: z.object({
    id: z.string().openapi({ example: "ht4243-2342-ftgs..." }),
    name: z.string().openapi({ example: "OpenApi" }),
    slug: z.string().openapi({ example: "openapi-f65g5s9j" }),
    status: z.string().openapi({ example: "ACTIVE" }),
  }),
});

const MerchantsSchema = z
  .object({
    id: z.string().openapi({ example: "ht4243-2342-ftgs..." }),
    name: z.string().openapi({ example: "OpenApi" }),
    slug: z.string().openapi({ example: "openapi-f65g5s9j" }),
    status: z.string().openapi({ example: "ACTIVE" }),
    role: z.string().openapi({ example: "DEVELOPER" }),
  })
  .openapi("Merchant");

export const GetMerchantsSuccessResponse = z
  .object({
    success: z.boolean().openapi({ example: true }),
    message: z
      .string()
      .openapi({ example: "Merchants retrieved successfully" }),
    data: z.object({
      merchants: z.array(MerchantsSchema),
    }),
  })
  .openapi("GetMerchantsSuccessResponse");
