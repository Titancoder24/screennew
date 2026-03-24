/* ═══════════════════════════════════════════
   50 CREATIVE CURSORS
   Unique shape-diverse cursors with effects
   ═══════════════════════════════════════════ */

// Additional SVG paths for creative cursor shapes
export const CREATIVE_PATHS = {
  finger:       "M12 1a1 1 0 0 1 1 1v7h1a1 1 0 0 1 1 1v1h1a1 1 0 0 1 1 1v1h1a1 1 0 0 1 1 1v6a4 4 0 0 1-4 4h-4a4 4 0 0 1-3.46-2L3.5 15.5a1.5 1.5 0 0 1 2.12-2.12L8 15.76V2a1 1 0 0 1 1-1z",
  magicWand:    "M4 21l16-16M15 4l2-2 3 3-2 2M3 21l2.5-2.5M9.5 9.5L4 21M20 15l-1.5 1.5M21 11l-1 1M17 21l-1-1M22 7l-1.5.5",
  sparkle:      "M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8L12 2z",
  bullseye:     "M12 22c5.5 0 10-4.5 10-10S17.5 2 12 2 2 6.5 2 12s4.5 10 10 10zM12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  lightning:    "M13 1L4 14h7l-2 9 11-14h-7l2-8z",
  heart:        "M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z",
  star:         "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14l-5-4.87 6.91-1.01L12 2z",
  diamond:      "M12 2L2 12l10 10 10-10L12 2z",
  rocket:       "M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09zM12 15l-3-3A22 22 0 0 1 18 2c0 3.5-1.5 7-4 10m-3 3l-1 3 3-1m-3-6l-3 1 1-3",
  crown:        "M2 20h20L19 8l-4 4-3-6-3 6-4-4-3 12zM2 20v2h20v-2",
  flame:        "M12 22c4-3 8-7 8-12a8 8 0 0 0-16 0c0 5 4 9 8 12zM12 22c-1.5-1.5-3-3.5-3-6a3 3 0 0 1 6 0c0 2.5-1.5 4.5-3 6z",
  crosshair:    "M12 2v4M12 18v4M2 12h4M18 12h4M12 12m-3 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0",
  bolt:         "M5 3l6 8H6l7 10-2-8h5L9 3",
  atom:         "M12 12m-1 0a1 1 0 1 0 2 0 1 1 0 1 0-2 0M12 8a16 16 0 0 1 4 .5A16 16 0 0 1 20 12a16 16 0 0 1-4 3.5A16 16 0 0 1 12 16a16 16 0 0 1-4-.5A16 16 0 0 1 4 12a16 16 0 0 1 4-3.5A16 16 0 0 1 12 8z",
  compass:      "M12 22c5.5 0 10-4.5 10-10S17.5 2 12 2 2 6.5 2 12s4.5 10 10 10zM16.24 7.76l-2.12 6.36-6.36 2.12 2.12-6.36 6.36-2.12z",
  feather:      "M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5zM16 8L2 22M17.5 15H9",
  sun:          "M12 12m-4 0a4 4 0 1 0 8 0 4 4 0 1 0-8 0M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41",
  moon:         "M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z",
  shield:       "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z",
  anchor:       "M12 2a3 3 0 0 0-3 3c0 1.3.84 2.4 2 2.82V22M12 8.82A3 3 0 0 0 15 5a3 3 0 0 0-3-3M5 12H2a10 10 0 0 0 10 10 10 10 0 0 0 10-10h-3",
  target:       "M22 12h-4M6 12H2M12 6V2M12 22v-4M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
  infinity:     "M18.18 8a5.5 5.5 0 0 1 0 8c-2.19 2.19-7.37 1.81-6.18 0-1.19 1.81-6.37 2.19-8.56 0a5.5 5.5 0 0 1 0-8c2.19-2.19 7.37-1.81 6.18 0C10.81 6.19 15.99 5.81 18.18 8z",
  zap:          "M13 2L3 14h9l-1 8 10-12h-9l1-8z",
  droplet:      "M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z",
  leaf:         "M11 20A7 7 0 0 1 9.8 6.9C15.5 4.9 17 3.5 19 2c1 2 2 4.5 2 8 0 5.5-3.5 10-10 10zM2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12",
  globe:        "M12 22c5.5 0 10-4.5 10-10S17.5 2 12 2 2 6.5 2 12s4.5 10 10 10zM2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z",
  prism:        "M12 2L2 19h20L12 2zM12 2v17",
  hexagon:      "M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z",
  aperture:     "M12 22c5.5 0 10-4.5 10-10S17.5 2 12 2 2 6.5 2 12s4.5 10 10 10zM14.31 8l5.74 9.94M9.69 8h11.48M7.38 12l5.74-9.94M9.69 16L3.95 6.06M14.31 16H2.83M16.62 12l-5.74 9.94",
  fingerPoint:  "M10 2a1 1 0 0 0-1 1v10.6l-2.34-2.34a1.5 1.5 0 0 0-2.12 2.12l5.3 5.3A4 4 0 0 0 12.66 20H15a5 5 0 0 0 5-5V9a1 1 0 0 0-2 0v2a1 1 0 0 1-1 1 1 1 0 0 0-1-1V8a1 1 0 0 0-2 0v3a1 1 0 0 1-1 1 1 1 0 0 0-1-1V3a1 1 0 0 0-1-1z",
  click:        "M9 9l5 12 1.8-5.2L21 14zM7.2 2.2L8 5.1M1 7.4l3 .7M4.2 3.8l2.1 2.1",
  thinPointer:  "M5 3l2 18 4-7 7-2L5 3z",
};

