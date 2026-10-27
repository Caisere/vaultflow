import {
  acceptInvitationSchema,
  createMerchantInvitationSchema,
  createMerchantSchema,
} from "../../validations/merchant.validation";
import { z } from "../../lib/zod";

export const MerchantSchema = createMerchantSchema.openapi("MerchantSchema");
export const CreateMerchantMembershipRequest =
  createMerchantInvitationSchema.openapi("createMerchantInvitationSchema");
export const AcceptInvitationSchema = acceptInvitationSchema.openapi(
  "AcceptInvitationSchema",
);

export const GetMerchantMembersParams = z.object({
  merchantId: z.uuid().openapi({
    description: "The unique UUID identifier of the merchant",
    example: "a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
  }),
});

export const RemoveMerchantMembersParams = z.object({
  merchantId: z.uuid().openapi({
    description: "The unique UUID identifier of the merchant",
    example: "a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
  }),
  userId: z.uuid().openapi({
    description: "The unique UUID identifier of the user",
    example: "a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
  }),
});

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

const MerchantMembersSchema = z
  .object({
    id: z.uuid().openapi({ example: "ht4243-2342-ftgs..." }),
    user_id: z.uuid().openapi({ example: "ht4243-2342-ftgs..." }),
    name: z.string().openapi({ example: "Omoshola E" }),
    email: z.string().openapi({ example: "example@email.com" }),
    status: z.string().openapi({ example: "ACTIVE" }),
    role: z.string().openapi({ example: "DEVELOPER" }),
    created_at: z.iso.datetime().openapi({ example: "2026-12-01T23:12:23:00" }),
    updated_at: z.iso.datetime().openapi({ example: "2026-12-01T23:12:23:00" }),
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

export const GetMerchantMembersSuccessResponse = z
  .object({
    success: z.boolean().openapi({ example: true }),
    message: z
      .string()
      .openapi({ example: "Merchants retrieved successfully" }),
    data: z.object({
      members: z.array(MerchantMembersSchema),
    }),
  })
  .openapi("GetMerchantMembersSuccessResponse");
