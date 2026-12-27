import { z } from "zod";
export const strongPassword = z
  .string()
  .min(10, "Password must be at least 10 characters")
  .regex(/[A-Z]/, "Password must contain an uppercase letter")
  .regex(/[a-z]/, "Password must contain a lowercase letter")
  .regex(/[0-9]/, "Password must contain a number")
  .regex(/[^A-Za-z0-9]/, "Password must contain a symbol");
export const registerSchema=z.object({fullName:z.string().min(2),email:z.string().email(),password:strongPassword,dateOfBirth:z.string().regex(/^\d{4}-\d{2}-\d{2}$/,"Date of birth must be in YYYY-MM-DD format"),countryCode:z.string().length(2),gender:z.enum(["woman","man","nonbinary","other"]),acceptedTerms:z.literal(true),acceptedPrivacy:z.literal(true)});
export const loginSchema=z.object({email:z.string().email(),password:z.string().min(1)});
export const updateProfileSchema=z.object({displayName:z.string().min(2).optional(),bio:z.string().max(500).optional(),gender:z.enum(["woman","man","nonbinary","other"]).optional(),lookingFor:z.array(z.string()).optional(),favoriteDrinks:z.array(z.string()).optional(),interests:z.array(z.string()).optional(),languages:z.array(z.string()).optional(),activities:z.array(z.string()).optional(),visibility:z.record(z.boolean()).optional()});
export const availabilitySchema=z.object({status:z.enum(["available","later","offline"]),radiusKm:z.number().min(1).max(15).optional()});
export const locationSchema=z.object({latitude:z.number().min(-90).max(90),longitude:z.number().min(-180).max(180),accuracyM:z.number().optional()});
export const discoveryQuerySchema=z.object({radiusKm:z.coerce.number().min(1).max(15).default(10),interests:z.string().optional(),drinks:z.string().optional(),availability:z.enum(["available","later","offline"]).optional(),page:z.coerce.number().min(1).default(1),pageSize:z.coerce.number().min(1).max(50).default(20)});
export const swipeSchema=z.object({targetId:z.string().uuid(),direction:z.enum(["like","pass","super_like"])});
export const sendMessageSchema=z.object({conversationId:z.string().uuid(),text:z.string().min(1).max(2000)});
export const reportSchema=z.object({targetId:z.string().uuid(),category:z.enum(["harassment","spam","underage","fraud","unsafe","other"]),description:z.string().min(5).max(2000),context:z.record(z.unknown()).optional()});
export const meetupInviteSchema=z.object({matchId:z.string().uuid(),venueId:z.string().uuid(),scheduledAt:z.string().datetime(),note:z.string().max(500).optional()});
export const meetupResponseSchema=z.object({status:z.enum(["accepted","declined"])});
export const adminLoginSchema=z.object({email:z.string().email(),password:z.string().min(1)});
export const adminMfaVerifySchema=z.object({code:z.string().regex(/^\d{6}$/,"Code must be exactly 6 digits")});
export const adminUserActionSchema=z.object({action:z.enum(["suspend","ban","restore","delete"]),reason:z.string().optional()});
const emailSchema = z.string().email();
const passwordSchema = strongPassword;
export const adminCreateUserSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  fullName: z.string().min(2).max(80),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  countryCode: z.string().length(2),
  gender: z.enum(["male", "female", "non_binary", "other", "prefer_not_to_say"]),
  role: z.enum(["user", "moderator", "admin", "super_admin"]).default("user"),
  status: z.enum(["active", "suspended", "banned", "pending_verification"]).default("active"),
  emailVerified: z.boolean().default(true),
});
export const adminUpdateUserSchema = z.object({
  email: emailSchema.optional(),
  fullName: z.string().min(2).max(80).optional(),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  countryCode: z.string().length(2).optional(),
  role: z.enum(["user", "moderator", "admin", "super_admin"]).optional(),
  status: z.enum(["active", "suspended", "banned", "pending_verification"]).optional(),
  emailVerified: z.boolean().optional(),
  newPassword: passwordSchema.optional(),
});
export type AdminCreateUserInput = z.infer<typeof adminCreateUserSchema>;
export type AdminUpdateUserInput = z.infer<typeof adminUpdateUserSchema>;
export const adminSettingsSchema=z.object({value:z.record(z.unknown())});
export type RegisterInput=z.infer<typeof registerSchema>;
export type LoginInput=z.infer<typeof loginSchema>;
export type UpdateProfileInput=z.infer<typeof updateProfileSchema>;
