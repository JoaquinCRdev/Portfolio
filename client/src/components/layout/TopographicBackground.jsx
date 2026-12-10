import { useEffect, useRef } from 'react';
import {
  getThemeColors,
  getWipeState,
  subscribeTheme,
  subscribeWipeFrame,
} from '../../theme/themeEngine.js';

const BG = '8, 6, 14';
const FPS = 120;
const FRAME_MS = 1000 / FPS - 1.5;   // margen para el jitter de rAF
const LAYER_MS = 33;                 // durante el wipe, cada capa se refresca a ~30 fps

export default function TopographicBackground() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let w = 0, h = 0, dpr = 1, unit = 0, step = 0, cols = 0, band = 0;
    let raf = 0, last = performance.now(), resizeRaf = 0, tAcc = 0;

    let xs, s1, c1, s2, c2, s3, c3, ys;
    let lineData = [];

    // Capas fuera de pantalla para el wipe (se crean solo la primera vez que se necesitan)
    let layers = null; // { a, b } -> { canvas, ctx, colors, at }

    // Gradientes en caché por contexto y tema (dependen del ancho)
    let gradCaches = new WeakMap();
    const getGrads = (c, colors) => {
      let map = gradCaches.get(c);
      if (!map) { map = new Map(); gradCaches.set(c, map); }
      let g = map.get(colors);
      if (!g) {
        const edge = colors.edge.join(', ');
        const line = colors.line.join(', ');
        const base = c.createLinearGradient(0, 0, w, 0);
        base.addColorStop(0, `rgba(${edge}, 0)`);
        base.addColorStop(0.5, `rgba(${line}, 1)`);
        base.addColorStop(1, `rgba(${edge}, 0)`);
        g = { base, glowRgb: colors.glow.join(', ') };
        map.set(colors, g);
      }
      return g;
    };

    const makeLayer = () => {
      const el = document.createElement('canvas');
      el.width = canvas.width;
      el.height = canvas.height;
      const c = el.getContext('2d');
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { canvas: el, ctx: c, colors: null, at: 0 };
    };

    const setup = () => {
      const maxDpr = window.innerWidth > 1400 ? 1.5 : 2;
      dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      if (!w || !h) return;

      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      gradCaches = new WeakMap();
      layers = null;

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

    /** Dibuja todas las líneas en el contexto `c` con un juego de colores. */
    const scene = (c, t, grads) => {
      const { base: baseGrad, glowRgb } = grads;
      const hillX = w * (0.5 + 0.28 * Math.sin(t * 0.07));
      const invHillW = 1 / (unit * 0.28);
      const t1 = t * 0.32, t2 = -t * 0.45, t3 = t * 0.6;
      const fillStyle = `rgba(${BG}, 0.5)`;
      const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

      for (let n = 0; n < lineData.length; n++) {
        const L = lineData[n];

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

        c.beginPath();
        c.moveTo(xs[0], ys[0]);
        for (let k = 1; k < cols; k++) c.lineTo(xs[k], ys[k]);
        for (let k = cols - 1; k >= 0; k--) c.lineTo(xs[k], ys[k] + band);
        c.closePath();
        c.fillStyle = fillStyle;
        c.fill();

        c.beginPath();
        c.moveTo(xs[0], ys[0]);
        for (let k = 1; k < cols; k++) c.lineTo(xs[k], ys[k]);

        if (L.isIndex) {
          c.strokeStyle = baseGrad;
          c.lineWidth = 0.8 + L.depth * 0.9;
          c.globalAlpha = 0.45 + L.depth * 0.5;
          c.stroke();

          const s = ((t * 0.045 + L.i * 0.137) % 1.4) - 0.2;
          const glow = c.createLinearGradient(0, 0, w, 0);
          glow.addColorStop(0, `rgba(${glowRgb}, 0)`);
          glow.addColorStop(clamp(s - 0.14), `rgba(${glowRgb}, 0)`);
          glow.addColorStop(clamp(s), `rgba(${glowRgb}, 0.95)`);
          glow.addColorStop(clamp(s + 0.14), `rgba(${glowRgb}, 0)`);
          glow.addColorStop(1, `rgba(${glowRgb}, 0)`);
          c.strokeStyle = glow;
          c.lineWidth = 1.2 + L.depth * 1.2;
          c.globalAlpha = 0.9;
          c.stroke();
        } else {
          c.strokeStyle = baseGrad;
          c.lineWidth = 0.6 + L.depth * 0.7;
          c.globalAlpha = 0.14 + L.depth * 0.3;
          c.stroke();
        }
      }
      c.globalAlpha = 1;
    };

    const refreshLayer = (layer, colors, t, now) => {
      layer.colors = colors;
      layer.at = now;
      layer.ctx.clearRect(0, 0, w, h);
      scene(layer.ctx, t, getGrads(layer.ctx, colors));
    };

    const draw = (t) => {
      if (!w) return;

      const wipe = getWipeState();

      // Sin wipe: dibujo normal, directo al canvas
      if (!wipe) {
        if (layers) { layers.a.colors = null; layers.b.colors = null; }
        ctx.clearRect(0, 0, w, h);
        scene(ctx, t, getGrads(ctx, getThemeColors()));
        return;
      }

      // Con wipe: dos capas que se refrescan alternadas (a lo sumo una por frame)
      if (!layers) layers = { a: makeLayer(), b: makeLayer() };
      const { a, b } = layers;
      const now = performance.now();

      if (a.colors !== wipe.from || b.colors !== wipe.to) {
        // Primer frame del wipe: ambas capas
        refreshLayer(a, wipe.from, t, now);
        refreshLayer(b, wipe.to, t, now);
      } else {
        const ageA = now - a.at;
        const ageB = now - b.at;
        if (Math.max(ageA, ageB) >= LAYER_MS) {
          if (ageA >= ageB) refreshLayer(a, wipe.from, t, now);
          else refreshLayer(b, wipe.to, t, now);
        }
      }

      // Composición barata: capa vieja entera + capa nueva dentro del iris
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(a.canvas, 0, 0, w, h);
      ctx.save();
      ctx.clip(new Path2D(wipe.pathData), 'evenodd');
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(b.canvas, 0, 0, w, h);
      ctx.restore();
    };

    /** Avanza el tiempo y dibuja. `force` salta el tope de fps (lo usa el wipe). */
    const frame = (now, force) => {
      const dt = now - last;
      if (dt <= 0) return;
      if (!force && dt < FRAME_MS) return;
      last = now;
      tAcc += Math.min(dt, 100) / 1000;
      draw(tAcc);
    };

    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      if (getWipeState()) return; // durante el wipe, el motor dirige los frames
      frame(now, false);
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

    const unsubscribeTheme = subscribeTheme(() => draw(tAcc));
    const unsubscribeWipe = subscribeWipeFrame((now) => frame(now, true));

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
      unsubscribeTheme();
      unsubscribeWipe();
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