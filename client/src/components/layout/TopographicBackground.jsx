import { useEffect, useRef } from 'react';
import { getThemeColors, getWipe, subscribeTheme } from '../../theme/themeEngine.js';

const BG = '8, 6, 14';
const FPS = 120;
const FRAME_MS = 1000 / FPS - 1.5; // margen para el jitter de rAF

const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const tri = (u) => 1 - Math.abs(2 * u - 1);           // perfil de opacidad horizontal
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const rgbStr = (c) => `${c[0] | 0}, ${c[1] | 0}, ${c[2] | 0}`;

export default function TopographicBackground() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let w = 0, h = 0, unit = 0, step = 0, cols = 0, band = 0;
    let raf = 0, last = performance.now(), resizeRaf = 0, tAcc = 0;

    let xs, s1, c1, s2, c2, s3, c3, ys;
    let lineData = [];

    // Gradientes normales (sin wipe), en caché por tema
    let gradCache = new Map();
    const getGrads = (colors) => {
      let g = gradCache.get(colors);
      if (!g) {
        const edge = colors.edge.join(', ');
        const line = colors.line.join(', ');
        const base = ctx.createLinearGradient(0, 0, w, 0);
        base.addColorStop(0, `rgba(${edge}, 0)`);
        base.addColorStop(0.5, `rgba(${line}, 1)`);
        base.addColorStop(1, `rgba(${edge}, 0)`);
        g = { base, glowRgb: colors.glow.join(', ') };
        gradCache.set(colors, g);
      }
      return g;
    };

    /**
     * Gradiente de una línea durante el wipe: color nuevo a menos de `hw` píxeles
     * del centro y color viejo fuera, con un borde suave de `soft` px.
     * Es lineal por tramos, así que basta con poner stops en los quiebres.
     */
    const wipeGradient = (from, to, hw, soft) => {
      const half = hw / w;
      const softN = soft / w;
      const us = [0, 0.5, 1];
      for (const d of [half, half - softN]) {
        if (d > 0 && d < 0.5) us.push(0.5 - d, 0.5 + d);
      }
      us.sort((a, b) => a - b);

      const g = ctx.createLinearGradient(0, 0, w, 0);
      for (const u of us) {
        const t = tri(u);
        const m = clamp((half - Math.abs(u - 0.5)) / softN);
        const c = mix3(mix3(from.edge, from.line, t), mix3(to.edge, to.line, t), m);
        g.addColorStop(u, `rgba(${rgbStr(c)}, ${t.toFixed(3)})`);
      }
      return g;
    };

    const setup = () => {
      const maxDpr = window.innerWidth > 1400 ? 1.5 : 2;
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      if (!w || !h) return;

      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      gradCache = new Map();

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
        s1[k] = Math.sin(u * 2.1); c1[k] = Math.cos(u * 2.1);
        s2[k] = Math.sin(u * 4.4); c2[k] = Math.cos(u * 4.4);
        s3[k] = Math.sin(u * 8.3); c3[k] = Math.cos(u * 8.3);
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
    };

    /** Dibuja todas las líneas, una sola vez, con o sin wipe. */
    const scene = (t, wipe) => {
      const plain = wipe ? null : getGrads(getThemeColors());
      const fromG = wipe ? getGrads(wipe.from) : null;
      const toG = wipe ? getGrads(wipe.to) : null;

      const soft = Math.max(60, unit * 0.07);
      const cy = h / 2;
      const radius = wipe ? wipe.p * Math.hypot(w / 2 + soft, h / 2) * 1.08 : 0;

      const hillX = w * (0.5 + 0.28 * Math.sin(t * 0.07));
      const invHillW = 1 / (unit * 0.28);
      const t1 = t * 0.32, t2 = -t * 0.45, t3 = t * 0.6;
      const fillStyle = `rgba(${BG}, 0.5)`;

      for (let n = 0; n < lineData.length; n++) {
        const L = lineData[n];

        // Semiancho del iris en esta línea: 0 = fuera, Infinity = toda dentro
        let hw = 0;
        let base;
        if (!wipe) {
          base = plain.base;
        } else {
          const dy = L.y0 - cy;
          const r2 = radius * radius - dy * dy;
          if (r2 <= 0) {
            base = fromG.base;
          } else {
            hw = Math.sqrt(r2);
            if (hw >= w / 2 + soft) { hw = Infinity; base = toG.base; }
            else base = wipeGradient(wipe.from, wipe.to, hw, soft);
          }
        }

        const a1 = t1 + L.B1, a2 = t2 + L.B2, a3 = t3 + L.B3;
        const sa1 = Math.sin(a1), ca1 = Math.cos(a1);
        const sa2 = Math.sin(a2), ca2 = Math.cos(a2);
        const sa3 = Math.sin(a3), ca3 = Math.cos(a3);
        const hx = hillX + L.shift;

        for (let k = 0; k < cols; k++) {
          const wave =
            (s1[k] * ca1 + c1[k] * sa1) +
            0.5 * (s2[k] * ca2 + c2[k] * sa2) +
            0.22 * (s3[k] * ca3 + c3[k] * sa3);
          const d = (xs[k] - hx) * invHillW;
          ys[k] = L.y0 + L.amp * wave - Math.exp(-d * d) * L.hillAmp;
        }

        ctx.beginPath();
        ctx.moveTo(xs[0], ys[0]);
        for (let k = 1; k < cols; k++) ctx.lineTo(xs[k], ys[k]);
        for (let k = cols - 1; k >= 0; k--) ctx.lineTo(xs[k], ys[k] + band);
        ctx.closePath();
        ctx.fillStyle = fillStyle;
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(xs[0], ys[0]);
        for (let k = 1; k < cols; k++) ctx.lineTo(xs[k], ys[k]);

        if (L.isIndex) {
          ctx.strokeStyle = base;
          ctx.lineWidth = 0.8 + L.depth * 0.9;
          ctx.globalAlpha = 0.45 + L.depth * 0.5;
          ctx.stroke();

          // Color del destello según dónde esté respecto al iris
          const s = ((t * 0.045 + L.i * 0.137) % 1.4) - 0.2;
          let glowRgb;
          if (!wipe) glowRgb = plain.glowRgb;
          else if (hw === 0) glowRgb = fromG.glowRgb;
          else if (hw === Infinity) glowRgb = toG.glowRgb;
          else {
            const m = clamp((hw - Math.abs(clamp(s) - 0.5) * w) / soft);
            glowRgb = rgbStr(mix3(wipe.from.glow, wipe.to.glow, m));
          }

          const glow = ctx.createLinearGradient(0, 0, w, 0);
          glow.addColorStop(0, `rgba(${glowRgb}, 0)`);
          glow.addColorStop(clamp(s - 0.14), `rgba(${glowRgb}, 0)`);
          glow.addColorStop(clamp(s), `rgba(${glowRgb}, 0.95)`);
          glow.addColorStop(clamp(s + 0.14), `rgba(${glowRgb}, 0)`);
          glow.addColorStop(1, `rgba(${glowRgb}, 0)`);
          ctx.strokeStyle = glow;
          ctx.lineWidth = 1.2 + L.depth * 1.2;
          ctx.globalAlpha = 0.9;
          ctx.stroke();
        } else {
          ctx.strokeStyle = base;
          ctx.lineWidth = 0.6 + L.depth * 0.7;
          ctx.globalAlpha = 0.14 + L.depth * 0.3;
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    };

    const draw = (t) => {
      if (!w) return;
      ctx.clearRect(0, 0, w, h);
      scene(t, getWipe());
    };

    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      const dt = now - last;
      if (dt < FRAME_MS) return;
      last = now;
      tAcc += Math.min(dt, 100) / 1000;
      draw(tAcc);
    };

    const onResize = () => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        setup();
        draw(tAcc);
      });
    };

    const onVisibility = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden && !reduceMotion) {
        last = performance.now();
        raf = requestAnimationFrame(loop);
      }
    };

    const unsubscribe = subscribeTheme(() => draw(tAcc));

    const ro = new ResizeObserver(onResize);
    ro.observe(canvas);
    setup();
    draw(0);

    if (!reduceMotion) raf = requestAnimationFrame(loop);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(resizeRaf);
      document.removeEventListener('visibilitychange', onVisibility);
      unsubscribe();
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