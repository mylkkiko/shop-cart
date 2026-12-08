import { describe, expect, it } from "vitest";
import { calculateTotals, validatePromo, type PromoInput } from "./pricing";

const now = new Date("2026-06-01T12:00:00Z");
const future = new Date("2027-01-01T00:00:00Z");
const past = new Date("2026-01-01T00:00:00Z");

const tenPercent: PromoInput = {
  type: "percentage",
  value: 10,
  minCartTotal: 8000,
  expiresAt: future,
  usageLimit: 100,
  timesUsed: 0,
};

describe("calculateTotals", () => {
  it("2×5000 without a promo code", () => {
    expect(calculateTotals([{ price: 5000, quantity: 2 }], null, now)).toEqual({
      subtotal: 10000,
      discount: 0,
      total: 10000,
    });
  });

  it("2×5000 with 10% (min 8000)", () => {
    expect(calculateTotals([{ price: 5000, quantity: 2 }], tenPercent, now)).toEqual({
      subtotal: 10000,
      discount: 1000,
      total: 9000,
    });
  });

  it("1×5000 with the same code — below minimum, no discount", () => {
    expect(calculateTotals([{ price: 5000, quantity: 1 }], tenPercent, now)).toEqual({
      subtotal: 5000,
      discount: 0,
      total: 5000,
    });
  });

  it("subtotal 9999 with 10% rounds discount down to 999", () => {
    const promo = { ...tenPercent, minCartTotal: 0 };
    const result = calculateTotals([{ price: 9999, quantity: 1 }], promo, now);
    expect(result.discount).toBe(999);
    expect(result.total).toBe(9000);
  });

  it("subtotal 3000 with fixed 5000 caps discount at subtotal", () => {
    const promo: PromoInput = { ...tenPercent, type: "fixed", value: 5000, minCartTotal: 0 };
    const result = calculateTotals([{ price: 3000, quantity: 1 }], promo, now);
    expect(result.discount).toBe(3000);
    expect(result.total).toBe(0);
  });

  it("expired code gives no discount", () => {
    const promo = { ...tenPercent, expiresAt: past };
    const result = calculateTotals([{ price: 5000, quantity: 2 }], promo, now);
    expect(result.discount).toBe(0);
    expect(result.total).toBe(10000);
  });
});

describe("validatePromo", () => {
  it("returns null for a valid code", () => {
    expect(validatePromo(tenPercent, 10000, now)).toBeNull();
  });

  it("returns 'expired' when now >= expiresAt", () => {
    expect(validatePromo({ ...tenPercent, expiresAt: past }, 10000, now)).toBe("expired");
    expect(validatePromo({ ...tenPercent, expiresAt: now }, 10000, now)).toBe("expired");
  });

  it("returns 'usage_limit_reached' when timesUsed >= usageLimit", () => {
    expect(
      validatePromo({ ...tenPercent, usageLimit: 5, timesUsed: 5 }, 10000, now),
    ).toBe("usage_limit_reached");
  });

  it("returns 'min_total_not_met' when subtotal < minCartTotal", () => {
    expect(validatePromo(tenPercent, 7999, now)).toBe("min_total_not_met");
  });

  it("checks in order: expired → usage limit → min total", () => {
    const allBad = { ...tenPercent, expiresAt: past, usageLimit: 1, timesUsed: 1 };
    expect(validatePromo(allBad, 0, now)).toBe("expired");
    expect(validatePromo({ ...allBad, expiresAt: future }, 0, now)).toBe("usage_limit_reached");
  });
});
