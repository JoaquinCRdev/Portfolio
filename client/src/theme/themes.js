/*
 * Cada tema define 5 colores [r, g, b]:
 *  accent: UI (texto, íconos, bordes)   
 *  bright: variante clara
 *  edge:   extremos de las líneas       
 *  line:   centro de las líneas
 *  glow:   destello que recorre la cresta
 * Todos comparten luminosidad y saturación parecidas para que armonicen.
*/
export const THEMES = {
  gray:    { accent: [150, 146, 164], bright: [196, 192, 210], edge: [96, 94, 108],  line: [150, 147, 162], glow: [226, 224, 234] },
  violet:  { accent: [163, 106, 255], bright: [196, 161, 255], edge: [120, 70, 230], line: [170, 120, 255], glow: [235, 220, 255] },
  rose:    { accent: [255, 122, 147], bright: [255, 176, 191], edge: [200, 66, 98],  line: [255, 136, 160], glow: [255, 230, 236] },
  indigo:  { accent: [110, 139, 255], bright: [163, 182, 255], edge: [66, 92, 220],  line: [120, 150, 255], glow: [222, 229, 255] },
  cyan:    { accent: [63, 196, 230],  bright: [143, 224, 242], edge: [28, 138, 190], line: [72, 202, 236],  glow: [216, 246, 255] },
  magenta: { accent: [224, 106, 208], bright: [240, 166, 228], edge: [168, 58, 158], line: [232, 122, 216], glow: [255, 226, 250] },
  amber:   { accent: [240, 166, 64],  bright: [247, 202, 133], edge: [188, 118, 28], line: [246, 176, 82],  glow: [255, 241, 216] },
  emerald: { accent: [63, 217, 160],  bright: [143, 240, 203], edge: [28, 158, 112], line: [72, 222, 166],  glow: [216, 255, 241] },
};

export const ROUTE_THEMES = {
  '/': 'violet',
  '/projects': 'rose',
  '/about': 'indigo',
  '/skills': 'cyan',
  '/journey': 'magenta',
  '/services': 'amber',
  '/contact': 'emerald',
};

/** "/projects/eestflow" → "/projects": las subrutas heredan el color de su sección. */
const sectionKey = (pathname) => `/${pathname.split('/')[1] ?? ''}`;

export const themeForPath = (pathname) => ROUTE_THEMES[sectionKey(pathname)] ?? 'gray';

/** Color CSS del destino de una ruta (para el hover de las tarjetas). */
export const accentColorForPath = (pathname) =>
  `rgb(${THEMES[themeForPath(pathname)].accent.join(',')})`;