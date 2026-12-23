'use client';

import { useCallback, useEffect, useRef, type CSSProperties } from 'react';
import { OCEAN_FRAGMENT, OCEAN_VERTEX } from './oceanShader';
import stillTall from './ocean-still-tall.webp';
import stillWide from './ocean-still-wide.webp';

const FRAME_MS = 1000 / 30;
const CALM_FRAME_MS = 1000 / 20; // while breathing, to save battery on long sessions
const DARK_FRAME_MS = 1000 / 15; // deep in the page there is little left to see
const DEPTH_CHANGE_MS = 900; // sinking or rising between screens
const QUALITY_STEPS = [0.6, 0.45, 0.34]; // canvas pixels per CSS pixel; water is soft, so small is fine
const MAX_PIXELS = 420_000;
const SLOW_RATIO = 1.7; // a frame this much later than planned counts as slow
const SLOW_FRAMES_ALLOWED = 45;

const FIRST_SCHOOL_SECONDS = 6;
const SCHOOL_GAP_SECONDS = { min: 45, max: 85 };

const STILL_IMAGES = {
  '--still-tall': `url(${stillTall.src})`,
  '--still-wide': `url(${stillWide.src})`,
} as CSSProperties;

interface OceanBackgroundProps {
  showFish: boolean;
  /** Holds the water at one depth. Null means it follows scrolling. */
  fixedDepth: number | null;
  /** Draws fewer frames, for screens people look at for a long time. */
  isCalm: boolean;
}

function scrollDepth(): number {
  return Math.min(1, Math.max(0, window.scrollY / Math.max(1, window.innerHeight * 0.9)));
}

function buildProgram(gl: WebGLRenderingContext): WebGLProgram | null {
  const program = gl.createProgram();
  if (!program) return null;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, OCEAN_VERTEX],
    [gl.FRAGMENT_SHADER, OCEAN_FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
}

/** Runs the moving water. Returns a cleanup function, or null if this device can't run it. */
function startOcean(
  canvas: HTMLCanvasElement,
  wantsFish: () => boolean,
  getDepth: () => number,
  isCalm: () => boolean,
  onGiveUp: () => void,
): (() => void) | null {
  const gl = canvas.getContext('webgl', {
    alpha: false,
    antialias: false,
    depth: false,
    powerPreference: 'low-power',
    failIfMajorPerformanceCaveat: true,
  });
  if (!gl || gl.isContextLost()) return null;
  const program = buildProgram(gl);
  if (!program) return null;
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const at = (name: string) => gl.getUniformLocation(program, name);
  const uniforms = {
    size: at('size'),
    px: at('px'),
    time: at('time'),
    depth: at('depth'),
    school: at('school'),
  };

  const startSeconds = Math.random() * 600; // a different sea on every visit
  let elapsed = 0;
  let quality = 0;
  let scale = QUALITY_STEPS[0];
  let frame = 0;
  let timer = 0;
  let lastDraw = 0;
  let slowFrames = 0;

  const school = { startsAt: FIRST_SCHOOL_SECONDS, height: 0.27, heading: 1, strength: 0 };
  let hadFish = wantsFish();

  const updateSchool = (step: number): number => {
    const hasFish = wantsFish();
    if (hasFish && !hadFish) school.startsAt = elapsed - 7; // switched on: already in view
    hadFish = hasFish;

    const crossing = 24 + 13 * (canvas.width / canvas.height);
    const progress = (elapsed - school.startsAt) / crossing;
    if (progress > 1) {
      const { min, max } = SCHOOL_GAP_SECONDS;
      school.startsAt = elapsed + min + Math.random() * (max - min);
      school.height = 0.2 + Math.random() * 0.16;
      school.heading = Math.random() < 0.5 ? -1 : 1;
    }
    const target = hasFish && progress >= 0 && progress <= 1 ? 1 : 0;
    school.strength += (target - school.strength) * Math.min(1, step * 1.6);
    return progress;
  };

  const draw = (step: number) => {
    elapsed += step;
    const progress = updateSchool(step);
    gl.uniform2f(uniforms.size, canvas.width, canvas.height);
    gl.uniform1f(uniforms.px, scale);
    gl.uniform1f(uniforms.time, startSeconds + elapsed);
    gl.uniform1f(uniforms.depth, getDepth());
    gl.uniform4f(uniforms.school, progress, school.height, school.heading, school.strength);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    canvas.style.opacity = '1';
  };

  const resize = () => {
    const { clientWidth, clientHeight } = canvas;
    const area = Math.max(1, clientWidth * clientHeight);
    scale = Math.min(QUALITY_STEPS[quality], Math.sqrt(MAX_PIXELS / area));
    canvas.width = Math.max(1, Math.round(clientWidth * scale));
    canvas.height = Math.max(1, Math.round(clientHeight * scale));
    gl.viewport(0, 0, canvas.width, canvas.height);
    draw(0);
  };

  // Struggling device: draw fewer pixels first, then settle for the still picture.
  const checkSpeed = (gap: number, wait: number) => {
    if (gap > 500) return; // just came back from a pause
    slowFrames = gap > wait * SLOW_RATIO ? slowFrames + 1 : Math.max(0, slowFrames - 2);
    if (slowFrames < SLOW_FRAMES_ALLOWED) return;
    slowFrames = 0;
    quality += 1;
    if (quality < QUALITY_STEPS.length) resize();
    else onGiveUp();
  };

  const tick = (now: number) => {
    const wait = getDepth() > 0.95 ? DARK_FRAME_MS : isCalm() ? CALM_FRAME_MS : FRAME_MS;
    const gap = lastDraw > 0 ? now - lastDraw : wait;
    if (gap < wait - 4) {
      frame = requestAnimationFrame(tick);
      return;
    }
    lastDraw = now;
    draw(Math.min(0.1, gap / 1000));
    // Sleep until the next frame is nearly due instead of waking on every screen refresh.
    timer = window.setTimeout(() => {
      frame = requestAnimationFrame(tick);
    }, wait - 12);
    checkSpeed(gap, wait);
  };

  const pause = () => {
    window.clearTimeout(timer);
    cancelAnimationFrame(frame);
    lastDraw = 0;
  };
  const handleVisibility = () => {
    pause();
    if (!document.hidden) frame = requestAnimationFrame(tick);
  };
  const handleLost = () => onGiveUp();

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  document.addEventListener('visibilitychange', handleVisibility);
  canvas.addEventListener('webglcontextlost', handleLost);
  handleVisibility();

  return () => {
    pause();
    observer.disconnect();
    document.removeEventListener('visibilitychange', handleVisibility);
    canvas.removeEventListener('webglcontextlost', handleLost);
    canvas.style.opacity = '0';
    // Free the graphics memory once the canvas is really gone.
    window.setTimeout(() => {
      if (!canvas.isConnected) gl.getExtension('WEBGL_lose_context')?.loseContext();
    }, 1000);
  };
}

