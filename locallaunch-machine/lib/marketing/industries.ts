export interface IndustryPage {
  slug: string;
  name: string;
  headline: string;
  subhead: string;
  painPoints: string[];
  contentIdeas: string[];
}

/**
 * A small, curated set of industry landing pages — not a mass-generated
 * SEO spam pattern. Each entry has genuinely distinct copy. Add more
 * industries here deliberately, one at a time, as real content is written
 * for them.
 */
export const INDUSTRY_PAGES: IndustryPage[] = [
  {
    slug: "landscapers",
    name: "Landscapers",
    headline: "Marketing for landscaping companies that book jobs, not just likes.",
    subhead: "Seasonal cleanups, mowing routes, and hardscape projects — turned into a month of content automatically.",
    painPoints: [
      "Slow season with no marketing plan to fill the gap",
      "Photos of finished jobs that never turn into posts",
      "No time to write anything between jobs",
    ],
    contentIdeas: [
      "Before/after project posts",
      "Seasonal cleanup promotions",
      "Maintenance plan upsell content",
      "Storm/weather-driven urgency posts",
    ],
  },
  {
    slug: "plumbers",
    name: "Plumbers",
    headline: "Marketing for plumbing businesses that answers the phone before it rings.",
    subhead: "Emergency calls, maintenance plans, and seasonal reminders — organized into a real campaign.",
    painPoints: [
      "Marketing takes a back seat to actual plumbing work",
      "No consistent way to promote maintenance plans",
      "Reviews pile up with no response system",
    ],
    contentIdeas: [
      "Emergency service awareness posts",
      "Seasonal pipe/water heater maintenance reminders",
      "Review response templates for Google/Yelp",
      "Local trust-building content",
    ],
  },
  {
    slug: "salons",
    name: "Salons",
    headline: "Marketing for salons that fills the chair every week.",
    subhead: "New services, seasonal looks, and client retention — built into a month of content.",
    painPoints: [
      "Instagram feed goes quiet between big transformations",
      "No plan for promoting new services or products",
      "Client re-booking messaging is an afterthought",
    ],
    contentIdeas: [
      "Service spotlight posts",
      "Seasonal style/color promotions",
      "Client testimonial and social proof content",
      "Rebooking and loyalty SMS/email",
    ],
  },
  {
    slug: "restaurants",
    name: "Restaurants",
    headline: "Marketing for restaurants that turns menu items into content.",
    subhead: "Specials, events, and seasonal menu changes — planned out instead of posted last-minute.",
    painPoints: [
      "Specials get announced same-day with no lead time",
      "No consistent content between big menu launches",
      "Reviews and reservations messaging is scattered",
    ],
    contentIdeas: [
      "Weekly special promotion posts",
      "Event and reservation announcements",
      "Behind-the-scenes kitchen content",
      "Review response templates",
    ],
  },
];

export function getIndustryPage(slug: string): IndustryPage | undefined {
  return INDUSTRY_PAGES.find((p) => p.slug === slug);
}
