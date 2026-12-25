import React, { useEffect, useRef } from 'react';

export default function CyberBackground() {
  const ref = useRef(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    let id;
    let w = (cv.width = window.innerWidth);
    let h = (cv.height = window.innerHeight);

    const nodes = Array.from({ length: Math.min(44, Math.floor(w / 32)) }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35,
    }));

    const onR = () => {
      w = cv.width = window.innerWidth;
      h = cv.height = window.innerHeight;
    };
    window.addEventListener('resize', onR);

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      nodes.forEach((a, i) => {
        a.x += a.vx;
        a.y += a.vy;
        if (a.x < 0 || a.x > w) a.vx *= -1;
        if (a.y < 0 || a.y > h) a.vy *= -1;
        ctx.beginPath();
        ctx.arc(a.x, a.y, 1.5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,229,255,0.38)';
        ctx.fill();
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 140) {
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `rgba(56,189,248,${(1 - d / 140) * 0.14})`;
            ctx.stroke();
          }
        }
      });
      id = requestAnimationFrame(draw);
    };
    draw();

    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener('resize', onR);
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-cyber-bg cyber-grid">
      <div className="absolute -top-40 left-1/4 h-[520px] w-[520px] rounded-full bg-cyan-500/10 blur-[120px]" />
      <div className="absolute bottom-0 right-1/4 h-[460px] w-[460px] rounded-full bg-violet-600/12 blur-[120px]" />
      <canvas ref={ref} className="h-full w-full opacity-75" />
    </div>
  );
}