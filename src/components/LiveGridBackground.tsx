import { useEffect, useRef } from "react";

/**
 * Moving background for the login page: a slowly drifting "power grid" of nodes and lines,
 * with gold energy pulses running along the lines. Drawn on a canvas (no libraries).
 *
 * - Light on the CPU: at most ~40 frames per second, pixel ratio capped at 1.5,
 *   node count scales with screen size, stops while the tab is hidden.
 * - Users who ask for reduced motion (OS setting) get a single still frame.
 */

interface Node {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
}

interface Pulse {
  a: number; // node index
  b: number; // node index
  t: number; // 0..1 along the line
  speed: number;
}

const LINK_DISTANCE = 170;
const FRAME_MS = 25;

export default function LiveGridBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 0;
    let height = 0;
    let nodes: Node[] = [];
    let pulses: Pulse[] = [];
    let raf = 0;
    let last = 0;

    function setup() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = canvas!.clientWidth;
      height = canvas!.clientHeight;
      canvas!.width = Math.round(width * dpr);
      canvas!.height = Math.round(height * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.max(28, Math.min(90, Math.round((width * height) / 16000)));
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.25,
        vy: (Math.random() - 0.5) * 0.25,
        r: Math.random() < 0.15 ? 2.4 : 1.4, // a few bigger "substations"
      }));
      pulses = [];
    }

    function spawnPulse() {
      const a = Math.floor(Math.random() * nodes.length);
      let best = -1;
      let bestD = Infinity;
      for (let i = 0; i < nodes.length; i++) {
        if (i === a) continue;
        const d = Math.hypot(nodes[i].x - nodes[a].x, nodes[i].y - nodes[a].y);
        if (d < LINK_DISTANCE && d > 40 && d < bestD && Math.random() < 0.7) {
          best = i;
          bestD = d;
        }
      }
      if (best >= 0) pulses.push({ a, b: best, t: 0, speed: 0.006 + Math.random() * 0.01 });
    }

    function draw(move: boolean) {
      ctx!.clearRect(0, 0, width, height);

      if (move) {
        for (const n of nodes) {
          n.x += n.vx;
          n.y += n.vy;
          if (n.x < -20) n.x = width + 20;
          if (n.x > width + 20) n.x = -20;
          if (n.y < -20) n.y = height + 20;
          if (n.y > height + 20) n.y = -20;
        }
      }

      // Lines between nearby nodes (fainter when further apart)
      ctx!.lineWidth = 1;
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[i].x - nodes[j].x;
          const dy = nodes[i].y - nodes[j].y;
          const d = Math.hypot(dx, dy);
          if (d < LINK_DISTANCE) {
            ctx!.strokeStyle = `rgba(255, 210, 200, ${0.24 * (1 - d / LINK_DISTANCE)})`;
            ctx!.beginPath();
            ctx!.moveTo(nodes[i].x, nodes[i].y);
            ctx!.lineTo(nodes[j].x, nodes[j].y);
            ctx!.stroke();
          }
        }
      }

      // Nodes
      for (const n of nodes) {
        ctx!.fillStyle = n.r > 2 ? "rgba(255, 226, 120, 0.75)" : "rgba(255, 220, 210, 0.45)";
        ctx!.beginPath();
        ctx!.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx!.fill();
      }

      // Energy pulses
      if (move) {
        if (pulses.length < Math.max(6, nodes.length / 5) && Math.random() < 0.12) spawnPulse();
        pulses = pulses.filter((p) => (p.t += p.speed) < 1);
      }
      for (const p of pulses) {
        const a = nodes[p.a];
        const b = nodes[p.b];
        const x = a.x + (b.x - a.x) * p.t;
        const y = a.y + (b.y - a.y) * p.t;
        const fade = Math.sin(Math.PI * p.t); // fades in and out along the line
        const glow = ctx!.createRadialGradient(x, y, 0, x, y, 10);
        glow.addColorStop(0, `rgba(255, 214, 0, ${0.9 * fade})`);
        glow.addColorStop(1, "rgba(255, 214, 0, 0)");
        ctx!.fillStyle = glow;
        ctx!.beginPath();
        ctx!.arc(x, y, 10, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.fillStyle = `rgba(255, 245, 200, ${fade})`;
        ctx!.beginPath();
        ctx!.arc(x, y, 1.8, 0, Math.PI * 2);
        ctx!.fill();
      }
    }

    function loop(now: number) {
      raf = requestAnimationFrame(loop);
      if (now - last < FRAME_MS) return;
      last = now;
      draw(true);
    }

    function start() {
      cancelAnimationFrame(raf);
      if (reduceMotion) {
        draw(false);
      } else if (!document.hidden) {
        raf = requestAnimationFrame(loop);
      }
    }

    const onResize = () => {
      setup();
      start();
    };
    const onVisibility = () => (document.hidden ? cancelAnimationFrame(raf) : start());

    setup();
    if (reduceMotion) {
      for (let i = 0; i < 6; i++) spawnPulse();
      pulses.forEach((p) => (p.t = 0.5));
    }
    start();
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* Slowly moving maroon / gold light behind the grid */}
      <div className="absolute inset-0 bg-[linear-gradient(160deg,var(--color-brand-900),var(--color-brand-950))]" />
      <div className="login-aurora absolute -left-[20%] -top-[30%] h-[80vmax] w-[80vmax] rounded-full bg-[radial-gradient(closest-side,rgb(161_31_31/0.55),transparent)]" />
      <div className="login-aurora-2 absolute -bottom-[35%] -right-[25%] h-[70vmax] w-[70vmax] rounded-full bg-[radial-gradient(closest-side,rgb(245_208_0/0.16),transparent)]" />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      {/* Darken the edges so the card stands out */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,rgb(20_0_0/0.55))]" />
    </div>
  );
}
