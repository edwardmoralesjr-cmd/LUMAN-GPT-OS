import type { Metadata } from "next";
import { LegalPage } from "@/components/marketing/legal-page";

export const metadata: Metadata = { title: "Refund Policy", alternates: { canonical: "/legal/refund-policy" } };

export default function RefundPolicyPage() {
  return (
    <LegalPage title="Refund Policy" updated="Draft — pending legal review">
      <h2>One-Time Marketing Kit</h2>
      <p>
        If your one-time Marketing Kit fails to generate and our team cannot resolve the issue, you are entitled to
        a full refund. Requests must be made within 14 days of purchase.
      </p>

      <h2>Monthly Subscriptions</h2>
      <p>
        You can cancel your subscription at any time from your billing page — cancellation takes effect at the end
        of your current billing period, and you keep access until then. We do not provide prorated refunds for
        partial billing periods, except where required by law or where a marketing pack for a paid period
        completely failed to generate and could not be recovered.
      </p>

      <h2>How to Request a Refund</h2>
      <p>Contact the support address listed on our website with your account email and order details.</p>

      <h2>Chargebacks</h2>
      <p>
        Please contact us before initiating a chargeback with your bank — we&apos;re able to resolve most billing issues
        directly and faster than a dispute process.
      </p>
    </LegalPage>
  );
}
