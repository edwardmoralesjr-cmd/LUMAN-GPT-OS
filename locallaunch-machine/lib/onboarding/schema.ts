import { z } from "zod";

export const PERSONALITY_OPTIONS = [
  "professional",
  "friendly",
  "premium",
  "funny",
  "bold",
  "educational",
  "trustworthy",
  "community-oriented",
] as const;

export const GOAL_OPTIONS = [
  "generate_leads",
  "get_phone_calls",
  "increase_website_traffic",
  "increase_appointments",
  "grow_social_media",
  "promote_an_offer",
  "improve_awareness",
  "increase_reviews",
  "increase_repeat_customers",
] as const;

export const PLATFORM_OPTIONS = [
  "facebook",
  "instagram",
  "tiktok",
  "linkedin",
  "x",
  "google_business",
  "email",
  "sms",
] as const;

/**
 * The full onboarding payload. Every field is optional here because it
 * doubles as the shape of the autosaved draft (onboarding_drafts.data),
 * which is necessarily incomplete while the wizard is in progress.
 * onboardingCompleteSchema below re-requires the fields that actually
 * matter before a business/brand profile can be created.
 */
export const onboardingDraftSchema = z.object({
  // Business basics
  businessName: z.string().optional(),
  businessType: z.string().optional(),
  industry: z.string().optional(),
  website: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  serviceArea: z.string().optional(),
  yearsInBusiness: z.string().optional(),

  // Services
  primaryService: z.string().optional(),
  additionalServices: z.string().optional(),
  highestValueService: z.string().optional(),

  // Customers
  idealCustomer: z.string().optional(),
  customerAgeRange: z.string().optional(),
  geographicFocus: z.string().optional(),
  customerType: z.enum(["b2b", "b2c", "both"]).optional(),
  commonCustomerProblem: z.string().optional(),
  reasonCustomersChooseUs: z.string().optional(),

  // Brand
  personality: z.array(z.enum(PERSONALITY_OPTIONS)).optional(),
  tone: z.string().optional(),
  phrasesToUse: z.string().optional(),
  phrasesToAvoid: z.string().optional(),
  competitorDifferentiation: z.string().optional(),

  // Promotions
  currentOffers: z.string().optional(),
  seasonalPromotions: z.string().optional(),
  upcomingEvents: z.string().optional(),
  priorityOffering: z.string().optional(),
  desiredCta: z.string().optional(),

  // Goals
  primaryGoals: z.array(z.enum(GOAL_OPTIONS)).optional(),

  // Platforms
  platformPreferences: z.array(z.enum(PLATFORM_OPTIONS)).optional(),

  // Brand assets
  primaryColor: z.string().optional(),
  secondaryColor: z.string().optional(),
  accentColor: z.string().optional(),
  logoPath: z.string().optional(),
  secondaryLogoPath: z.string().optional(),
  businessPhotoPath: z.string().optional(),
});

export type OnboardingDraft = z.infer<typeof onboardingDraftSchema>;

export const onboardingCompleteSchema = onboardingDraftSchema.extend({
  businessName: z.string().min(1, "Business name is required"),
  industry: z.string().min(1, "Industry is required"),
  primaryService: z.string().min(1, "Primary service/product is required"),
  idealCustomer: z.string().min(1, "Tell us who your ideal customer is"),
  primaryGoals: z.array(z.enum(GOAL_OPTIONS)).min(1, "Pick at least one goal"),
  platformPreferences: z.array(z.enum(PLATFORM_OPTIONS)).min(1, "Pick at least one platform"),
  primaryColor: z.string().min(1, "Pick a primary brand color"),
});

export const ONBOARDING_STEPS = [
  "basics",
  "services",
  "customers",
  "brand",
  "promotions",
  "goals",
  "platforms",
  "assets",
] as const;
export type OnboardingStepId = (typeof ONBOARDING_STEPS)[number];
