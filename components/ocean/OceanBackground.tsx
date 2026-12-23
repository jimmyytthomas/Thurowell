'use client';

import { useCallback, useEffect, useRef } from 'react';
import type { FishLane } from './oceanStore';
import { OCEAN_FRAGMENT, OCEAN_VERTEX } from './oceanShader';
import StillOcean from './StillOcean';

const FRAME_MS = 1000 / 30;
const CALM_FRAME_MS = 1000 / 20; // while breathing, to save battery on long sessions
const DEPTH_CHANGE_MS = 850; // sinking or rising between screens
const QUALITY_STEPS = [0.6, 0.45, 0.34]; // canvas pixels per CSS pixel; water is soft, so small is fine
const MAX_PIXELS = 420_000;
const SLOW_RATIO = 1.7; // a frame this much later than planned counts as slow
const SLOW_FRAMES_ALLOWED = 45;

const FIRST_SCHOOL_SECONDS = 6;
// Half the height of a school with every wobble included, as a share of the screen height.
const SCHOOL_REACH = 0.095;
const SCHOOL_GAP_SECONDS = { min: 45, max: 85 };

interface OceanBackgroundProps {
  /** Where fish may swim. Null, or too narrow a strip, means none. */
  fishLane: FishLane | null;
  /** 0 at the surface, 1 in the dark. Changes are reached gently. */
  depth: number;
  /** On a page below the home page. */
  isUnder: boolean;
  /** Draws fewer frames, for screens people look at for a long time. */
  isCalm: boolean;
}

type Position = { depth: number; under: number };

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
  getFishLane: () => FishLane | null,
  getPosition: () => Position,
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
    under: at('under'),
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

  const school = { startsAt: FIRST_SCHOOL_SECONDS, place: 0.5, height: 0.2, heading: 1, strength: 0 };
  let hadFish = false;

  const updateSchool = (step: number): number => {
    const lane = getFishLane();
    const top = (lane?.top ?? 0) / Math.max(1, canvas.clientHeight) + SCHOOL_REACH;
    const bottom = (lane?.bottom ?? 0) / Math.max(1, canvas.clientHeight) - SCHOOL_REACH;
    const hasFish = lane !== null && bottom >= top;
    if (hasFish) school.height = top + (bottom - top) * school.place;
    // Back on the home page: start a new school soon, not one that is already half-way.
    if (hasFish && !hadFish) school.startsAt = Math.max(school.startsAt, elapsed + 1);
    hadFish = hasFish;

    const crossing = 24 + 13 * (canvas.width / canvas.height);
    const progress = (elapsed - school.startsAt) / crossing;
    if (progress > 1) {
      const { min, max } = SCHOOL_GAP_SECONDS;
      school.startsAt = elapsed + min + Math.random() * (max - min);
      school.place = Math.random();
      school.heading = Math.random() < 0.5 ? -1 : 1;
    }
    const target = hasFish && progress >= 0 && progress <= 1 ? 1 : 0;
    school.strength += (target - school.strength) * Math.min(1, step * (target === 0 ? 9 : 1.6));
    return progress;
  };

  const draw = (step: number) => {
    elapsed += step;
    const progress = updateSchool(step);
    gl.uniform2f(uniforms.size, canvas.width, canvas.height);
    gl.uniform1f(uniforms.px, scale);
    gl.uniform1f(uniforms.time, startSeconds + elapsed);
    const { depth, under } = getPosition();
    gl.uniform1f(uniforms.depth, depth);
    gl.uniform1f(uniforms.under, under);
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
    const wait = isCalm() ? CALM_FRAME_MS : FRAME_MS;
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
export default function OceanBackground({ fishLane, depth, isUnder, isCalm }: OceanBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fishLaneRef = useRef(fishLane);
  fishLaneRef.current = fishLane;
  const isCalmRef = useRef(isCalm);
  isCalmRef.current = isCalm;

  // Where this screen asks the water to be, reached gently when the screen changes.
  const under = isUnder ? 1 : 0;
  const target = useRef<Position>({ depth, under });
  const shown = useRef<Position>({ depth, under });
  const change = useRef({ from: shown.current, at: Number.NEGATIVE_INFINITY });
  if (target.current.depth !== depth || target.current.under !== under) {
    target.current = { depth, under };
    change.current = { from: shown.current, at: performance.now() };
  }
  const getPosition = useCallback(() => {
    const { from, at } = change.current;
    const progress = Math.min(1, (performance.now() - at) / DEPTH_CHANGE_MS);
    const eased = 1 - (1 - progress) ** 3;
    shown.current = {
      depth: from.depth + (target.current.depth - from.depth) * eased,
      under: from.under + (target.current.under - from.under) * eased,
    };
    return shown.current;
  }, []);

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
      stop = startOcean(canvas, () => fishLaneRef.current, getPosition, () => isCalmRef.current, goStill);
    };

    choose();
    motion.addEventListener('change', choose);
    return () => {
      stop?.();
      motion.removeEventListener('change', choose);
    };
  }, [getPosition]);

  return (
    <div className="absolute inset-0">
      <StillOcean />
      <div className="absolute inset-0 bg-deep transition-opacity duration-300" style={{ opacity: depth * 0.82 }} />
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full opacity-0 transition-opacity duration-[1600ms] ease-out"
      />
    </div>
  );
}
