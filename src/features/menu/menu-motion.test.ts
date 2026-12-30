import { describe, expect, it } from "vite-plus/test";
import { chase } from "./menu-motion";

describe(chase, () => {
  it("should close part of the distance in one frame", () => {
    const next = chase(0, 1, 0.016, 0.05);
    expect(next).toBeGreaterThan(0);
    expect(next).toBeLessThan(1);
  });

  it("should leave about a third of the distance after one lag", () => {
    expect(chase(0, 1, 0.05, 0.05)).toBeCloseTo(1 - Math.exp(-1));
  });

  it("should stay on a target it has reached", () => {
    expect(chase(2, 2, 0.016, 0.05)).toBe(2);
  });

  it("should close on a target behind it", () => {
    const next = chase(1, 0, 0.016, 0.05);
    expect(next).toBeGreaterThan(0);
    expect(next).toBeLessThan(1);
  });
});
