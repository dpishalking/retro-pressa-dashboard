"use client";

import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from "react";

/**
 * Lightweight canvas confetti, adapted from the 21st.dev "Burst" idea (@tinkerers-labs):
 * draws nothing until fired, stops its animation loop when the last piece falls,
 * respects prefers-reduced-motion. No dependencies.
 */
export type ConfettiHandle = { fire: (options?: { count?: number; originY?: number }) => void };

type Piece = { x: number; y: number; vx: number; vy: number; life: number; spin: number; angle: number; size: number; color: string };

const COLORS = ["#e11d48", "#fb7185", "#f97316", "#fbbf24", "#2563eb", "#16a34a"];

export const ConfettiBurst = forwardRef<ConfettiHandle, { className?: string }>(function ConfettiBurst({ className = "" }, ref) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pieces = useRef<Piece[]>([]);
  const frame = useRef<number | null>(null);
  const last = useRef(0);

  const loop = useCallback((time: number) => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (canvas.width !== Math.round(width * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }
    const delta = Math.min(0.05, last.current ? (time - last.current) / 1000 : 0.016);
    last.current = time;
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, width, height);
    pieces.current = pieces.current.filter((piece) => {
      piece.life -= delta;
      piece.vy += 900 * delta;
      piece.vx *= 0.99;
      piece.x += piece.vx * delta;
      piece.y += piece.vy * delta;
      piece.angle += piece.spin * delta;
      if (piece.life <= 0 || piece.y > height + 20) return false;
      context.save();
      context.globalAlpha = Math.min(1, piece.life * 1.6);
      context.translate(piece.x, piece.y);
      context.rotate(piece.angle);
      context.fillStyle = piece.color;
      context.fillRect(-piece.size / 2, -piece.size / 4, piece.size, piece.size / 2);
      context.restore();
      return true;
    });
    if (pieces.current.length) {
      frame.current = requestAnimationFrame(loop);
    } else {
      frame.current = null;
      last.current = 0;
    }
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      fire: (options) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const width = canvas.clientWidth;
        const height = canvas.clientHeight;
        const count = options?.count ?? 90;
        for (let index = 0; index < count; index += 1) {
          const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
          const power = 520 * (0.45 + Math.random() * 0.75);
          pieces.current.push({
            x: width / 2 + (Math.random() - 0.5) * 80,
            y: height * (options?.originY ?? 0.45),
            vx: Math.cos(angle) * power,
            vy: Math.sin(angle) * power,
            life: 1.4 + Math.random() * 1.1,
            spin: (Math.random() - 0.5) * 14,
            angle: Math.random() * Math.PI,
            size: 7 + Math.random() * 7,
            color: COLORS[index % COLORS.length]
          });
        }
        if (frame.current === null) frame.current = requestAnimationFrame(loop);
      }
    }),
    [loop]
  );

  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    },
    []
  );

  return <canvas ref={canvasRef} aria-hidden="true" className={`pointer-events-none fixed inset-0 z-50 h-full w-full ${className}`} />;
});
