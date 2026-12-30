import { measureCross, pickLead } from "./drag-lead";
import {
  applyDetent,
  applyRubberBand,
  chase,
  clampIndex,
  isSettled,
  pickWheelTarget,
  projectTarget,
  stepSpring,
  type MenuAxis,
  type SpringState,
} from "./menu-motion";

export interface MenuFrame {
  readonly main: number;
  readonly sub: number;
  readonly subOwner: number;
  readonly leftover: { readonly owner: number; readonly shift: number } | null;
}

export interface MenuScrollerOptions {
  countOf(axis: MenuAxis, mainIndex: number): number;
  sizeOf(axis: MenuAxis): number;
  onStep(axis: MenuAxis, index: number): void;
  paint(frame: MenuFrame): void;
}

export interface MenuScroller {
  goTo(axis: MenuAxis, index: number): void;
  readFrame(): MenuFrame;
  setInputEnabled(isEnabled: boolean): void;
  repaint(): void;
  destroy(): void;
}

interface AxisState {
  position: number;
  velocity: number;
  target: number | null;
  lastIndex: number;
}

interface Sample {
  readonly time: number;
  readonly raw: number;
}

const AXES = ["main", "sub"] as const;
const SPRING_PERIOD_S: Record<MenuAxis, number> = { main: 0.32, sub: 0.42 };
const DETENT_EXPONENT: Record<MenuAxis, number> = { main: 1.8, sub: 1 };
const WHEEL_IDLE_MS = 140;
const WHEEL_LAG_S = 0.05;
const DRAG_START_PX = 8;
const VELOCITY_WINDOW_MS = 100;
const LINE_HEIGHT_PX = 16;

function estimateVelocity(samples: readonly Sample[]): number {
  const last = samples.at(-1);
  const first = samples.find(
    (sample) => last && last.time - sample.time <= VELOCITY_WINDOW_MS
  );
  if (!first || !last || last.time === first.time) return 0;
  return ((last.raw - first.raw) / (last.time - first.time)) * 1000;
}

interface Gesture {
  raw: Record<MenuAxis, number>;
  samples: Record<MenuAxis, Sample[]>;
}

function startGesture(origin: Record<MenuAxis, number>): Gesture {
  return { raw: { ...origin }, samples: { main: [], sub: [] } };
}

// A wheel moves the list in jumps of a whole notch, so `raw` is where the
// wheel has asked the list to be and `shown` is where it is drawn, which
// closes on `raw` once per frame. `start` is the item it began on.
interface WheelGesture {
  start: Record<MenuAxis, number>;
  raw: Record<MenuAxis, number>;
  shown: Record<MenuAxis, number>;
}

