import type { Metadata } from "next";
import { LegalPage } from "@/components/marketing/legal-page";

export const metadata: Metadata = { title: "AI Content Disclaimer", alternates: { canonical: "/legal/ai-disclaimer" } };

export default function AiDisclaimerPage() {
  return (
    <LegalPage title="AI Content Disclaimer" updated="Draft — pending legal review">
      <h2>Content Is AI-Generated</h2>
      <p>
        Marketing content produced by LocalLaunch Machine — including social posts, video concepts, advertisement
        concepts, email and SMS content, graphics, and review response templates — is generated using artificial
        intelligence based on the business information you provide.
      </p>

      <h2>Review Before You Publish</h2>
      <p>
        You are responsible for reviewing all content before publishing, sending, or otherwise using it. This is
        especially important for review response templates, which should be personalized before posting,
        particularly for negative or sensitive reviews.
      </p>

      <h2>Grounded in Your Information Only</h2>
      <p>
        LocalLaunch Machine is instructed not to invent facts your business hasn&apos;t provided — including awards,
        certifications, guarantees, customer statistics, years in business, prices, licenses, or medical/legal
        claims. An automated quality check runs on every batch of generated content, but AI systems can still make
        mistakes. Always verify factual claims before publishing.
      </p>

      <h2>Advertising Results</h2>
      <p>
        Advertisement concepts are creative starting points. LocalLaunch Machine cannot guarantee the performance,
        reach, or results of any advertising campaign built from this content.
      </p>

      <h2>Not Professional Advice</h2>
      <p>
        Generated content is not legal, medical, financial, or professional advice. Consult a qualified professional
        before making claims in regulated industries.
      </p>
    </LegalPage>
  );
}
