import type { Metadata } from "next";
import { LegalPage } from "@/components/marketing/legal-page";

export const metadata: Metadata = { title: "Terms of Service", alternates: { canonical: "/legal/terms" } };

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Service" updated="Draft — pending legal review">
      <h2>1. Agreement to Terms</h2>
      <p>
        By creating an account or purchasing a plan on LocalLaunch Machine (&quot;the Service&quot;), you agree to
        these Terms of Service. If you do not agree, do not use the Service.
      </p>

      <h2>2. The Service</h2>
      <p>
        LocalLaunch Machine generates marketing content — including social posts, video concepts, advertisement
        concepts, email and SMS content, graphics, and downloadable marketing plans — based on information you
        provide about your business. Content is generated using artificial intelligence and is provided as a
        starting point for your own marketing activities.
      </p>

      <h2>3. Accounts</h2>
      <p>
        You are responsible for maintaining the confidentiality of your account credentials and for all activity
        under your account. You must provide accurate information during signup and business onboarding.
      </p>

      <h2>4. Subscriptions and Billing</h2>
      <p>
        Subscription plans renew automatically each billing period until canceled. One-time purchases do not renew.
        All payments are processed by Stripe. You can manage or cancel your subscription at any time from your
        billing page. See our Refund Policy for details on refunds.
      </p>

      <h2>5. Acceptable Use</h2>
      <p>
        You may not use the Service to generate content that is illegal, defamatory, discriminatory, or that
        violates the rights of others. You are responsible for reviewing and approving all generated content
        before publishing it.
      </p>

      <h2>6. AI-Generated Content</h2>
      <p>
        Content is generated automatically and may contain errors. You are solely responsible for reviewing,
        editing, and verifying all content — including factual claims — before use. See our AI Content Disclaimer
        for more detail.
      </p>

      <h2>7. Intellectual Property</h2>
      <p>
        You own the content generated for your business through the Service, subject to your compliance with these
        Terms. The Service itself, including its software and design, remains the property of LocalLaunch Machine.
      </p>

      <h2>8. Termination</h2>
      <p>
        You may delete your account at any time from Settings. We may suspend or terminate accounts that violate
        these Terms.
      </p>

      <h2>9. Disclaimer of Warranties; Limitation of Liability</h2>
      <p>
        The Service is provided &quot;as is&quot; without warranties of any kind. LocalLaunch Machine is not liable
        for indirect, incidental, or consequential damages arising from use of the Service, including outcomes of
        marketing campaigns or advertising results.
      </p>

      <h2>10. Changes to These Terms</h2>
      <p>We may update these Terms from time to time. Continued use of the Service after changes constitutes acceptance.</p>

      <h2>11. Contact</h2>
      <p>Questions about these Terms can be sent to the support address listed on our website.</p>
    </LegalPage>
  );
}
