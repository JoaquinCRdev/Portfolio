const TAU = Math.PI * 2;
const POINTS = 64;

/**
 * Fronteras anidadas (de fuera hacia dentro) del iris líquido, relativas al radio del disco.
 * Con relleno "evenodd" resulta: anillo fino · hueco · anillo grueso · hueco · disco.
 * Inner y outer de un mismo anillo comparten ondulación, así nunca se cruzan.
 */
const WOBBLES = {
  disc: {
    a1: 0.03,
    k1: 3,
    p1: 0.0,
    s1: 2.4,
    a2: 0.015,
    k2: 5,
    p2: 1.1,
    s2: -3.0,
  },
  thick: {
    a1: 0.03,
    k1: 3,
    p1: 2.1,
    s1: -2.8,
    a2: 0.015,
    k2: 5,
    p2: 0.4,
    s2: 3.4,
  },
  thin: {
    a1: 0.03,
    k1: 3,
    p1: 4.0,
    s1: 3.2,
    a2: 0.015,
    k2: 5,
    p2: 2.6,
    s2: -3.8,
  },
};

const BOUNDARIES = [
  { m: 1.42, w: WOBBLES.thin }, // anillo fino, borde exterior
  { m: 1.385, w: WOBBLES.thin }, // anillo fino, borde interior
  { m: 1.2, w: WOBBLES.thick }, // anillo grueso, exterior
  { m: 1.13, w: WOBBLES.thick }, // anillo grueso, interior
  { m: 1.0, w: WOBBLES.disc }, // disco
];

const ease = (p) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);

/** Datos SVG del iris en el instante p (0..1), centrado en (cx, cy). */
export function buildWipePathData(p, cx, cy, reach) {
  if (p <= 0) return `M${cx} ${cy}Z`;

  const radius = reach * ease(Math.min(p, 1));
  let d = '';

  for (const { m, w } of BOUNDARIES) {
    const base = radius * m;
    for (let i = 0; i < POINTS; i++) {
      const a = (i / POINTS) * TAU;
      const wobble =
        w.a1 * Math.sin(w.k1 * a + w.p1 + w.s1 * p) +
        w.a2 * Math.sin(w.k2 * a + w.p2 + w.s2 * p);
      const r = base * (1 + wobble);
      d += `${i ? 'L' : 'M'}${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`;
    }
    d += 'Z';
  }
  return d;
}

/** Valor para `clip-path` a partir de los datos del iris. */
export const toClipPath = (d) => `path(evenodd, "${d}")`;
