import type { MetadataRoute } from "next";
import { INDUSTRY_PAGES } from "@/lib/marketing/industries";

const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes = [
    "",
    "/pricing",
    "/legal/terms",
    "/legal/privacy",
    "/legal/refund-policy",
    "/legal/ai-disclaimer",
  ].map((path) => ({
    url: `${appUrl}${path}`,
    lastModified: new Date(),
    changeFrequency: "monthly" as const,
    priority: path === "" ? 1 : 0.6,
  }));

  const industryRoutes = INDUSTRY_PAGES.map((page) => ({
    url: `${appUrl}/industries/${page.slug}`,
    lastModified: new Date(),
    changeFrequency: "monthly" as const,
    priority: 0.5,
  }));

  return [...staticRoutes, ...industryRoutes];
}
