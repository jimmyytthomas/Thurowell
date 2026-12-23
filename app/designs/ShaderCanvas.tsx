'use client';

import { useEffect, useRef } from 'react';

interface ShaderCanvasProps {
  /** Fragment shader. Receives `size` (pixels), `time` (seconds) and `depth` (0 to 1). */
  fragment: string;
  /** Read once per frame, for example to follow scrolling. */
  getDepth?: () => number;
  className?: string;
}

const VERTEX = 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }';
const FRAME_MS = 1000 / 30;
const MAX_PIXELS = 900_000; // keeps large screens cool and quiet
const STILL_TIME = 8;

/** Decorative light. Without WebGL it stays transparent and the page background shows. */
export default function ShaderCanvas({ fragment, getDepth, className = '' }: ShaderCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const getDepthRef = useRef(getDepth);
  getDepthRef.current = getDepth;

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas?.getContext('webgl', { antialias: false });
    if (!canvas || !gl) return;

    const program = gl.createProgram();
    if (!program) return;
    for (const [type, source] of [
      [gl.VERTEX_SHADER, VERTEX],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(type);
      if (!shader) return;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, 'p');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const sizeAt = gl.getUniformLocation(program, 'size');
    const timeAt = gl.getUniformLocation(program, 'time');
    const depthAt = gl.getUniformLocation(program, 'depth');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

    let frame = 0;
    let lastDraw = 0;
    let isVisible = true;

    const draw = (seconds: number) => {
      gl.uniform2f(sizeAt, canvas.width, canvas.height);
      gl.uniform1f(timeAt, seconds);
      gl.uniform1f(depthAt, getDepthRef.current?.() ?? 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      canvas.style.opacity = '1';
    };

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (now - lastDraw < FRAME_MS) return;
      lastDraw = now;
      draw(STILL_TIME + now / 1000);
    };

    const run = () => {
      cancelAnimationFrame(frame);
      if (motion.matches) draw(STILL_TIME);
      else if (isVisible) frame = requestAnimationFrame(tick);
    };

    // With reduced motion the light holds still, but still darkens with scrolling.
    const handleScroll = () => {
      if (motion.matches) draw(STILL_TIME);
    };

    const resize = new ResizeObserver(() => {
      const area = Math.max(1, canvas.clientWidth * canvas.clientHeight);
      const scale = Math.min(window.devicePixelRatio, 1.75, Math.sqrt(MAX_PIXELS / area));
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * scale));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
      run();
    });
    const visibility = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
      run();
    });

    resize.observe(canvas);
    visibility.observe(canvas);
    motion.addEventListener('change', run);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      visibility.disconnect();
      motion.removeEventListener('change', run);
      window.removeEventListener('scroll', handleScroll);
    };
  }, [fragment]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className={`pointer-events-none opacity-0 transition-opacity duration-[1600ms] ease-out motion-reduce:transition-none ${className}`}
    />
  );
}
