/**
 * The dive: zoom into the glowing orb, swap pages while it fills the screen, then let it clear.
 * Uses compositor animations (transform and opacity), which keep running while a page loads.
 */

const FILL_MS = 360;
const REVEAL_MS = 380;
const HEAD_START_MS = 100; // begin the page swap just before the screen is fully covered
const FADE_IN_MS = 180; // reduced motion
const FADE_OUT_MS = 220; // reduced motion
const GIVE_UP_MS = 10_000;
const STEPS = 16;
export const DIVER_SIZE = 240;

type Stage = { diver: HTMLElement; light: HTMLElement; deep: HTMLElement; water: HTMLElement };

type DiveOptions = {
  /** Everything that should fade away: words, list and the page's own orb. */
  content: HTMLElement;
  /** The page's orb, wherever it currently is, even scrolled out of view. */
  orb: HTMLElement;
  navigate: () => void;
};

type Dive = { hasLeft: boolean; arrive: () => void; cancel: () => void };

let stage: Stage | null = null;
let current: Dive | null = null;

export function registerStage(next: Stage | null): void {
  if (next === null) current?.cancel();
  stage = next;
}

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Zoom keyframes. Size grows by ratio, so the speed feels even; both ease out. */
function zoomFrames(orb: DOMRect): Keyframe[] {
  const { innerWidth, innerHeight } = window;
  const startX = orb.left + orb.width / 2 - innerWidth / 2;
  const startY = orb.top + orb.height / 2 - innerHeight / 2;
  const startScale = orb.width / DIVER_SIZE;
  const endScale = (Math.hypot(innerWidth, innerHeight) / (DIVER_SIZE * 0.84)) * 1.05;
  return Array.from({ length: STEPS + 1 }, (_, i) => {
    const t = i / STEPS;
    const travel = 1 - (1 - t) ** 2.6;
    const growth = 1 - (1 - t) ** 1.5;
    const scale = startScale * (endScale / startScale) ** growth;
    return {
      offset: t,
      transform: `translate(${startX * (1 - travel)}px, ${startY * (1 - travel)}px) scale(${scale})`,
    };
  });
}

/** Starts a dive. Does nothing if one is already under way, so a second tap is harmless. */
export function startDive({ content, orb, navigate }: DiveOptions): void {
  if (current) return;
  if (!stage) {
    navigate();
    return;
  }

  const { diver, light, deep, water } = stage;
  const isReduced = prefersReducedMotion();
  const animations: Animation[] = [];
  const play = (element: HTMLElement, frames: Keyframe[], options: KeyframeAnimationOptions) => {
    const animation = element.animate(frames, { fill: 'both', ...options });
    animations.push(animation);
    return animation;
  };

  let giveUpTimer = 0;
  let leaveTimer = 0;
  let isFilled = false;
  let hasArrived = false;
  const finish = () => {
    window.clearTimeout(giveUpTimer);
    window.clearTimeout(leaveTimer);
    animations.forEach((animation) => animation.cancel());
    diver.style.visibility = 'hidden';
    orb.style.visibility = '';
    content.style.pointerEvents = '';
    if (current === dive) current = null;
  };

  const revealWhenReady = () => {
    if (!isFilled || !hasArrived) return;
    // Two frames: make sure the new screen is painted underneath before uncovering it.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (current !== dive) return;
        const reveal = play(diver, [{ opacity: 1 }, { opacity: 0 }], {
          duration: isReduced ? FADE_OUT_MS : REVEAL_MS,
          easing: isReduced ? 'ease-out' : 'cubic-bezier(.3,.1,.3,1)',
        });
        reveal.onfinish = finish;
      }),
    );
  };

  const dive: Dive = {
    hasLeft: false,
    cancel: finish,
    arrive: () => {
      if (!dive.hasLeft || hasArrived) return;
      hasArrived = true;
      revealWhenReady();
    },
  };
  current = dive;
  giveUpTimer = window.setTimeout(finish, GIVE_UP_MS);

  const orbRect = orb.getBoundingClientRect();
  content.style.pointerEvents = 'none';
  diver.style.visibility = 'visible';

  let cover: Animation;
  if (isReduced) {
    // A plain, still blue that fades over everything. No movement.
    play(light, [{ opacity: 0 }, { opacity: 0 }], { duration: 1 });
    play(deep, [{ opacity: 1 }, { opacity: 1 }], { duration: 1 });
    play(diver, [{ transform: `scale(${(Math.hypot(window.innerWidth, window.innerHeight) / (DIVER_SIZE * 0.84)) * 1.05})` }], { duration: 1 });
    cover = play(diver, [{ opacity: 0 }, { opacity: 1 }], { duration: FADE_IN_MS, delay: 60, easing: 'ease-out' });
  } else {
    orb.style.visibility = 'hidden'; // the diver takes its place, same spot and size
    play(content, [{ opacity: 1 }, { opacity: 0 }], { duration: 170, delay: 90, easing: 'ease-in' });
    play(water, [{ transform: 'scale(1)' }, { transform: 'scale(1.7)' }], { duration: FILL_MS, easing: 'cubic-bezier(.3,.4,.4,1)' });
    // The pale light gives way to deep blue as it grows, so the screen never flashes white.
    play(light, [{ opacity: 1 }, { opacity: 1, offset: 0.12 }, { opacity: 0, offset: 0.64 }, { opacity: 0 }], { duration: FILL_MS });
    play(deep, [{ opacity: 0 }, { opacity: 1, offset: 0.5 }, { opacity: 1 }], { duration: FILL_MS });
    cover = play(diver, zoomFrames(orbRect), { duration: FILL_MS });
  }

  cover.onfinish = () => {
    isFilled = true;
    revealWhenReady();
  };
  leaveTimer = window.setTimeout(
    () => {
      dive.hasLeft = true;
      navigate();
    },
    isReduced ? 60 + FADE_IN_MS : FILL_MS - HEAD_START_MS,
  );
}

/** The starting screen calls this once it is in place. */
export function arriveFromDive(): void {
  current?.arrive();
}

/** The home page calls this when it appears or goes away, so nothing is ever left half-way. */
export function resetDive(when: 'appear' | 'leave'): void {
  if (when === 'leave' && current?.hasLeft) return; // leaving because of the dive itself
  current?.cancel();
}
