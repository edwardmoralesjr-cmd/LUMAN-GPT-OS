const appUrl = () => process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

function shell(title: string, bodyHtml: string, ctaLabel?: string, ctaUrl?: string): string {
  return `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
    <table width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
      <tr>
        <td align="center">
          <table width="480" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;">
            <tr>
              <td style="background:#0d9488;padding:24px 32px;">
                <span style="color:#ffffff;font-weight:700;font-size:18px;letter-spacing:-0.01em;">LocalLaunch Machine</span>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;">
                <h1 style="margin:0 0 16px;font-size:20px;color:#0f172a;">${title}</h1>
                <div style="font-size:15px;line-height:1.6;color:#334155;">${bodyHtml}</div>
                ${
                  ctaLabel && ctaUrl
                    ? `<table cellpadding="0" cellspacing="0" style="margin-top:24px;">
                        <tr>
                          <td style="border-radius:8px;background:#0d9488;">
                            <a href="${ctaUrl}" style="display:inline-block;padding:12px 24px;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;">${ctaLabel}</a>
                          </td>
                        </tr>
                      </table>`
                    : ""
                }
              </td>
            </tr>
            <tr>
              <td style="padding:20px 32px;border-top:1px solid #e2e8f0;">
                <p style="margin:0;font-size:12px;color:#94a3b8;">LocalLaunch Machine · Automated marketing for small businesses</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export function welcomeEmail(name: string | null) {
  return {
    subject: "Welcome to LocalLaunch Machine",
    html: shell(
      `Welcome${name ? `, ${name}` : ""}.`,
      `<p>Your account is ready. Next, tell us about your business — it takes about five minutes — and we'll start building your marketing month.</p>`,
      "Start My Business Profile",
      `${appUrl()}/onboarding`
    ),
  };
}

export function paymentSuccessfulEmail(planName: string) {
  return {
    subject: "Payment received",
    html: shell(
      "Payment received.",
      `<p>Thanks — your <strong>${planName}</strong> purchase is confirmed. Complete your business profile and we'll build your marketing pack.</p>`,
      "Continue Setup",
      `${appUrl()}/onboarding`
    ),
  };
}

export function marketingPackReadyEmail(businessName: string, campaignMonthLabel: string) {
  return {
    subject: "Your Marketing Month Is Ready",
    html: shell(
      "Your marketing month is ready.",
      `<p>${businessName}'s ${campaignMonthLabel} marketing pack is complete — social posts, graphics, ads, and a full calendar are waiting in your dashboard.</p>`,
      "View My Marketing Pack",
      `${appUrl()}/dashboard`
    ),
  };
}

export function paymentFailedEmail() {
  return {
    subject: "We couldn't process your payment",
    html: shell(
      "We couldn't process your payment.",
      `<p>Your most recent payment didn't go through. Your account and past marketing packs are safe, but a new monthly pack won't be created until billing is updated.</p>`,
      "Update Billing",
      `${appUrl()}/dashboard/billing`
    ),
  };
}

export function subscriptionCanceledEmail(accessUntilLabel: string) {
  return {
    subject: "Your subscription has been canceled",
    html: shell(
      "Your subscription has been canceled.",
      `<p>You'll keep access to your account and everything already generated through <strong>${accessUntilLabel}</strong>. You can resubscribe anytime.</p>`,
      "View My Account",
      `${appUrl()}/dashboard/billing`
    ),
  };
}

export function generationFailedEmail(businessName: string) {
  return {
    subject: "We're finishing up your marketing pack",
    html: shell(
      "We hit a snag — but your work is safe.",
      `<p>We're temporarily unable to finish part of ${businessName}'s marketing pack. Everything completed so far has been saved, and we'll automatically retry the rest.</p>`,
      "Check Status",
      `${appUrl()}/dashboard`
    ),
  };
}
