import { beforeEach, describe, expect, it } from "vitest";
import {
  checkoutIdempotencyKey,
  clearCheckoutIdempotencyKey,
} from "./purchase-session";

const siteId = "00000000-0000-4000-8000-000000000001";
const offerId = "00000000-0000-4000-8000-000000000002";
const otherOfferId = "00000000-0000-4000-8000-000000000003";

describe("checkoutIdempotencyKey", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  it("returns the same key on every call for the same offer", () => {
    const first = checkoutIdempotencyKey(siteId, offerId);
    const second = checkoutIdempotencyKey(siteId, offerId);
    expect(second).toBe(first);
  });

  it("returns a different key for a different offer", () => {
    const first = checkoutIdempotencyKey(siteId, offerId);
    const other = checkoutIdempotencyKey(siteId, otherOfferId);
    expect(other).not.toBe(first);
  });

  it("returns a fresh key once the previous one is cleared", () => {
    const first = checkoutIdempotencyKey(siteId, offerId);
    clearCheckoutIdempotencyKey(siteId, offerId);
    const second = checkoutIdempotencyKey(siteId, offerId);
    expect(second).not.toBe(first);
  });
});
