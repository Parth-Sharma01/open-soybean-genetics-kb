import { useEffect, useRef } from 'react';

interface AtlasDNA3DProps {
  width?: number;
  height?: number;
  tiltDeg?: number;
  speed?: number;
  opacity?: number;
  className?: string;
}

/** Smooth 60fps 3D-perspective rotating DNA double helix rendered on Canvas. */
export function AtlasDNA3D({
  width = 160,
  height = 240,
  tiltDeg = 18,
  speed = 0.025,
  opacity = 1,
  className = '',
}: AtlasDNA3DProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hoveredRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    let rafId = 0;
    let phase = 0;
    let visible = true;
    let lastFrame = 0;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const basePairs = 12;
    const amp = width * 0.28;
    const cyStart = height * 0.08;
    const cyEnd = height * 0.92;

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
      },
      { threshold: 0.05 },
    );
    observer.observe(canvas);

    const draw = (now = 0) => {
      if (!reduced) {
        rafId = requestAnimationFrame(draw);
      }
      if (!visible || (!reduced && now - lastFrame < 33)) return; // cap at ~30fps
      lastFrame = now;
      ctx.clearRect(0, 0, width, height);
      ctx.save();
      ctx.globalAlpha = opacity;
      ctx.translate(width / 2, height / 2);
      ctx.rotate((tiltDeg * Math.PI) / 180);
      ctx.translate(-width / 2, -height / 2);

      const points: {
        x1: number;
        z1: number;
        x2: number;
        z2: number;
        y: number;
      }[] = [];

      for (let i = 0; i < basePairs; i++) {
        const t = i / (basePairs - 1);
        const y = cyStart + t * (cyEnd - cyStart);
        const angle = phase + i * 0.55;
        const x1 = width / 2 + Math.cos(angle) * amp;
        const z1 = Math.sin(angle);
        const x2 = width / 2 + Math.cos(angle + Math.PI) * amp;
        const z2 = Math.sin(angle + Math.PI);
        points.push({ x1, z1, x2, z2, y });
      }

      // Connecting base-pair rungs
      for (const p of points) {
        const depth = (p.z1 + p.z2 + 2) / 4;
        ctx.beginPath();
        ctx.moveTo(p.x1, p.y);
        ctx.lineTo(p.x2, p.y);
        ctx.strokeStyle = `rgba(46, 125, 79, ${0.22 + depth * 0.28})`;
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }

      // Backbone curve helper
      const drawStrand = (which: 1 | 2) => {
        ctx.beginPath();
        points.forEach((p, idx) => {
          const x = which === 1 ? p.x1 : p.x2;
          if (idx === 0) ctx.moveTo(x, p.y);
          else ctx.lineTo(x, p.y);
        });
        ctx.strokeStyle = which === 1 ? 'rgba(23, 69, 43, 0.72)' : 'rgba(65, 138, 92, 0.68)';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.stroke();
      };
      drawStrand(1);
      drawStrand(2);

      // Depth-sorted nucleotides (3D pop)
      const nodes: { x: number; y: number; z: number; primary: boolean }[] = [];
      for (const p of points) {
        nodes.push({ x: p.x1, y: p.y, z: p.z1, primary: true });
        nodes.push({ x: p.x2, y: p.y, z: p.z2, primary: false });
      }
      nodes.sort((a, b) => a.z - b.z);

      for (const n of nodes) {
        const norm = (n.z + 1) / 2; // 0 (back) -> 1 (front)
        const r = 3.2 + norm * 3.8;
        ctx.beginPath();
        ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
        ctx.fillStyle = n.primary
          ? `rgba(23, 69, 43, ${0.35 + norm * 0.65})`
          : `rgba(92, 158, 108, ${0.32 + norm * 0.63})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(250, 249, 243, ${0.45 + norm * 0.45})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      ctx.restore();
      if (!reduced) {
        phase += hoveredRef.current ? speed * 2.2 : speed;
      }
    };

    draw();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(rafId);
    };
  }, [width, height, tiltDeg, speed, opacity]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width, height }}
      onMouseEnter={() => {
        hoveredRef.current = true;
      }}
      onMouseLeave={() => {
        hoveredRef.current = false;
      }}
      className={className}
      aria-hidden="true"
    />
  );
}
