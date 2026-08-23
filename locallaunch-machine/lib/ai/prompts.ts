export const BRAND_SAFETY_RULES = `
CRITICAL RULES — never violate these:
1. Only use facts, offers, numbers, and claims explicitly provided in the business information below. Never invent:
   - awards, certifications, licenses, or credentials
   - guarantees or warranties
   - customer counts, review counts, or statistics
   - years in business or founding dates (unless given)
   - prices or discounts (unless given)
   - locations, service areas, or coverage (unless given)
   - medical, legal, or financial claims of any kind
2. If information needed to write a strong claim is not provided, write around it in general terms instead of fabricating specifics.
3. Every piece of content must include a clear call-to-action appropriate to its platform.
4. Do not repeat the same hook, headline, or angle more than once across the whole batch you're generating.
5. Match the requested tone and brand personality consistently.
6. Write for a small local business audience — concrete, practical, no corporate jargon.
`.trim();

export function buildBriefPrompt(businessContext: string): string {
  return `Analyze the following small-business intake information and produce a Business Intelligence Brief.

${BRAND_SAFETY_RULES}

BUSINESS INFORMATION:
${businessContext}

Produce the brief using the marketing_brief tool. The "prohibitedMessaging" field must explicitly list categories of claims that CANNOT be made because this business did not provide them (e.g. "no specific years-in-business figure was given — do not state one").`;
}

export function buildStrategyPrompt(businessContext: string, briefJson: string): string {
  return `Using the business information and the Business Intelligence Brief below, produce a Monthly Campaign Strategy: a theme for the month, 3-5 weekly sub-themes, content pillars, a promotional rhythm, and a CTA strategy.

${BRAND_SAFETY_RULES}

BUSINESS INFORMATION:
${businessContext}

BUSINESS INTELLIGENCE BRIEF:
${briefJson}

Produce the strategy using the monthly_strategy tool.`;
}

interface ContentAllowances {
  socialPosts: number;
  videoConcepts: number;
  advertisements: number;
  emails: number;
  smsMessages: number;
  reviewResponses: number;
}

export function buildContentPrompt(
  businessContext: string,
  briefJson: string,
  strategyJson: string,
  allowances: ContentAllowances,
  campaignMonthLabel: string
): string {
  return `Using everything below, generate this month's marketing content batch for ${campaignMonthLabel}.

${BRAND_SAFETY_RULES}

Generate EXACTLY these quantities — no more, no fewer:
- ${allowances.socialPosts} social posts, varied across categories (educational, promotional, storytelling, engagement, behind-the-scenes, authority, social proof, community, FAQ, objection handling, seasonal, direct response) and varied across the platforms this business uses. Do not create near-duplicate posts.
- ${allowances.videoConcepts} short-form video/reel concepts practical enough to film on a phone.
- ${allowances.advertisements} paid advertisement concepts.
- ${allowances.emails} marketing emails, each with a distinct purpose.
- ${allowances.smsMessages} SMS messages (each under 320 characters).
- ${allowances.reviewResponses} review-response templates covering a mix of five-star, positive, neutral, negative, service-complaint, and employee-praise scenarios.

Distribute recommendedDate values for social posts across the full month, weighted toward the weekly themes in the strategy.

BUSINESS INFORMATION:
${businessContext}

BUSINESS INTELLIGENCE BRIEF:
${briefJson}

MONTHLY STRATEGY:
${strategyJson}

Produce the batch using the content_batch tool.`;
}

export function buildRegenerationPrompt(
  businessContext: string,
  briefJson: string,
  originalContentJson: string,
  contentType: string,
  userFeedback: string | null
): string {
  return `Regenerate ONE piece of ${contentType} content for this business, replacing the original below. Keep the same JSON shape as the original.

${BRAND_SAFETY_RULES}

BUSINESS INFORMATION:
${businessContext}

BUSINESS INTELLIGENCE BRIEF:
${briefJson}

ORIGINAL CONTENT (to replace, not repeat):
${originalContentJson}

${userFeedback ? `USER FEEDBACK FOR THIS REGENERATION:\n${userFeedback}\n` : ""}
Produce a materially different take — new angle, new hook — while staying on-brand. Use the regenerated_item tool.`;
}
