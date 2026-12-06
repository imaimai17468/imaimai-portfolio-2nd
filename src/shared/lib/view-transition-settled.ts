/** The two things `afterViewTransition` reads of a running animation. */
export interface RunningAnimation {
  readonly effect: object | null;
  readonly finished: Promise<unknown>;
}

/** What `afterViewTransition` reads the running animations from. */
export interface AnimationSource {
  getAnimations(options?: GetAnimationsOptions): readonly RunningAnimation[];
}

// A view transition animates its own pseudo-elements, which a keyframe
// effect names in `pseudoElement`.
const isViewTransitionAnimation = ({ effect }: RunningAnimation): boolean =>
  effect !== null &&
  "pseudoElement" in effect &&
  typeof effect.pseudoElement === "string" &&
  effect.pseudoElement.startsWith("::view-transition");

/**
 * Resolves once the view transition the page arrived with has finished, or at
 * once where none is running. Work that would compete with the transition for
 * the main thread, such as drawing diagrams, waits for it, so the transition
 * keeps its frames on a slow phone.
 */
export async function afterViewTransition(
  source: AnimationSource = document.documentElement
): Promise<void> {
  const running = source
    .getAnimations({ subtree: true })
    .filter(isViewTransitionAnimation);
  await Promise.allSettled(running.map((animation) => animation.finished));
}