// 50 Creative cursor definitions
const SHAPES = Object.keys(CREATIVE_PATHS);

const CREATIVE_COLORS = [
  "#ff6b6b", "#feca57", "#48dbfb", "#ff9ff3", "#54a0ff",
  "#5f27cd", "#01a3a4", "#f368e0", "#ff6348", "#7bed9f",
  "#e056fd", "#686de0", "#30336b", "#95afc0", "#f9ca24",
  "#6ab04c", "#eb4d4b", "#22a6b3", "#badc58", "#e77f67",
];

const CREATIVE_TYPES = ["glow", "neon", "glitter", "radiant", "standard"];

export const CREATIVE_CURSORS = Array.from({ length: 50 }, (_, i) => {
  const shapeKey = SHAPES[i % SHAPES.length];
  const color = CREATIVE_COLORS[i % CREATIVE_COLORS.length];
  const type = CREATIVE_TYPES[i % CREATIVE_TYPES.length];

  // Human-readable names
  const nameMap = {
    finger: "Finger", magicWand: "Magic Wand", sparkle: "Sparkle",
    bullseye: "Bullseye", lightning: "Lightning", heart: "Heart",
    star: "Star", diamond: "Diamond", rocket: "Rocket", crown: "Crown",
    flame: "Flame", crosshair: "Crosshair", bolt: "Bolt", atom: "Atom",
    compass: "Compass", feather: "Feather", sun: "Sun", moon: "Moon",
    shield: "Shield", anchor: "Anchor", target: "Target", infinity: "Infinity",
    zap: "Zap", droplet: "Droplet", leaf: "Leaf", globe: "Globe",
    prism: "Prism", hexagon: "Hexagon", aperture: "Aperture",
    fingerPoint: "Point", click: "Click", thinPointer: "Sleek Arrow",
  };

  const variant = Math.floor(i / SHAPES.length) + 1;
  const baseName = nameMap[shapeKey] || shapeKey;

  return {
    id: 1000 + i,
    shape: shapeKey,
    color,
    type,
    name: variant > 1 ? `${baseName} ${type} V${variant}` : `${baseName} · ${type}`,
    glow: color,
  };
});