export function createMenuScroller(
  stage: HTMLElement,
  options: MenuScrollerOptions
): MenuScroller {
  const axes: Record<MenuAxis, AxisState> = {
    main: { position: 0, velocity: 0, target: null, lastIndex: 0 },
    sub: { position: 0, velocity: 0, target: null, lastIndex: 0 },
  };
  let leftover: { owner: number; spring: SpringState } | null = null;
  let frame = 0;
  let lastFrameTime = 0;
  let drag:
    | (Gesture & {
        pointerId: number;
        lastX: number;
        lastY: number;
        isDragging: boolean;
        lead: MenuAxis;
        crossTravel: number;
      })
    | null = null;
  let wheel: WheelGesture | null = null;
  let wheelTimer = 0;
  let shouldSuppressClick = false;
  let isInputEnabled = true;

  function countOf(axis: MenuAxis): number {
    return options.countOf(axis, axes.main.lastIndex);
  }

  function readFrame(): MenuFrame {
    return {
      main: axes.main.position,
      sub: axes.sub.position,
      subOwner: axes.main.lastIndex,
      leftover: leftover && {
        owner: leftover.owner,
        shift: leftover.spring.position,
      },
    };
  }

  function paint() {
    options.paint(readFrame());
  }

  // The sub row belongs to the selected main item. When the selection moves,
  // the shift it had springs back on the item it left, and the new row starts
  // from its first item, with any gesture in progress counting from there.
  function handOverSubRow(previousMain: number) {
    const sub = axes.sub;
    if (Math.abs(sub.position) > 0.001) {
      leftover = {
        owner: previousMain,
        spring: { position: sub.position, velocity: sub.velocity },
      };
    }
    sub.position = 0;
    sub.velocity = 0;
    sub.target = null;
    sub.lastIndex = 0;
    if (drag) {
      drag.raw.sub = 0;
      drag.samples.sub = [];
    }
    if (wheel) {
      wheel.start.sub = 0;
      wheel.raw.sub = 0;
      wheel.shown.sub = 0;
    }
    animate();
  }

  function emitSteps() {
    const main = axes.main;
    const mainIndex = clampIndex(main.position, countOf("main"));
    if (mainIndex !== main.lastIndex) {
      const previousMain = main.lastIndex;
      main.lastIndex = mainIndex;
      handOverSubRow(previousMain);
      options.onStep("main", mainIndex);
    }
    const sub = axes.sub;
    const subIndex = clampIndex(sub.position, countOf("sub"));
    if (subIndex !== sub.lastIndex) {
      sub.lastIndex = subIndex;
      options.onStep("sub", subIndex);
    }
  }

  function tick(time: number) {
    // A frame's timestamp is when the frame began, which can come before the
    // moment the loop was started, so the first step may be empty.
    const dt = Math.min(Math.max((time - lastFrameTime) / 1000, 0), 1 / 30);
    lastFrameTime = time;
    let isMoving = false;
    if (wheel) {
      for (const axis of AXES) {
        const state = axes[axis];
        const shown = chase(
          wheel.shown[axis],
          wheel.raw[axis],
          dt,
          WHEEL_LAG_S
        );
        wheel.shown[axis] = shown;
        const position = placeRaw(axis, shown);
        state.velocity = dt > 0 ? (position - state.position) / dt : 0;
        state.position = position;
      }
      isMoving = true;
    }
    for (const axis of AXES) {
      const state = axes[axis];
      if (state.target === null) continue;
      let next: SpringState = state;
      for (let step = 0; step < 4; step += 1)
        next = stepSpring(next, state.target, dt / 4, SPRING_PERIOD_S[axis]);
      state.position = next.position;
      state.velocity = next.velocity;
      if (isSettled(state, state.target)) {
        state.position = state.target;
        state.velocity = 0;
        state.target = null;
      } else {
        isMoving = true;
      }
    }
    if (leftover) {
      let next = leftover.spring;
      for (let step = 0; step < 4; step += 1)
        next = stepSpring(next, 0, dt / 4, SPRING_PERIOD_S.sub);
      leftover = isSettled(next, 0)
        ? null
        : { owner: leftover.owner, spring: next };
      isMoving ||= leftover !== null;
    }
    emitSteps();
    paint();
    frame = isMoving ? requestAnimationFrame(tick) : 0;
  }

  function animate() {
    if (frame !== 0) return;
    lastFrameTime = performance.now();
    frame = requestAnimationFrame(tick);
  }

  function settle(axis: MenuAxis, target: number, velocity: number) {
    const state = axes[axis];
    state.target = target;
    state.velocity = velocity;
    animate();
  }

  function placeRaw(axis: MenuAxis, raw: number): number {
    const count = countOf(axis);
    const isInside = raw >= 0 && raw <= count - 1;
    return isInside
      ? applyDetent(raw, DETENT_EXPONENT[axis])
      : applyRubberBand(raw, count);
  }

  function follow(gesture: Gesture, time: number) {
    for (const axis of AXES) {
      const state = axes[axis];
      const raw = gesture.raw[axis];
      state.target = null;
      state.position = placeRaw(axis, raw);
      const samples = gesture.samples[axis];
      samples.push({ time, raw });
      if (samples.length > 20) samples.shift();
    }
    emitSteps();
    paint();
  }

  function release(gesture: Gesture, shouldProject: boolean) {
    for (const axis of AXES) {
      const state = axes[axis];
      const count = countOf(axis);
      const velocity = shouldProject
        ? estimateVelocity(gesture.samples[axis])
        : 0;
      const isInside = state.position >= 0 && state.position <= count - 1;
      settle(
        axis,
        projectTarget(state.position, velocity, count),
        isInside ? velocity : 0
      );
    }
  }

  // The wheel lands on an item, carrying the speed the list was drawn at.
  function releaseWheel() {
    window.clearTimeout(wheelTimer);
    if (!wheel) return;
    const gesture = wheel;
    wheel = null;
    for (const axis of AXES) {
      const state = axes[axis];
      const count = countOf(axis);
      const isInside = state.position >= 0 && state.position <= count - 1;
      settle(
        axis,
        pickWheelTarget(gesture.start[axis], gesture.raw[axis], count),
        isInside ? state.velocity : 0
      );
    }
  }

  function handlePointerDown(event: PointerEvent) {
    // A touch drag ends without a click, so the flag a drag sets is cleared by
    // the next touch rather than left to swallow that touch's tap.
    shouldSuppressClick = false;
    if (!isInputEnabled || !event.isPrimary || event.button !== 0) return;
    window.clearTimeout(wheelTimer);
    wheel = null;
    for (const state of Object.values(axes)) {
      if (state.target === null) continue;
      state.target = null;
      state.velocity = 0;
    }
    drag = {
      ...startGesture({ main: axes.main.position, sub: axes.sub.position }),
      pointerId: event.pointerId,
      lastX: event.clientX,
      lastY: event.clientY,
      isDragging: false,
      lead: "sub",
      crossTravel: 0,
    };
  }

  function handlePointerMove(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const dx = event.clientX - drag.lastX;
    const dy = event.clientY - drag.lastY;
    if (!drag.isDragging) {
      if (Math.hypot(dx, dy) < DRAG_START_PX) return;
      drag.isDragging = true;
      drag.lead = pickLead(dx, dy);
      stage.setPointerCapture(event.pointerId);
    }
    drag.lastX = event.clientX;
    drag.lastY = event.clientY;
    const isSideways = drag.lead === "sub";
    const along = isSideways ? dx : dy;
    const across = isSideways ? dy : dx;
    const crossBefore = measureCross(drag.crossTravel);
    drag.crossTravel += across;
    const crossMove = measureCross(drag.crossTravel) - crossBefore;
    drag.raw.main -= (isSideways ? crossMove : along) / options.sizeOf("main");
    drag.raw.sub -= (isSideways ? along : crossMove) / options.sizeOf("sub");
    follow(drag, event.timeStamp);
  }

  function handlePointerUp(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const gesture = drag;
    drag = null;
    // A tap that caught the list mid-motion stopped it between items, so it
    // settles onto the nearest one; a drag carries its release velocity.
    if (gesture.isDragging) shouldSuppressClick = true;
    release(gesture, gesture.isDragging);
  }

  function handleClickCapture(event: MouseEvent) {
    if (!shouldSuppressClick) return;
    shouldSuppressClick = false;
    event.preventDefault();
    event.stopPropagation();
  }

  function handleWheel(event: WheelEvent) {
    if (!isInputEnabled) return;
    event.preventDefault();
    const scale = event.deltaMode === 0 ? 1 : LINE_HEIGHT_PX;
    const deltaX =
      (event.deltaX || (event.shiftKey ? event.deltaY : 0)) * scale;
    const deltaY = (event.shiftKey ? 0 : event.deltaY) * scale;
    if (!wheel) {
      const origin = { main: axes.main.position, sub: axes.sub.position };
      wheel = {
        start: { main: axes.main.lastIndex, sub: axes.sub.lastIndex },
        raw: { ...origin },
        shown: { ...origin },
      };
      for (const state of Object.values(axes)) state.target = null;
    }
    wheel.raw.main += deltaY / options.sizeOf("main");
    wheel.raw.sub += deltaX / options.sizeOf("sub");
    animate();
    window.clearTimeout(wheelTimer);
    wheelTimer = window.setTimeout(releaseWheel, WHEEL_IDLE_MS);
  }

  function handleResize() {
    paint();
  }

  stage.addEventListener("pointerdown", handlePointerDown);
  stage.addEventListener("pointermove", handlePointerMove);
  stage.addEventListener("pointerup", handlePointerUp);
  stage.addEventListener("pointercancel", handlePointerUp);
  stage.addEventListener("click", handleClickCapture, { capture: true });
  stage.addEventListener("wheel", handleWheel, { passive: false });
  window.addEventListener("resize", handleResize);
  paint();

  return {
    goTo(axis, index) {
      settle(axis, clampIndex(index, countOf(axis)), axes[axis].velocity);
    },
    setInputEnabled(isEnabled) {
      isInputEnabled = isEnabled;
      if (isEnabled) return;
      drag = null;
      releaseWheel();
    },
    readFrame,
    repaint: paint,
    destroy() {
      cancelAnimationFrame(frame);
      window.clearTimeout(wheelTimer);
      stage.removeEventListener("pointerdown", handlePointerDown);
      stage.removeEventListener("pointermove", handlePointerMove);
      stage.removeEventListener("pointerup", handlePointerUp);
      stage.removeEventListener("pointercancel", handlePointerUp);
      stage.removeEventListener("click", handleClickCapture, { capture: true });
      stage.removeEventListener("wheel", handleWheel);
      window.removeEventListener("resize", handleResize);
    },
  };
}
