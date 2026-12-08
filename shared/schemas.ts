/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

import { z } from "zod";

export const LanguageEnum = z.enum(["en", "hi", "kn", "ta", "te"]);
export const AspectRatioEnum = z.enum(["9:16", "4:5", "1:1"]);
export const BrandCategoryEnum = z.enum([
  "fashion",
  "beauty",
  "food",
  "home",
  "electronics",
  "health",
  "kids",
  "other",
]);
export const OrgRoleEnum = z.enum(["owner", "creative_lead", "editor", "analyst"]);

export const LoginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const SignupSchema = z.object({
  name: z.string().min(2, "Enter your full name").max(120),
  email: z.string().email("Enter a valid email address"),
  password: z
    .string()
    .min(10, "Password must be at least 10 characters")
    .regex(/[A-Za-z]/, "Password must include a letter")
    .regex(/[0-9]/, "Password must include a number"),
  orgName: z.string().min(2, "Enter your workspace name").max(120),
  orgKind: z.enum(["agency", "brand"]).default("brand"),
});

export const BrandKitSchema = z.object({
  logoUrl: z.string().optional().default(""),
  primaryColor: z.string().default("#FF8A3D"),
  secondaryColor: z.string().default("#161920"),
  captionFont: z.string().default("Baloo 2"),
  tone: z.string().default("Warm, direct, everyday Indian conversational"),
  bannedWords: z.array(z.string()).default([]),
});

export const BrandDisclosuresSchema = z.object({
  paidPartnershipText: z.string().default("Ad · Brand communication"),
  offerTerms: z.string().default("Prices inclusive of taxes. T&C apply."),
  statutoryLines: z.array(z.string()).default([]),
});

export const CreateBrandSchema = z.object({
  name: z.string().min(2).max(120),
  category: BrandCategoryEnum,
  kit: BrandKitSchema.optional(),
  disclosures: BrandDisclosuresSchema.optional(),
  substantiation: z.array(z.object({ note: z.string(), ref: z.string().optional() })).optional(),
});

export const ImportProductUrlSchema = z.object({
  brandId: z.number().int().positive(),
  url: z.string().url("Enter a valid http or https URL"),
  confirmImageRights: z.boolean().refine((v) => v === true, "Confirm image rights before importing"),
});

export const GenerateScriptsSchema = z.object({
  productId: z.number().int().positive(),
  languages: z.array(LanguageEnum).min(1),
  durationS: z.union([z.literal(15), z.literal(20), z.literal(30)]).default(20),
  countPerLanguage: z.number().int().min(1).max(20).default(20),
  angles: z.array(z.string()).optional(),
  hookArchetypes: z.array(z.string()).optional(),
});

export const OverrideClaimSchema = z.object({
  note: z.string().min(8, "Explain the substantiation basis (at least 8 characters)"),
});

export const CreateConsentSchema = z.object({
  personName: z.string().min(2).max(120),
  contact: z.string().min(4).max(160),
  scope: z.enum(["face", "voice", "both"]),
  brandIds: z.array(z.number().int().positive()).min(1),
  expiresOn: z.string().min(8),
  documentNote: z.string().optional(),
});

export const QueueRenderSchema = z.object({
  timelineIds: z.array(z.number().int().positive()).min(1),
  aspectRatios: z.array(AspectRatioEnum).min(1).default(["9:16"]),
});

export const CreateBatchSchema = z.object({
  brandId: z.number().int().positive(),
  name: z.string().min(2).max(140),
  renderIds: z.array(z.number().int().positive()).min(1),
});

export const ReviewCommentSchema = z.object({
  renderId: z.number().int().positive(),
  author: z.string().min(1).max(100),
  timecodeMs: z.number().int().min(0).default(0),
  body: z.string().min(2).max(1000),
});
