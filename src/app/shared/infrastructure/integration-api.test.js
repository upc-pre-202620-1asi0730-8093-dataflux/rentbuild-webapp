import { describe, it, expect } from "vitest";
import { checkoutRedirect } from "./integration-api.js";
describe("Stripe checkout navigation", () => {
  it("accepts only the HTTPS Stripe Checkout origin", () =>
    expect(
      checkoutRedirect("https://checkout.stripe.com/c/pay/cs_test_123"),
    ).toBe("https://checkout.stripe.com/c/pay/cs_test_123"));
  it.each([
    "javascript:alert(1)",
    "http://checkout.stripe.com/c/pay/x",
    "https://checkout.stripe.com.evil.test/x",
    "https://user:pass@checkout.stripe.com/x",
    "https://checkout.stripe.com:8443/x",
    "/checkout",
  ])("rejects an untrusted destination %s", (url) =>
    expect(() => checkoutRedirect(url)).toThrow(),
  );
});
