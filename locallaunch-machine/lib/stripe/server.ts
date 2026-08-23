import "server-only";
import Stripe from "stripe";

let _stripe: Stripe | null = null;

/**
 * Lazily-constructed singleton Stripe client. Lazy so `next build` (which
 * imports server modules for type-checking) doesn't fail when secrets
 * aren't configured yet; the error only surfaces when a request actually
 * needs Stripe.
 */
export function getStripe(): Stripe {
  if (_stripe) return _stripe;

  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    throw new Error("STRIPE_SECRET_KEY is not configured.");
  }

  _stripe = new Stripe(secretKey, {
    typescript: true,
  });
  return _stripe;
}
