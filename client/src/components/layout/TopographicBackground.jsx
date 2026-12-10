import { useEffect, useRef } from "react";

const BG = "8, 6, 14";
const FRAME_MS = 1000/120;

export default function TopographicBackground() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let w = 0, h = 0, unit = 0, step = 0, cols = 0, band = 0;
    let raf = 0, last = 0, resizeRaf = 0;
    const start = performance.now();

    // Datos estáticos (se recalculan solo al cambiar el tamaño)
    let xs, s1, c1, s2, c2, s3, c3, ys;
    let lineData = [];
    let baseGrad = null;

    const setup = () => {
      const maxDpr = window.innerWidth > 1400 ? 1.5 : 2;
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      if (!w || !h) return;

      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      unit = Math.min(Math.max(w, 640), 1500);
      step = w < 700 ? 10 : 7;
      const count = Math.round(Math.min(Math.max(h / 22, 22), 46));
      cols = Math.ceil((w + step * 2) / step) + 1;
      band = ((h * 0.88) / (count - 1)) * 3;

      xs = new Float32Array(cols);
      s1 = new Float32Array(cols); c1 = new Float32Array(cols);
      s2 = new Float32Array(cols); c2 = new Float32Array(cols);
      s3 = new Float32Array(cols); c3 = new Float32Array(cols);
      ys = new Float32Array(cols);

      for (let k = 0; k < cols; k++) {
        const x = -step + k * step;
        const u = x / unit;
        xs[k] = x;
        s1[k] = Math.sin(u * 2.1);       c1[k] = Math.cos(u * 2.1);
        s2[k] = Math.sin(u * 4.4);       c2[k] = Math.cos(u * 4.4);
        s3[k] = Math.sin(u * 8.3);       c3[k] = Math.cos(u * 8.3);
      }

      lineData = [];
      for (let i = 0; i < count; i++) {
        const p = i / (count - 1);
        const depth = Math.pow(p, 1.25);
        lineData.push({
          i, p, depth,
          y0: h * (0.1 + 0.88 * depth),
          amp: unit * (0.012 + 0.04 * depth),
          shift: (p - 0.5) * unit * 0.12,
          hillAmp: unit * 0.07 * (0.4 + depth),
          isIndex: i % 6 === 0,
          B1: p * 3.1,
          B2: p * 5.2 + 1.3,
          B3: -p * 2.0,
        });
      }

      // Gradiente base en caché
      baseGrad = ctx.createLinearGradient(0, 0, w, 0);
      baseGrad.addColorStop(0, "rgba(120, 70, 230, 0)");
      baseGrad.addColorStop(0.5, "rgba(170, 120, 255, 1)");
      baseGrad.addColorStop(1, "rgba(120, 70, 230, 0)");
    };

    const draw = (t) => {
      if (!w) return;
      ctx.clearRect(0, 0, w, h);

      const hillX = w * (0.5 + 0.28 * Math.sin(t * 0.07));
      const invHillW = 1 / (unit * 0.28);

      const t1 = t * 0.32, t2 = -t * 0.45, t3 = t * 0.6;
      const fillStyle = `rgba(${BG}, 0.5)`;
      const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

      for (let n = 0; n < lineData.length; n++) {
        const L = lineData[n];

        // Fase de esta línea (6 trig por línea, no por punto)
        const a1 = t1 + L.B1, a2 = t2 + L.B2, a3 = t3 + L.B3;
        const sa1 = Math.sin(a1), ca1 = Math.cos(a1);
        const sa2 = Math.sin(a2), ca2 = Math.cos(a2);
        const sa3 = Math.sin(a3), ca3 = Math.cos(a3);
        const hx = hillX + L.shift;

        // Calcula la curva una sola vez
        for (let k = 0; k < cols; k++) {
          const wave =
            (s1[k] * ca1 + c1[k] * sa1) +
            0.5 * (s2[k] * ca2 + c2[k] * sa2) +
            0.22 * (s3[k] * ca3 + c3[k] * sa3);
          const d = (xs[k] - hx) * invHillW;
          ys[k] = L.y0 + L.amp * wave - Math.exp(-d * d) * L.hillAmp;
        }

        // Oclusión: banda angosta bajo la cresta (no hasta el fondo)
        ctx.beginPath();
        ctx.moveTo(xs[0], ys[0]);
        for (let k = 1; k < cols; k++) ctx.lineTo(xs[k], ys[k]);
        for (let k = cols - 1; k >= 0; k--) ctx.lineTo(xs[k], ys[k] + band);
        ctx.closePath();
        ctx.fillStyle = fillStyle;
        ctx.fill();

        // Trazo
        ctx.beginPath();
        ctx.moveTo(xs[0], ys[0]);
        for (let k = 1; k < cols; k++) ctx.lineTo(xs[k], ys[k]);

        if (L.isIndex) {
          ctx.strokeStyle = baseGrad;
          ctx.lineWidth = 0.8 + L.depth * 0.9;
          ctx.globalAlpha = 0.45 + L.depth * 0.5;
          ctx.stroke();

          // Destello que recorre la cresta
          const s = ((t * 0.045 + L.i * 0.137) % 1.4) - 0.2;
          const glow = ctx.createLinearGradient(0, 0, w, 0);
          glow.addColorStop(0, "rgba(220, 200, 255, 0)");
          glow.addColorStop(clamp(s - 0.14), "rgba(220, 200, 255, 0)");
          glow.addColorStop(clamp(s), "rgba(235, 220, 255, 0.95)");
          glow.addColorStop(clamp(s + 0.14), "rgba(220, 200, 255, 0)");
          glow.addColorStop(1, "rgba(220, 200, 255, 0)");
          ctx.strokeStyle = glow;
          ctx.lineWidth = 1.2 + L.depth * 1.2;
          ctx.globalAlpha = 0.9;
          ctx.stroke();
        } else {
          ctx.strokeStyle = baseGrad;
          ctx.lineWidth = 0.6 + L.depth * 0.7;
          ctx.globalAlpha = 0.14 + L.depth * 0.3;
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    };

    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      if (now - last < FRAME_MS) return; // tope de 120 fps
      last = now;
      draw((now - start) / 1000);
    };

    const onResize = () => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        setup();
        if (reduceMotion) draw(0);
      });
    };

    const onVisibility = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden && !reduceMotion) raf = requestAnimationFrame(loop);
    };

    const ro = new ResizeObserver(onResize);
    ro.observe(canvas);
    setup();

    if (reduceMotion) draw(0);
    else raf = requestAnimationFrame(loop);

    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(resizeRaf);
      document.removeEventListener("visibilitychange", onVisibility);
      ro.disconnect();
    };
  }, []);

  return (
    <div className="topographic-background" aria-hidden="true">
      <canvas ref={canvasRef} className="topographic-background__canvas" />
      <div className="topographic-background__vignette" />
    </div>
  );
}