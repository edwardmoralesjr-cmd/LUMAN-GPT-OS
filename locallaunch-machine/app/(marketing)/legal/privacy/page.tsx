import type { Metadata } from "next";
import { LegalPage } from "@/components/marketing/legal-page";

export const metadata: Metadata = { title: "Privacy Policy", alternates: { canonical: "/legal/privacy" } };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" updated="Draft — pending legal review">
      <h2>1. Information We Collect</h2>
      <ul>
        <li>Account information: name, email address, and authentication data.</li>
        <li>
          Business information you provide during onboarding: business details, brand preferences, offers, uploaded
          logos and photos.
        </li>
        <li>Billing information: processed and stored by Stripe — we do not store your card details.</li>
        <li>Usage data: actions like generations, downloads, and copies, used for product analytics and support.</li>
      </ul>

      <h2>2. How We Use Information</h2>
      <p>
        We use your information to provide the Service (including generating marketing content grounded in your
        business details), process payments, send transactional emails, provide customer support, and improve the
        product.
      </p>

      <h2>3. AI Processing</h2>
      <p>
        Business information you provide is sent to our AI provider to generate marketing content. We do not use
        your business data to train third-party foundation models beyond what our AI provider&apos;s standard API terms
        permit.
      </p>

      <h2>4. Data Storage and Security</h2>
      <p>
        Data is stored in Supabase (PostgreSQL and object storage) with Row Level Security enforced so accounts can
        only access their own data. Uploaded files and generated assets are stored in private storage buckets and
        served through short-lived signed URLs.
      </p>

      <h2>5. Data Sharing</h2>
      <p>
        We share data with service providers necessary to operate the Service: Stripe (payments), our AI provider
        (content generation), and our email provider (transactional email). We do not sell your personal
        information.
      </p>

      <h2>6. Your Rights</h2>
      <p>
        You can access and edit your business and brand information at any time from your dashboard. You can
        permanently delete your account and associated data from Settings.
      </p>

      <h2>7. Cookies</h2>
      <p>We use essential cookies for authentication and session management.</p>

      <h2>8. Changes to This Policy</h2>
      <p>We may update this Privacy Policy from time to time and will post the updated version here.</p>

      <h2>9. Contact</h2>
      <p>Questions about this Privacy Policy can be sent to the support address listed on our website.</p>
    </LegalPage>
  );
}