/** The sea behind the page: a still picture first, with the moving scene fading in over it. */
export default function OceanBackground({ showFish, fixedDepth, isCalm }: OceanBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const shadeRef = useRef<HTMLDivElement>(null);
  const showFishRef = useRef(showFish);
  showFishRef.current = showFish;
  const isCalmRef = useRef(isCalm);
  isCalmRef.current = isCalm;

  // The depth this screen asks for, reached gently when the screen changes.
  const fixedDepthRef = useRef(fixedDepth);
  const shownDepth = useRef(0);
  const change = useRef({ from: 0, at: Number.NEGATIVE_INFINITY });
  if (fixedDepthRef.current !== fixedDepth) {
    fixedDepthRef.current = fixedDepth;
    change.current = { from: shownDepth.current, at: performance.now() };
  }
  const targetDepth = useCallback(() => fixedDepthRef.current ?? scrollDepth(), []);
  const getDepth = useCallback(() => {
    const { from, at } = change.current;
    const progress = Math.min(1, (performance.now() - at) / DEPTH_CHANGE_MS);
    const eased = 1 - (1 - progress) ** 3;
    shownDepth.current = from + (targetDepth() - from) * eased;
    return shownDepth.current;
  }, [targetDepth]);

  // The still picture darkens with depth too.
  const shade = useCallback(() => {
    if (shadeRef.current) shadeRef.current.style.opacity = String(targetDepth() * 0.82);
  }, [targetDepth]);

  useEffect(shade, [shade, fixedDepth]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let stop: (() => void) | null = null;

    const goStill = () => {
      stop?.();
      stop = null;
    };
    const choose = () => {
      goStill();
      if (motion.matches) return;
      stop = startOcean(canvas, () => showFishRef.current, getDepth, () => isCalmRef.current, goStill);
    };

    choose();
    motion.addEventListener('change', choose);
    window.addEventListener('scroll', shade, { passive: true });
    return () => {
      stop?.();
      motion.removeEventListener('change', choose);
      window.removeEventListener('scroll', shade);
    };
  }, [getDepth, shade]);

  return (
    <div className="absolute inset-0">
      <div
        style={STILL_IMAGES}
        className="absolute inset-0 bg-[image:var(--still-tall)] bg-cover bg-top landscape:bg-[image:var(--still-wide)]"
      />
      <div ref={shadeRef} className="absolute inset-0 bg-deep opacity-0 transition-opacity duration-300" />
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full opacity-0 transition-opacity duration-[1600ms] ease-out"
      />
    </div>
  );
}
