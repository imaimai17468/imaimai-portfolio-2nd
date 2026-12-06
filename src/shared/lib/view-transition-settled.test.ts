import { describe, expect, it } from "vite-plus/test";
import { afterViewTransition } from "./view-transition-settled";

// A promise and the function that resolves it.
function deferred() {
  let resolve: (() => void) | undefined;
  const promise = new Promise<void>((settle) => {
    resolve = settle;
  });
  return { promise, resolve: () => resolve?.() };
}

describe(afterViewTransition, () => {
  it("should resolve at once where no view transition is running", async () => {
    await expect(
      afterViewTransition({ getAnimations: () => [] })
    ).resolves.toBeUndefined();
  });

  it("should wait for the view transition's animations and nothing else", async () => {
    const group = deferred();
    const other = deferred();
    let isSettled = false;
    const settled = afterViewTransition({
      getAnimations: () => [
        {
          effect: { pseudoElement: "::view-transition-group(root)" },
          finished: group.promise,
        },
        { effect: { pseudoElement: null }, finished: other.promise },
      ],
    }).then(() => {
      isSettled = true;
    });

    await Promise.resolve();
    expect(isSettled).toBe(false);
    group.resolve();
    await settled;
    expect(isSettled).toBe(true);
  });
});
