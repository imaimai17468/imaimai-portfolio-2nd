import { describe, expect, it } from "vite-plus/test";
import { chase, pickWheelTarget } from "./menu-motion";

describe(pickWheelTarget, () => {
  it("should go one item on after a notch shorter than half a row", () => {
    expect(pickWheelTarget(0, 0.48, 5)).toBe(1);
  });

  it("should go one item back after a notch the other way", () => {
    expect(pickWheelTarget(2, 1.6, 5)).toBe(1);
  });

  it("should stay after a nudge shorter than a quarter of a row", () => {
    expect(pickWheelTarget(2, 2.1, 5)).toBe(2);
  });

  it("should land on the nearest item after a long scroll", () => {
    expect(pickWheelTarget(0, 2.7, 5)).toBe(3);
  });

  it("should stay on the last item when scrolled past it", () => {
    expect(pickWheelTarget(4, 4.6, 5)).toBe(4);
  });
});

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
