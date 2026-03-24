import { useState, useRef, useCallback, useEffect } from "react";
import * as Tone from "tone";
import { CREATIVE_CURSORS, CREATIVE_PATHS } from "./creativeCursors.js";
import { CAPTION_FONTS, getFontImportUrl } from "./captionFonts.js";
import { ttsPlayer, VOICES } from "./tts.js";
import { SpeechToText } from "./utils/stt.js";
import html2canvas from "html2canvas";
import RecordRTC from "recordrtc";
import { FFmpeg } from "@ffmpeg/ffmpeg";
import { fetchFile } from "@ffmpeg/util";

/* ═══════════════════════════════════════════
   DESIGN TOKENS
   Inspired by Linear/Raycast dark aesthetic
   ═══════════════════════════════════════════ */
const C = {
  dark: {
    bg: "#09090b",
    base: "#0f1114",
    raised: "#151820",
    surface: "#1c1f28",
    overlay: "#242832",
    elevated: "#2e323d",
    rule: "rgba(255,255,255,0.07)",
    ruleLit: "rgba(255,255,255,0.13)",
    text: "#f1f3f8",
    textDim: "#8b93a1",
    textMuted: "#5e6575",
    blue: "#2563eb",
    blueSoft: "rgba(37,99,235,0.10)",
    red: "#ef4444",
    redGlow: "rgba(239,68,68,0.15)",
  },
  light: {
    bg: "#f8f9fa",
    base: "#ffffff",
    raised: "#f1f3f5",
    surface: "#e9ecef",
    overlay: "#dee2e6",
    elevated: "#ced4da",
    rule: "rgba(0,0,0,0.05)",
    ruleLit: "rgba(0,0,0,0.1)",
    text: "#1a1c21",
    textDim: "#4b5563",
    textMuted: "#9ca3af",
    blue: "#2563eb",
    blueSoft: "rgba(37,99,235,0.05)",
    red: "#d0021b",
    redGlow: "rgba(208,2,27,0.1)",
  }
};
const BLUE = "#2563eb";
const BLUE_SOFT = "rgba(37,99,235,0.08)";

/* gradients for backgrounds */
const BG = [
  "linear-gradient(140deg,#1a1a2e,#16213e,#0f3460)",
  "linear-gradient(140deg,#0d1b2a,#1b263b,#415a77)",
  "linear-gradient(140deg,#4facfe 0%,#00f2fe 100%)",
  "linear-gradient(140deg,#667eea,#764ba2)",
  "linear-gradient(140deg,#f093fb,#f5576c)",
  "linear-gradient(140deg,#a18cd1,#fbc2eb)",
  "linear-gradient(140deg,#11998e,#38ef7d)",
  "linear-gradient(140deg,#f83600,#f9d423)",
  "linear-gradient(140deg,#0c3483,#a2b6df)",
  "linear-gradient(140deg,#fa709a,#fee140)",
  "linear-gradient(140deg,#d4fc79,#96e6a1)",
  "linear-gradient(140deg,#1e3c72,#2a5298)",
];
const SOL = ["#0a0c10", "#111827", "#1e1b4b", "#172554", "#14532d", "#431407", "#3b0764", "#1c1917"];

/* music presets with Tone.js */
const TRACKS = [
  { id: "ambient", name: "Weightless", genre: "Ambient", dur: "∞", color: "#6366f1", bpm: 70 },
  { id: "corp", name: "Forward Motion", genre: "Corporate", dur: "∞", color: "#0891b2", bpm: 110 },
  { id: "upbeat", name: "Solar Flare", genre: "Pop", dur: "∞", color: "#f59e0b", bpm: 128 },
  { id: "cine", name: "Horizons", genre: "Cinematic", dur: "∞", color: "#7c3aed", bpm: 78 },
  { id: "lofi", name: "Rainy Window", genre: "Lo-fi", dur: "∞", color: "#22c55e", bpm: 82 },
  { id: "piano", name: "Paper Cranes", genre: "Piano", dur: "∞", color: "#ec4899", bpm: 68 },
  { id: "tech", name: "Neon Grid", genre: "Electronic", dur: "∞", color: "#06b6d4", bpm: 124 },
  { id: "minimal", name: "Still Water", genre: "Minimal", dur: "∞", color: "#a78bfa", bpm: 60 },
];

const PALETTE = [
  "#5b9cf6", "#f25f5c", "#5bdf89", "#f5b731", "#a855f7", "#ec4899", "#06b6d4", "#f97316", "#8b5cf6", "#10b981",
  "#3b82f6", "#ef4444", "#f59e0b", "#14b8a6", "#6366f1", "#d946ef", "#84cc16", "#f43f5e", "#0ea5e9", "#64748b"
];

/* 150 Modern Cursor Variations: All using Standard Pointer Shape */
const CURSORS = Array.from({ length: 150 }, (_, i) => {
  let type = "standard";
  if (i < 50) type = "standard";
  else if (i < 80) type = "glow";
  else if (i < 110) type = "neon";
  else if (i < 130) type = "glitter";
  else type = "radiant";

  const shape = "pointer";
  const color = PALETTE[Math.floor(i / 5) % PALETTE.length];
  return {
    id: i,
    shape,
    color,
    type,
    name: `${type.charAt(0).toUpperCase() + type.slice(1)} Pointer ${i + 1}`,
    glow: color
  };
});

/* Merge original + creative cursors */
const ALL_CURSORS = [...CURSORS, ...CREATIVE_CURSORS];

/* 100 Premium Designer Effects */
const EFFECT_TYPES = [
  "Aura", "Nova", "Stardust", "Cyber", "Glaze", "Quasar", "Ether", "Magma", "Zenith", "Flux"
];
const EFFECTS = Array.from({ length: 100 }, (_, i) => {
  const type = EFFECT_TYPES[i % EFFECT_TYPES.length];
  const variant = Math.floor(i / 10) + 1;
  return {
    id: i,
    type,
    variant,
    name: `${type} · V${variant}`,
    intensity: 0.3 + (i % 5) * 0.2,
    scale: 1.5 + (i % 3) * 0.5,
    hue: (i * 36) % 360
  };
});

const BORDER_THEMES = Array.from({ length: 200 }, (_, i) => {
  const h = (i * 1.8) % 360;
  return {
    id: i,
    name: `Theme ${i + 1}`,
    color: `hsl(${h}, 70%, 75%)`,
    glow: `hsl(${h}, 80%, 50%)`
  };
});

const DEF = {
  padding: 0, corner: 0, shadowBlur: 40, shadowOp: 60, shadowY: 20,
  zoomSpd: .8, fps: 60, dur: 1.5,
  bg: BG[2], bgType: "gradient",
  cursorSz: 100, cursorShadow: true, clickAnim: true, stepGuide: false,
  cursorIdx: 0, effectIdx: 0, showLabel: true, labelText: "",
  showCap: true, capSize: 15, watermark: "",
  track: "none", vol: 60, audioOn: true,
  guideColor: PALETTE[0],
  capFont: "DM Sans",
  ttsEnabled: true,
  voiceId: VOICES[0].id,
  bulk: false,
  showBeams: true,
  beamIntensity: 100,
  cursorGlowOp: 60,
  borderThemeIdx: 0,
  zoomThemeIdx: 0,
};

/* ═══════ PERSISTENCE ═══════ */
const DB = {
  dbName: "ExplainerStudio", store: "frames",
  init() {
    return new Promise((res, rej) => {
      const rq = indexedDB.open(this.dbName, 1);
      rq.onupgradeneeded = () => { if (!rq.result.objectStoreNames.contains(this.store)) rq.result.createObjectStore(this.store); };
      rq.onsuccess = () => res(rq.result); 
      rq.onerror = () => rej(rq.error);
    });
  },
  async get() {
    try {
      const db = await this.init();
      return new Promise(res => {
        const tx = db.transaction(this.store, "readonly");
        const rq = tx.objectStore(this.store).get("current");
        rq.onsuccess = () => res(rq.result || []);
      });
    } catch (e) { return []; }
  },
  async set(val) {
    try {
      const db = await this.init();
      const tx = db.transaction(this.store, "readwrite");
      tx.objectStore(this.store).put(val, "current");
    } catch (e) { console.error("DB Set failed", e); }
  }
};
const loadS = () => { try { const v = localStorage.getItem("studio_s"); return v ? JSON.parse(v) : DEF; } catch(e) { return DEF; } };
const saveS = (v) => localStorage.setItem("studio_s", JSON.stringify(v));
const loadMode = () => localStorage.getItem("studio_mode") || "dark";
const saveMode = (v) => localStorage.setItem("studio_mode", v);

const FOCAL_THEMES = [
  { id: "vertigo", name: "Vertigo", type: "Cinematic", hint: "Dolly zoom warp" },
  { id: "bloom", name: "Anamorphic", type: "Cinematic", hint: "Lens bloom & stretch" },
  { id: "bokeh", name: "Bokeh", type: "Cinematic", hint: "Shallow depth focal" },
  { id: "noir", name: "Noir", type: "Cinematic", hint: "BW Spotlight flash" },
  { id: "streak", name: "Streak", type: "Cinematic", hint: "F1 speed lines" },
  { id: "ramp", name: "Ramp", type: "Cinematic", hint: "Skid landing" },
  { id: "titanium", name: "Titanium", type: "Cinematic", hint: "Metallic slide" },
  { id: "scan", name: "Cyber Scan", type: "Digital", hint: "Lidar grid sweep" },
  { id: "glitch", name: "VHS Glitch", type: "Digital", hint: "Tracking phase" },
  { id: "data", name: "Data Stream", type: "Digital", hint: "Binary collapse" },
  { id: "crt", name: "CRT", type: "Digital", hint: "Tube-TV pinch" },
  { id: "vector", name: "Vector", type: "Digital", hint: "Wireframe mode" },
  { id: "hologram", name: "Hologram", type: "Digital", hint: "3D projection" },
  { id: "neural", name: "Neural", type: "Digital", hint: "Synaptic arcs" },
  { id: "mercury", name: "Mercury", type: "Organic", hint: "Liquid chrome" },
  { id: "fracture", name: "Fracture", type: "Organic", hint: "Glass rebuild" },
  { id: "tear", name: "Tear", type: "Organic", hint: "Paper rip reveal" },
  { id: "ink", name: "Ink Bleed", type: "Organic", hint: "Painted focus" },
  { id: "elastic", name: "Elastic", type: "Organic", hint: "Rubber-band snap" },
  { id: "frost", name: "Frost", type: "Organic", hint: "Ice clear circle" },
  { id: "fold", name: "Fabric", type: "Organic", hint: "Silk folding" },
  { id: "stargate", name: "Stargate", type: "Abstract", hint: "Vortex portal" },
  { id: "kaleido", name: "Kaleido", type: "Abstract", hint: "Geometric spin" },
  { id: "aura", name: "Aura", type: "Abstract", hint: "Pulsating neon" },
  { id: "prism", name: "Prism", type: "Abstract", hint: "Rainbow split" },
  { id: "shadow", name: "Shadow", type: "Abstract", hint: "Stretching puppets" },
  { id: "vapor", name: "Vaporwave", type: "Abstract", hint: "Pink/Cyan mirage" },
  { id: "dissolve", name: "Dissolve", type: "Abstract", hint: "Triangle flight" },
  { id: "xray", name: "X-Ray", type: "Abstract", hint: "Structure pulse" },
  { id: "minimal", name: "Elite", type: "Abstract", hint: "Logarithmic curve" },
];

/* ═══════ MUSIC ENGINE ═══════ */
class Synth {
  constructor() { this.nodes = []; this.loops = []; this.on = false; }
  async play(id, vol) {
    await Tone.start(); this.stop();
    if (id === "none") return;
    const v = Tone.gainToDb(vol / 100);
    const t = Tone.getTransport();
    if (id === "ambient") {
      const r = new Tone.Reverb({ decay: 7, wet: .75 }).toDestination();
      const s = new Tone.PolySynth(Tone.Synth, { oscillator: { type: "sine" }, envelope: { attack: 2.5, decay: 3, sustain: .6, release: 4 }, volume: v - 8 }).connect(r);
      this.nodes.push(s, r);
      const ch = [["C3", "E3", "G3", "B3"], ["A2", "C3", "E3", "G3"], ["F2", "A2", "C3", "E3"], ["G2", "B2", "D3", "F#3"]];
      let i = 0; const l = new Tone.Loop(time => { s.triggerAttackRelease(ch[i % 4], "2m", time); i++; }, "2m"); l.start(0); this.loops.push(l); t.bpm.value = 70;
    } else if (id === "corp") {
      const s = new Tone.PolySynth(Tone.Synth, { oscillator: { type: "triangle" }, envelope: { attack: .03, decay: .25, sustain: .35, release: .6 }, volume: v - 4 }).toDestination();
      this.nodes.push(s);
      const n = ["C4", "E4", "G4", "C5", "G4", "E4", "A3", "C4", "E4", "A4", "E4", "C4"];
      let i = 0; const l = new Tone.Loop(time => { s.triggerAttackRelease(n[i % 12], "8n", time); i++; }, "4n"); l.start(0); this.loops.push(l); t.bpm.value = 110;
    } else if (id === "upbeat") {
      const s = new Tone.Synth({ oscillator: { type: "square" }, envelope: { attack: .01, decay: .1, sustain: .3, release: .15 }, volume: v - 12 }).toDestination();
      const b = new Tone.Synth({ oscillator: { type: "triangle" }, envelope: { attack: .01, decay: .2, sustain: .5, release: .3 }, volume: v - 4 }).toDestination();
      this.nodes.push(s, b);
      const m = ["E4", "G4", "A4", "B4", "A4", "G4", "E4", "D4"], bn = ["C2", "C2", "A1", "A1", "F1", "F1", "G1", "G1"];
      let i = 0; const l = new Tone.Loop(time => { s.triggerAttackRelease(m[i % 8], "8n", time); b.triggerAttackRelease(bn[i % 8], "4n", time); i++; }, "4n"); l.start(0); this.loops.push(l); t.bpm.value = 128;
    } else if (id === "cine") {
      const r = new Tone.Reverb({ decay: 9, wet: .8 }).toDestination();
      const s = new Tone.PolySynth(Tone.Synth, { oscillator: { type: "sawtooth" }, envelope: { attack: 3.5, decay: 4, sustain: .7, release: 5 }, volume: v - 12 }).connect(r);
      this.nodes.push(s, r);
      const ch = [["D2", "A2", "D3", "F#3"], ["G2", "B2", "D3", "G3"], ["A2", "C#3", "E3"], ["D2", "F#2", "A2", "D3"]];
      let i = 0; const l = new Tone.Loop(time => { s.triggerAttackRelease(ch[i % 4], "4m", time); i++; }, "4m"); l.start(0); this.loops.push(l); t.bpm.value = 78;
    } else if (id === "lofi") {
      const f = new Tone.Filter(900, "lowpass").toDestination();
      const r = new Tone.Reverb({ decay: 3, wet: .4 }).connect(f);
      const s = new Tone.PolySynth(Tone.Synth, { oscillator: { type: "triangle" }, envelope: { attack: .08, decay: .5, sustain: .25, release: 1.2 }, volume: v - 4 }).connect(r);
      this.nodes.push(s, r, f);
      const ch = [["Eb3", "G3", "Bb3"], ["C3", "Eb3", "G3"], ["Ab2", "C3", "Eb3"], ["Bb2", "D3", "F3"]];
      let i = 0; const l = new Tone.Loop(time => { s.triggerAttackRelease(ch[i % 4], "2n", time); i++; }, "1m"); l.start(0); this.loops.push(l); t.bpm.value = 82;
    } else if (id === "piano") {
      const r = new Tone.Reverb({ decay: 5, wet: .55 }).toDestination();
      const s = new Tone.Synth({ oscillator: { type: "triangle" }, envelope: { attack: .015, decay: 1.8, sustain: .15, release: 2.5 }, volume: v - 2 }).connect(r);
      this.nodes.push(s, r);
      const n = ["C4", "E4", "G4", "A4", "G4", "E4", "D4", "F4", "A4", "C5", "A4", "F4"];
      let i = 0; const l = new Tone.Loop(time => { s.triggerAttackRelease(n[i % 12], "4n", time); i++; }, "4n."); l.start(0); this.loops.push(l); t.bpm.value = 68;
    } else if (id === "tech") {
      const s = new Tone.Synth({ oscillator: { type: "pulse", width: .3 }, envelope: { attack: .005, decay: .08, sustain: .15, release: .08 }, volume: v - 10 }).toDestination();
      const b = new Tone.Synth({ oscillator: { type: "sawtooth" }, envelope: { attack: .01, decay: .12, sustain: .35, release: .15 }, volume: v - 5 }).toDestination();
      this.nodes.push(s, b);
      const sq = ["C3", "C3", "Eb3", "C3", "G2", "G2", "Bb2", "C3"];
      let i = 0; const l = new Tone.Loop(time => { s.triggerAttackRelease(sq[i % 8], "16n", time); if (i % 2 === 0) b.triggerAttackRelease("C1", "8n", time); i++; }, "8n"); l.start(0); this.loops.push(l); t.bpm.value = 124;
    } else if (id === "minimal") {
      const r = new Tone.Reverb({ decay: 10, wet: .85 }).toDestination();
      const d = new Tone.FeedbackDelay({ delayTime: "8n", feedback: .3, wet: .4 }).connect(r);
      const s = new Tone.Synth({ oscillator: { type: "sine" }, envelope: { attack: 1, decay: 2, sustain: .3, release: 3 }, volume: v - 6 }).connect(d);
      this.nodes.push(s, d, r);
      const n = ["E4", "B3", "G3", "D4", "A3", "E3", "C4", "G3"];
      let i = 0; const l = new Tone.Loop(time => { s.triggerAttackRelease(n[i % 8], "2n", time); i++; }, "1m"); l.start(0); this.loops.push(l); t.bpm.value = 60;
    }
    t.start(); this.on = true;
  }
  stop() { this.loops.forEach(l => { l.stop(); l.dispose() }); this.nodes.forEach(n => n.dispose()); this.loops = []; this.nodes = []; Tone.getTransport().stop(); this.on = false; }
  setVol(v) { const db = Tone.gainToDb(v / 100); this.nodes.forEach(n => { if (n.volume) n.volume.value = db; }); }
}

/* ═══════ SVG ICONS ═══════ */
/* ═══════ SVG ICONS ═══════ */
const Ic = ({ sz = 18, c, f = "none", sw = 2, v = "0 0 24 24", children }) => (
  <svg width={sz} height={sz} viewBox={v} fill={f} stroke={c} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" style={{ overflow: "visible" }}>{children}</svg>
);

const icons = {
  img: p => (
    <Ic {...p} sw={1.5}>
      <rect x="3" y="3" width="18" height="18" rx="4" strokeOpacity={0.3} />
      <path d="M3 14l4-4a2 2 0 0 1 2.8 0l3.2 3.2a1 1 0 0 0 1.4 0l2.6-2.6a2 2 0 0 1 2.8 0L21 12" stroke={p.c} />
      <circle cx="8" cy="8" r="2" fill={p.c} stroke="none" />
      <path d="M3 12v6a3 3 0 0 0 3 3h12a3 3 0 0 0 3-3v-5" strokeOpacity={0.2} />
    </Ic>
  ),
  snd: p => (
    <Ic {...p} sw={1.5}>
      <path d="M12 4v16M8 8v8M16 7v10M4 11v2M20 10v4" strokeOpacity={0.3} />
      <path d="M9 18V5l12-2v13" stroke={p.c} strokeWidth={2} />
      <circle cx="6" cy="18" r="3" fill={`${p.c}33`} />
      <circle cx="18" cy="16" r="3" fill={`${p.c}33`} />
    </Ic>
  ),
  txt: p => (
    <Ic {...p} sw={1.5}>
      <path d="M4 7V4h16v3M9 20h6M12 4v16" stroke={p.c} strokeWidth={2} />
      <path d="M7 12h10M7 16h6" strokeOpacity={0.3} />
    </Ic>
  ),
  ptr: p => (
    <Ic {...p} sw={1.5}>
      <path d="m3 3 7.07 16.97 2.51-7.39 7.39-2.51L3 3z" fill={`${p.c}22`} stroke={p.c} strokeWidth={2} />
      <circle cx="3" cy="3" r="1.5" fill={p.c} stroke="none" />
      <path d="M12 12l5 5" strokeOpacity={0.4} />
    </Ic>
  ),
  fx: p => (
    <Ic {...p} sw={1.5}>
      <path d="M15 4l5 5M3 21l16-16" stroke={p.c} strokeWidth={2} />
      <path d="M12 12l2-2M9 15l2-2" strokeOpacity={0.5} />
      <path d="m19 3-.5.5m-.5-.5.5.5m0 0 .5.5m-.5-.5-.5.5M14 8l-.5.5m-.5-.5.5.5m0 0 .5.5m-.5-.5-.5.5" stroke={p.c} />
      <circle cx="18" cy="6" r="4" strokeOpacity={0.2} />
    </Ic>
  ),
  ply: p => (
    <Ic {...p} f={p.c} sw={0}>
      <path d="M7 4.5l12 7.5-12 7.5v-15z" fill={p.c} />
      <path d="M7 4.5l12 7.5-12 7.5v-15z" fill="none" stroke="#fff" strokeWidth={1} strokeOpacity={0.2} />
    </Ic>
  ),
  pau: p => (
    <Ic {...p} f={p.c} sw={0}>
      <rect x="6" y="5" width="4" height="14" rx="1.5" />
      <rect x="14" y="5" width="4" height="14" rx="1.5" />
    </Ic>
  ),
  add: p => (
    <Ic {...p} sw={2}>
      <circle cx="12" cy="12" r="9" strokeOpacity={0.2} />
      <path d="M12 8v8M8 12h8" stroke={p.c} />
    </Ic>
  ),
  sun: p => (
    <Ic {...p} sw={1.5}>
      <circle cx="12" cy="12" r="4" fill={`${p.c}22`} />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M6.3 17.7l-1.4 1.4M19.1 4.9l-1.4 1.4" stroke={p.c} />
    </Ic>
  ),
  moon: p => (
    <Ic {...p} sw={1.5}>
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" fill={`${p.c}22`} />
    </Ic>
  ),
  up: p => (
    <Ic {...p} sw={1.5}>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" strokeOpacity={0.3} />
      <path d="M17 8l-5-5-5 5M12 3v12" stroke={p.c} strokeWidth={2} />
    </Ic>
  ),
  vol: p => (
    <Ic {...p} sw={1.5}>
      <path d="M11 5L6 9H2v6h4l5 4V5z" fill={`${p.c}22`} />
      <path d="M15.54 8.46a5 0 0 1 0 7.07M19.07 4.93a10 0 0 1 0 14.14" stroke={p.c} strokeOpacity={0.4} />
      <path d="M15.54 8.46a5 0 0 1 0 7.07" stroke={p.c} />
    </Ic>
  ),
  upl: p => (
    <Ic {...p} sw={1.5}>
      <rect x="4" y="14" width="16" height="6" rx="2" strokeOpacity={0.3} />
      <path d="M12 3v11M8 7l4-4 4 4" stroke={p.c} strokeWidth={2} />
    </Ic>
  ),
  mic: p => (
    <Ic {...p} sw={1.5}>
      <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z" fill={p.f} />
      <path d="M19 10v1a7 7 0 0 1-14 0v-1M12 18v4M8 22h8" stroke={p.c} />
    </Ic>
  ),
  scr: p => (
    <Ic {...p} sw={1.5}>
      <rect x="2" y="3" width="20" height="14" rx="2" stroke={p.c} strokeWidth={2} />
      <path d="M8 21h8M12 17v4" stroke={p.c} strokeOpacity={0.4} />
      <path d="M7 7h10M7 11h6" stroke={p.c} strokeOpacity={0.2} />
    </Ic>
  ),
};

const CursorSvg = ({ shape, color, size, type, glow, glowOp = 0.6 }) => {
  const paths = { pointer: "M3 3l7.07 16.97 2.51-7.39 7.39-2.51L3 3z", ...CREATIVE_PATHS };
  const d = paths[shape] || paths.pointer;
  const renderFX = () => {
    switch (type) {
      case "glow": return <div style={{ position: "absolute", width: size * 1.5, height: size * 1.5, borderRadius: "50%", background: glow, filter: "blur(8px)", opacity: glowOp * 0.5 }} />;
      case "neon": return <div style={{ position: "absolute", width: size * 1.2, height: size * 1.2, borderRadius: "50%", border: `2px solid ${glow}`, boxShadow: `0 0 10px ${glow}`, animation: "neon-flicker 1.5s infinite", opacity: glowOp }} />;
      case "glitter": return (
        <div style={{ position: "absolute", width: size * 1.8, height: size * 1.8, animation: "glitter-spin 4s linear infinite", opacity: glowOp }}>
          {[0, 90, 180, 270].map(deg => (
            <div key={deg} style={{ position: "absolute", top: "50%", left: "50%", width: 2, height: 2, background: glow, transform: `rotate(${deg}deg) translate(${size / 1.5}px)`, boxShadow: `0 0 4px ${glow}` }} />
          ))}
        </div>
      );
      case "radiant": return (
        <>
          <div style={{ position: "absolute", width: size * 1.2, height: size * 1.2, borderRadius: "50%", background: glow, filter: "blur(12px)", opacity: glowOp * 0.6, animation: "radiant-pulse 2s infinite" }} />
          <div style={{ position: "absolute", width: size * 2.5, height: size * 2.5, borderRadius: "50%", border: `1px solid ${glow}`, opacity: glowOp * 0.2, animation: "radiant-emit 2.5s infinite" }} />
        </>
      );
      default: return null;
    }
  };

  return (
    <div style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "center" }}>
      {renderFX()}
      <svg width={size} height={size} viewBox="0 0 24 24" fill={color} stroke="white" strokeWidth="1.5"
        style={{ filter: (type !== "standard") ? `drop-shadow(0 0 3px ${glow})` : "none", zIndex: 2 }}>
        <path d={d} />
      </svg>
    </div>
  );
};

/* ═══════ REAL CANVAS RENDERER ═══════ */
const drawCursorToCtx = (ctx, x, y, size, color, shape, type, glow, glowOp, t) => {
  const paths = { pointer: "M3 3l7.07 16.97 2.51-7.39 7.39-2.51L3 3z", ...CREATIVE_PATHS };
  const d = paths[shape] || paths.pointer;
  
  ctx.save();
  ctx.translate(x, y);
  
  // Render FX Effects
  if (type === "glow") {
    ctx.shadowBlur = 10; ctx.shadowColor = glow;
    ctx.globalAlpha = glowOp * 0.4;
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, size * 0.8, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1.0; ctx.shadowBlur = 0;
  }
  
  if (type === "neon") {
    const s = 1 + Math.sin(t / 200) * 0.1;
    ctx.strokeStyle = glow; ctx.lineWidth = 2; ctx.shadowBlur = 15; ctx.shadowColor = glow;
    ctx.beginPath(); ctx.arc(0, 0, (size * 0.6) * s, 0, Math.PI * 2); ctx.stroke();
    ctx.shadowBlur = 0;
  }

  // Draw Main Shape
  const p = new Path2D(d);
  const scale = size / 24;
  ctx.scale(scale, scale);
  ctx.translate(-12, -12);
  ctx.fillStyle = color;
  ctx.strokeStyle = "white";
  ctx.lineWidth = 1.5;
  ctx.fill(p);
  ctx.stroke(p);
  ctx.restore();
};

const renderCanvasFrame = (canvas, frame, s, pi, t, effects, progress=1, prevPi=-1) => {
  const ctx = canvas.getContext("2d");
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  
  // Fill background
  ctx.fillStyle = s.bg.includes("#") ? s.bg : "#09090b";
  ctx.fillRect(0, 0, w, h);
  
  if (!frame) return;

  // LERP logic for premium smooth camera movement
  const curCp = frame.cps[pi] || { x: 50, y: 50, zoom: 1 };
  const prvCp = (prevPi >= 0 && frame.cps[prevPi]) ? frame.cps[prevPi] : { x: 50, y: 50, zoom: 1 };
  
  // Ease function for smooth camera take-off and landing
  const ease = (p) => p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  const ep = ease(progress);
  
  const x = prvCp.x + (curCp.x - prvCp.x) * ep;
  const y = prvCp.y + (curCp.y - prvCp.y) * ep;
  const z = prvCp.zoom + (curCp.zoom - prvCp.zoom) * ep;

  const offX = (x / 100) * w, offY = (y / 100) * h;
  
  ctx.save();
  ctx.translate(offX, offY);
  ctx.scale(z, z);
  ctx.translate(-offX, -offY);
  
  const imgElement = document.getElementById("main-render-img");
  if (imgElement && imgElement.complete) {
    ctx.drawImage(imgElement, 0, 0, w, h);
  }

  // Draw Cursor (interpolated position)
  ctx.restore();
  
  if (pi >= 0) {
    const curX = (curCp.x / 100) * w, curY = (curCp.y / 100) * h;
    const prvX = (prvCp.x / 100) * w, prvY = (prvCp.y / 100) * h;
    const cX = prvX + (curX - prvX) * ep;
    const cY = prvY + (curY - prvY) * ep;
    
    const cursor = ALL_CURSORS[s.cursorIdx];
    drawCursorToCtx(ctx, cX, cY, 24 * (s.cursorSz / 100), cursor.color, cursor.shape, cursor.type, cursor.glow, s.cursorGlowOp / 100, t);
    
    // Draw Watermark
    if (s.watermark) {
      ctx.fillStyle = "rgba(255,255,255,0.2)";
      ctx.font = "600 14px 'JetBrains Mono'";
      ctx.textAlign = "right";
      ctx.fillText(s.watermark, w - 30, h - 30);
    }
    
    // Draw Captions (Premium sub-pixel style)
    if (s.showCap && curCp.text) {
      ctx.save();
      const font = CAPTION_FONTS.find(f => f.name === s.capFont)?.family || "DM Sans";
      ctx.font = `600 ${s.capSize * 2}px ${font}`;
      const metrics = ctx.measureText(curCp.text);
      const bgW = metrics.width + 60, bgH = s.capSize * 3;
      
      // Caption Glow/Shadow
      ctx.shadowBlur = 30; ctx.shadowColor = "rgba(0,0,0,0.5)";
      ctx.fillStyle = "rgba(10,10,12,0.85)";
      ctx.beginPath();
      const rX = w / 2 - bgW / 2, rY = h - 120;
      ctx.roundRect(rX, rY, bgW, bgH, 12);
      ctx.fill();
      
      ctx.shadowBlur = 0;
      ctx.fillStyle = "white";
      ctx.textAlign = "center";
      ctx.fillText(curCp.text, w / 2, rY + (bgH / 1.6));
      ctx.restore();
    }
  }
};

/* ═══════ MAIN COMPONENT ═══════ */
export default function App() {
  const [mode, setMode] = useState(loadMode());
  const [frames, setF] = useState([]);
  const [ai, setAi] = useState(0);
  const [s, setS] = useState(loadS());
  const [tab, setTab] = useState("img"); // Core Playback State
  const [playing, setPlaying] = useState(false);
  const [pi, setPi] = useState(-1);
  const [eCp, setECp] = useState(null);
  const [hCp, setHCp] = useState(null);
  const [t, setT] = useState(0); // Sync time for pure animations
  // Headless Export State
  const [isHeadlessRender, setIsHeadlessRender] = useState(false);

  const T = C[mode];
  const fr = frames[ai] || null;
  const totCp = frames.reduce((a, f) => a + f.cps.length, 0);
  const up = (k, v) => setS(p => ({ ...p, [k]: v }));

  useEffect(() => {
    if (window.location.search.includes("export=true")) {
      setIsHeadlessRender(true);
      const checkPayload = setInterval(() => {
        if (window.__EXPORT_PAYLOAD__) {
          clearInterval(checkPayload);
          const p = window.__EXPORT_PAYLOAD__;
          setF(p.frames || []);
          setS(prevS => ({ ...prevS, ...p.settings }));
          setMode(p.mode || "dark");
          
          // Auto-start playback
          setTimeout(() => {
            setPlaying(true);
            go({ onFrameSync: async () => {} });
          }, 1000); // 1 second buffer for fonts/images to load safely
        }
      }, 100);
      return () => clearInterval(checkPayload);
    }
  }, []);
  const [mOn, setMOn] = useState(false);
  const [listening, setListening] = useState(false);
  const [userAudio, setUserAudio] = useState(null);
  const [userAudioName, setUserAudioName] = useState("");
  const [fxActive, setFxActive] = useState(null);
  const [fxP, setFxP] = useState(0);
  const [fxHold, setFxHold] = useState(false);
  const [dragIdx, setDragIdx] = useState(null);
  const [exportFormat, setExportFormat] = useState("mp4");
  const [exportRes, setExportRes] = useState("720p");
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(1); // 0 to 1 mapping for interpolation
  const [exportPrevPi, setExportPrevPi] = useState(-1);
  const [ffmpegLogs, setFfmpegLogs] = useState([]);
  const [ffmpegProgress, setFfmpegProgress] = useState(0);
  const [conversionStage, setConversionStage] = useState(""); // "" | "recording" | "converting"
  const cRef = useRef(null);
  const fRef = useRef(null);
  const aRef = useRef(null);
  const intRef = useRef(null);
  const stopRef = useRef(false);
  const exportCanvasRef = useRef(null);
  const audioCtxRef = useRef(null);
  const audioStreamDestRef = useRef(null);
  const synRef = useRef(new Synth());
  const captureRef = useRef(false);
  const ffmpegRef = useRef(null);
  const [ffmpegLoaded, setFfmpegLoaded] = useState(false);

  // Warm-up FFmpeg.wasm on mount
  useEffect(() => {
    (async () => {
      try {
        const ffmpeg = new FFmpeg();
        ffmpeg.on("log", ({ message }) => {
          setFfmpegLogs(p => [...p, message].slice(-15));
        });
        ffmpeg.on("progress", ({ progress }) => {
          setFfmpegProgress(Math.round(progress * 100));
        });
        await ffmpeg.load({
          coreURL: "https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm/ffmpeg-core.js",
        });
        ffmpegRef.current = ffmpeg;
        setFfmpegLoaded(true);
      } catch (e) {
        console.error("FFmpeg pre-load failed:", e);
      }
    })();
  }, []);
  
  // High-frequency canvas mirror for recording
  useEffect(() => {
    if (!isExporting && !playing) return;
    const canvas = exportCanvasRef.current;
    if (!canvas) return;
    
    let raf;
    const tick = () => {
      // Pass the interpolation values (progress, prevPi) to the renderer
      renderCanvasFrame(canvas, fr, s, pi, t, EFFECTS, exportProgress, exportPrevPi);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isExporting, playing, fr, s, pi, t, exportProgress, exportPrevPi]);
  const audioElRef = useRef(null);
  const ttsAudioRef = useRef(null);
  const userAudioSrcRef = useRef(null);
  const ttsAudioSrcRef = useRef(null);

  /* storage sync */
  useEffect(() => {
    DB.get().then(f => { if (f?.length) setF(f); });
  }, []);

  useEffect(() => { DB.set(frames); }, [frames]);
  useEffect(() => { saveS(s); }, [s]);
  useEffect(() => { saveMode(mode); }, [mode]);

  const clearProject = () => {
    if (confirm("Clear all frames and reset settings?")) {
      setF([]);
      setS(DEF);
      setAi(0);
      DB.set([]);
      localStorage.removeItem("studio_s");
    }
  };

  /* upload screenshot */
  const onImg = e => {
    Array.from(e.target.files).forEach(f => {
      const r = new FileReader(); r.onload = ev => {
        setF(p => { const n = { id: Date.now() + Math.random(), src: ev.target.result, cps: [] }; const u = [...p, n]; setAi(u.length - 1); return u; });
      }; r.readAsDataURL(f);
    }); e.target.value = "";
  };

  /* upload audio */
  const onAudio = e => {
    const f = e.target.files[0]; if (!f) return;
    const url = URL.createObjectURL(f);
    setUserAudio(url); setUserAudioName(f.name); up("track", "user");
    e.target.value = "";
  };

  /* canvas */
  const onClick = e => {
    if (!fr || playing) return;
    const r = cRef.current.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 100, y = ((e.clientY - r.top) / r.height) * 100;
    const cp = { id: Date.now(), x, y, text: "", n: fr.cps.length + 1, zoom: 1 };
    setF(p => { const u = [...p]; u[ai] = { ...u[ai], cps: [...u[ai].cps, cp] }; return u; }); setECp(cp.id);
  };
  const cpTxt = (id, t) => { setF(p => { const u = [...p]; u[ai] = { ...u[ai], cps: u[ai].cps.map(c => c.id === id ? { ...c, text: t } : c) }; return u; }); };
  const cpDel = id => { setF(p => { const u = [...p]; u[ai] = { ...u[ai], cps: u[ai].cps.filter(c => c.id !== id).map((c, i) => ({ ...c, n: i + 1 })) }; return u; }); if (eCp === id) setECp(null); };
  const frDel = i => { setF(p => { const u = p.filter((_, j) => j !== i); if (ai >= u.length) setAi(Math.max(0, u.length - 1)); return u; }); };

  /* speech to text */
  const toggleSTT = () => {
    if (!SpeechToText.isSupported()) { alert("Speech Recognition not supported in this browser."); return; }

    if (listening) {
      setListening(false);
      return;
    }

    const stt = SpeechToText.create({
      onStart: () => setListening(true),
      onEnd: () => setListening(false),
      onError: () => setListening(false),
      onResult: (transcript) => {
        if (eCp) {
          const cp = fr.cps.find(c => c.id === eCp);
          cpTxt(eCp, cp.text ? `${cp.text} ${transcript}` : transcript);
        }
      }
    });

    if (stt) stt.start();
  };

  const go = useCallback(async (options = {}) => {
    const { onFrameSync } = options;
    setPlaying(true);
    stopRef.current = false;

    if (s.audioOn && s.track !== "none" && !onFrameSync) {
      if (s.track === "user" && userAudio) {
        if (!audioElRef.current) audioElRef.current = new Audio();
        audioElRef.current.src = userAudio; audioElRef.current.volume = s.vol / 100; audioElRef.current.loop = true; audioElRef.current.play();
      } else if (s.track !== "user") {
        await synRef.current.play(s.track, s.vol);
      }
      setMOn(true);
    }

    const playStep = (idx, targetFrame) => new Promise(async (resolve) => {
      setPi(idx);
      const cp = targetFrame.cps[idx];
      let ttsAudio = null;

      const resolveWithCleanup = (val) => {
        setFxActive(null);
        setFxP(0);
        setFxHold(false);
        resolve(val);
      };

      // Transition logic removed as requested
      setFxActive(null);
      setFxP(1);
      setFxHold(true);
      
      // IMPORTANT: In export mode, we still need to wait for the durations to match wall-clock time
      const waitTime = s.dur * 1000;
      const startTime = Date.now();
      
      // Update export origin for interpolation
      if (onFrameSync) {
        setExportPrevPi(Math.max(0, idx - 1));
        setExportProgress(0);
      }

      if (s.ttsEnabled && cp?.text) {
        try {
          if (ttsAudioRef.current) {
            ttsAudioRef.current.pause();
            ttsAudioRef.current.currentTime = 0;
            ttsAudioRef.current.onended = null;
          }
          ttsAudio = await ttsPlayer.play(cp.text, s.voiceId, s.vol / 100);
          ttsAudioRef.current = ttsAudio;

          if (ttsAudio) {
            await new Promise(resolveTTS => {
              ttsAudio.onended = () => {
                const elapsed = Date.now() - startTime;
                if (onFrameSync && elapsed < waitTime) {
                   setTimeout(resolveTTS, waitTime - elapsed);
                } else {
                   setTimeout(resolveTTS, 300);
                }
              };
            });
            resolveWithCleanup();
            return;
          }
        } catch (err) {
          console.error(`[App] TTS play failed for step: ${idx}`, err);
        }
      }
      // Use sub-frame animation for recording only
      if (onFrameSync) {
        const move = () => {
          const elapsed = Date.now() - startTime;
          const p = Math.min(1, elapsed / waitTime);
          setExportProgress(p);
          if (p < 1) requestAnimationFrame(move);
        };
        requestAnimationFrame(move);
      }

      // Default wait if no TTS or error - in export mode must be at least s.dur
      const el = Date.now() - startTime;
      const rem = Math.max(0, waitTime - el);
      await new Promise(r => setTimeout(r, rem));
      setExportProgress(1); // Ensure it finishes at 1
      resolveWithCleanup();
    });

    const playList = [fr];
    for (let fIdx = 0; fIdx < playList.length; fIdx++) {
      if (stopRef.current) break;
      const curF = playList[fIdx];
      
      for (let i = 0; i < curF.cps.length; i++) {
        if (stopRef.current) break;
        await playStep(i, curF);
      }
    }

    // End playback
    setTimeout(() => {
      setPlaying(false);
      setPi(-1);
      synRef.current.stop();
      if (audioElRef.current) { audioElRef.current.pause(); audioElRef.current.currentTime = 0; }
      if (ttsAudioRef.current) { ttsAudioRef.current.pause(); ttsAudioRef.current.currentTime = 0; ttsAudioRef.current.onended = null; }
      setMOn(false);
      
      // Signal completely finished to Puppeteer
      if (isHeadlessRender || window.location.search.includes("export=true")) {
        console.log("EXPORT_COMPLETE");
      }
    }, 500);
  }, [frames, fr, s, userAudio, isHeadlessRender]);

  const recordProject = async () => {
    if (frames.length === 0) return;
    try {
      setIsExporting(true);
      setConversionStage("recording");
      
      // Step 1: Capture Stream from the hidden internal canvas
      const canvas = exportCanvasRef.current;
      const canvasStream = canvas.captureStream(60); // Silent internal capture! No dialogs.

      // Step 2: Grab Audio Stream from Tone.js and TTS
      if (!audioStreamDestRef.current) {
        audioStreamDestRef.current = Tone.getContext().createMediaStreamDestination();
        Tone.getDestination().connect(audioStreamDestRef.current);
      }
      const audioStream = audioStreamDestRef.current.stream;

      // Step 3: Combine Video & Audio
      const combinedStream = new MediaStream([
        ...canvasStream.getVideoTracks(),
        ...audioStream.getAudioTracks()
      ]);

      // Step 4: Initialize RecordRTC with H.264 if supported
      let mime = "video/webm";
      if (MediaRecorder.isTypeSupported('video/webm;codecs=h264')) mime = 'video/webm;codecs=h264';
      else if (MediaRecorder.isTypeSupported('video/x-matroska;codecs=avc1')) mime = 'video/x-matroska;codecs=avc1';
      else if (MediaRecorder.isTypeSupported('video/mp4;codecs=avc1')) mime = 'video/mp4;codecs=avc1';

      const recorder = new RecordRTC(combinedStream, {
        type: "video",
        mimeType: mime
      });

      recorder.startRecording();
      
      // Run the play button sequence
      await go();

      await new Promise(r => setTimeout(r, 800));

      recorder.stopRecording(async () => {
        setConversionStage("converting");
        setFfmpegProgress(0);
        setFfmpegLogs(["[WASM] Initialization...", "[WASM] Reading stream buffer..."]);
        
        const blob = recorder.getBlob();
        const ffmpeg = ffmpegRef.current;

        try {
          if (!ffmpegLoaded || !ffmpeg) throw new Error("FFmpeg not warm yet.");
          
          await ffmpeg.writeFile("input.vid", await fetchFile(blob));
          
          if (exportFormat === "gif") {
            setFfmpegLogs(p => [...p, "[WASM] Encoding GIF (Lanczos Filter)..."]);
            await ffmpeg.exec([
              "-i", "input.vid",
              "-vf", "fps=10,scale=640:-1:flags=lanczos",
              "-c:v", "gif",
              "output.gif"
            ]);
            const data = await ffmpeg.readFile("output.gif");
            const gifBlob = new Blob([data.buffer], { type: "image/gif" });
            RecordRTC.invokeSaveAsDialog(gifBlob, `explainer_${Date.now()}.gif`);
          } else {
            // MP4 Muxing
            setFfmpegLogs(p => [...p, "[WASM] Muxing MP4 (Fast Copy)..."]);
            await ffmpeg.exec([
              "-i", "input.vid",
              "-c:v", "copy",
              "-c:a", "aac",
              "-movflags", "frag_keyframe+empty_moov",
              "output.mp4"
            ]);
            
            const data = await ffmpeg.readFile("output.mp4");
            if (data.length === 0) throw new Error("Muxing produced empty result");
            
            const mp4Blob = new Blob([data.buffer], { type: "video/mp4" });
            RecordRTC.invokeSaveAsDialog(mp4Blob, `explainer_${Date.now()}.mp4`);
          }
        } catch (copyErr) {
          console.error("Fast copy failed, trying high-speed re-encode fallback...", copyErr);
          setFfmpegLogs(p => [...p, "[WASM] Fallback: High Speed Transcode..."]);
          try {
            await ffmpeg.exec([
              "-i", "input.vid",
              "-c:v", "libx264",
              "-preset", "ultrafast",
              "-crf", "28",
              "-c:a", "aac",
              "-movflags", "frag_keyframe+empty_moov",
              "output_fallback.mp4"
            ]);
            const data = await ffmpeg.readFile("output_fallback.mp4");
            const mp4Blob = new Blob([data.buffer], { type: "video/mp4" });
            RecordRTC.invokeSaveAsDialog(mp4Blob, `explainer_${Date.now()}.mp4`);
          } catch (totalErr) {
            console.error("Total FFmpeg failure, downloading raw WebM:", totalErr);
            RecordRTC.invokeSaveAsDialog(blob, `explainer_${Date.now()}.webm`);
          }
        }
        
        setIsExporting(false);
        setConversionStage("");
        combinedStream.getTracks().forEach(track => track.stop());
      });

    } catch (e) {
      console.error("Internal Recording error:", e);
      setIsExporting(false);
    }
  };

  const halt = () => {
    stopRef.current = true;
    captureRef.current = false;
    if (intRef.current) clearInterval(intRef.current);
    setPlaying(false);
    setPi(-1);
    synRef.current.stop();
    if (audioElRef.current) { audioElRef.current.pause(); audioElRef.current.currentTime = 0; }
    if (ttsAudioRef.current) { ttsAudioRef.current.pause(); ttsAudioRef.current.currentTime = 0; }
    setMOn(false);
    setFxActive(null);
    setFxP(0);
    setFxHold(false);
  };

  /* music preview */
  const toggleM = async () => {
    if (mOn) { synRef.current.stop(); if (audioElRef.current) { audioElRef.current.pause(); audioElRef.current.currentTime = 0; } setMOn(false); }
    else if (s.track === "user" && userAudio) {
      if (!audioElRef.current) audioElRef.current = new Audio();
      audioElRef.current.src = userAudio; audioElRef.current.volume = s.vol / 100; audioElRef.current.loop = true; audioElRef.current.play(); setMOn(true);
    } else if (s.track !== "none" && s.track !== "user") {
      await synRef.current.play(s.track, s.vol); setMOn(true);
    }
  };

  useEffect(() => () => { if (intRef.current) clearInterval(intRef.current); synRef.current.stop(); if (audioElRef.current) audioElRef.current.pause(); if (ttsAudioRef.current) ttsAudioRef.current.pause(); }, []);
  useEffect(() => { if (mOn) { synRef.current.setVol(s.vol); if (audioElRef.current) audioElRef.current.volume = s.vol / 100; } }, [s.vol, mOn]);


  /* ═══════ SETTINGS PANELS ═══════ */
  const P = {
    img: (<>
      <Sec t="Step Guides" T={T}>
        <Tg l="Show guides" v={s.stepGuide} o={v => up("stepGuide", v)} T={T} />
        {s.stepGuide && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(8,1fr)", gap: 4, marginTop: 8 }}>
            {PALETTE.slice(0, 8).map(c => (
              <div key={c} onClick={() => up("guideColor", c)}
                style={{
                  aspectRatio: "1", borderRadius: "50%", background: c, cursor: "pointer",
                  border: s.guideColor === c ? `2px solid ${T.text}` : `1px solid transparent`,
                  boxShadow: s.guideColor === c ? `0 0 8px ${c}` : "none", transition: "all .2s"
                }} />
            ))}
          </div>
        )}
      </Sec>
      {eCp && fr && (
        <Sec t="Focal Point" T={T}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
            <div style={{ width: 20, height: 20, borderRadius: 6, background: T.blue, color: "#fff", fontSize: 9.5, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'JetBrains Mono',monospace" }}>{fr.cps.find(c => c.id === eCp)?.n}</div>
            <span style={{ fontSize: 11, fontWeight: 700, color: T.textDim, textTransform: "uppercase" }}>Selected Point</span>
          </div>
          <Sl l="Focus Zoom" v={fr.cps.find(c => c.id === eCp)?.zoom || 1} mn={1} mx={10} st={0.1} u="x" o={val => {
            setF(p => {
              const u = [...p];
              u[ai] = { ...u[ai], cps: u[ai].cps.map(c => c.id === eCp ? { ...c, zoom: val } : c) };
              return u;
            });
          }} T={T} />
        </Sec>
      )}
      <Sec t="Motion" T={T}>
        <Sl l="Speed" v={s.zoomSpd} mn={.1} mx={3} st={.1} u="s" o={v => up("zoomSpd", v)} T={T} />
        <Sl l="Duration" v={s.dur} mn={.3} mx={5} st={.1} u="s" o={v => up("dur", v)} T={T} />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}><span style={{ fontSize: 11.5, color: T.textDim }}>Frame rate</span>
          <div style={{ display: "flex", background: T.base, borderRadius: 8, padding: 2, border: `1px solid ${T.rule}`, gap: 1 }}>
            {[15, 24, 30, 60].map(f => <button key={f} onClick={() => up("fps", f)} style={{ padding: "4px 9px", fontSize: 10, fontWeight: 700, borderRadius: 6, border: "none", cursor: "pointer", background: s.fps === f ? T.elevated : "transparent", color: s.fps === f ? T.text : T.textMuted, fontFamily: "'DM Sans',sans-serif", transition: "all .15s", letterSpacing: .3 }}>{f}</button>)}
          </div>
        </div>
      </Sec>
      <Sec t="Outer Glow" T={T}>
        <Sl l="Blur Radius" v={s.shadowBlur} mn={0} mx={100} u="px" o={v => up("shadowBlur", v)} T={T} />
        <Sl l="Opacity" v={s.shadowOp} mn={0} mx={100} u="%" o={v => up("shadowOp", v)} T={T} />
      </Sec>
      <Sec t="Premium Glow" T={T}>
        <Tg l="Enable Beams" v={s.showBeams} o={v => up("showBeams", v)} T={T} />
        {s.showBeams && (
          <Sl l="Beam Intensity" v={s.beamIntensity} mn={0} mx={200} u="%" o={v => up("beamIntensity", v)} T={T} />
        )}
        <div style={{ fontSize: 11, fontWeight: 700, color: T.textMuted, textTransform: "uppercase", letterSpacing: 1, marginBottom: 12, marginTop: 8 }}>Glow Themes</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(8, 1fr)", gap: 6, maxHeight: 180, overflowY: "auto", paddingRight: 4, scrollbarWidth: "thin" }}>
          {BORDER_THEMES.map((t, idx) => (
            <div key={t.id} onClick={() => up("borderThemeIdx", idx)}
              style={{
                aspectRatio: "1", borderRadius: "50%", background: t.color, cursor: "pointer", border: `2px solid ${s.borderThemeIdx === idx ? T.blue : "transparent"}`,
                boxShadow: s.borderThemeIdx === idx ? `0 0 8px ${t.glow}` : "none", transition: "all .2s"
              }}
              title={t.name}
            />
          ))}
        </div>
      </Sec>
    </>),
    snd: (<>
      <Sec t="Audio" T={T}>
        <Tg l="Background music" v={s.audioOn} o={v => up("audioOn", v)} T={T} />
        <Tg l="AI Voiceover (ElevenLabs)" v={s.ttsEnabled} o={v => up("ttsEnabled", v)} T={T} />
      </Sec>
      {s.ttsEnabled && (
        <Sec t="Select AI Voice" T={T}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 8, maxHeight: 200, overflowY: "auto", padding: "4px 2px", scrollbarWidth: "thin" }}>
            {VOICES.map(v => (
              <div key={v.id} onClick={() => up("voiceId", v.id)}
                style={{
                  padding: "10px 8px", borderRadius: 8, background: s.voiceId === v.id ? T.blueSoft : T.base,
                  border: `1px solid ${s.voiceId === v.id ? T.blue : T.rule}`, cursor: "pointer", transition: "all .2s", textAlign: "center",
                  display: "flex", flexDirection: "column", gap: 2, position: "relative", overflow: "hidden"
                }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: s.voiceId === v.id ? T.blue : T.text, letterSpacing: 0.2 }}>{v.name}</span>
                <span style={{ fontSize: 9, color: T.textMuted, whiteSpace: "nowrap", textOverflow: "ellipsis", overflow: "hidden" }}>{v.description}</span>
                {s.voiceId === v.id && <div style={{ position: "absolute", top: 0, right: 0, width: 14, height: 14, background: T.blue, color: "#fff", display: "flex", alignItems: "center", justifyIContent: "center" }}><icons.add sz={8} style={{ transform: "rotate(45deg)" }} /></div>}
              </div>
            ))}
          </div>
        </Sec>
      )}
      <Sec t="Music Library" T={T}>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {/* none option */}
          <div onClick={() => { up("track", "none"); if (mOn) { synRef.current.stop(); if (audioElRef.current) audioElRef.current.pause(); setMOn(false); } }}
            style={{
              display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 10, cursor: "pointer",
              background: s.track === "none" ? T.blueSoft : "transparent", border: `1px solid ${s.track === "none" ? T.blue : T.rule}`, transition: "all .15s"
            }}
            onMouseEnter={e => { if (s.track !== "none") e.currentTarget.style.background = T.surface; }}
            onMouseLeave={e => { if (s.track !== "none") e.currentTarget.style.background = "transparent"; }}>
            <div style={{ width: 32, height: 32, borderRadius: 8, background: T.surface, border: `1px solid ${T.rule}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <span style={{ fontSize: 16, color: T.textMuted }}>∅</span>
            </div>
            <div><div style={{ fontSize: 13, fontWeight: 600, color: s.track === "none" ? T.blue : T.text }}>No music</div>
              <div style={{ fontSize: 10, color: T.textMuted, fontFamily: "'JetBrains Mono',monospace" }}>Silent experience</div></div>
          </div>
          {/* tracks */}
          {TRACKS.map(t => (
            <div key={t.id} onClick={() => { up("track", t.id); if (mOn) { synRef.current.stop(); setMOn(false); } }}
              style={{
                display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 10, cursor: "pointer",
                background: s.track === t.id ? T.blueSoft : "transparent", border: `1px solid ${s.track === t.id ? T.blue : T.rule}`, transition: "all .15s"
              }}
              onMouseEnter={e => { if (s.track !== t.id) e.currentTarget.style.background = T.surface; }}
              onMouseLeave={e => { if (s.track !== t.id) e.currentTarget.style.background = "transparent"; }}>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: `linear-gradient(135deg,${t.color},${t.color}88)`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, position: "relative", overflow: "hidden" }}>
                <icons.snd sz={16} c="#fff" />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: s.track === t.id ? T.blue : T.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.name}</div>
                <div style={{ fontSize: 10, color: T.textMuted, fontFamily: "'JetBrains Mono',monospace" }}>{t.genre} · {t.bpm} bpm</div>
              </div>
              {s.track === t.id && <div style={{ width: 6, height: 6, borderRadius: "50%", background: mOn ? T.blue : T.textMuted, flexShrink: 0 }} />}
            </div>
          ))}
        </div>
      </Sec>
      {s.track !== "none" && (
        <Sec t="Controls" T={T}>
          <Sl l="Volume" v={s.vol} mn={0} mx={100} u="%" o={v => up("vol", v)} T={T} />
          <button onClick={toggleM} style={{
            width: "100%", padding: "11px 0", borderRadius: 10, border: `1px solid ${T.rule}`,
            background: mOn ? T.redGlow : T.base, color: mOn ? T.red : T.textDim, fontSize: 13, fontWeight: 700,
            cursor: "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, transition: "all .2s"
          }}>
            {mOn ? <>{"\u25A0"} Stop Preview</> : <>{"▶"} Play Preview</>}
          </button>
        </Sec>
      )}
    </>),
    ptr: (<>
      <Sec t="Cursor Style" T={T}>
        <Sl l="Size" v={s.cursorSz} mn={30} mx={200} u="%" o={v => up("cursorSz", v)} T={T} />
        <Tg l="Shadow" v={s.cursorShadow} o={v => up("cursorShadow", v)} T={T} />
        <Tg l="Show label" v={s.showLabel} o={v => up("showLabel", v)} T={T} />
        <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 4 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: T.textDim }}>Custom Label</span>
          <textarea value={s.labelText} onChange={e => up("labelText", e.target.value)} placeholder="e.g. Designer Name"
            style={{ width: "100%", background: T.base, color: T.text, border: `1px solid ${T.rule}`, borderRadius: 10, padding: "10px 12px", fontSize: 13, outline: "none", resize: "none", fontFamily: "'DM Sans',sans-serif" }} />
        </div>
      </Sec>

      <div style={{ maxHeight: 450, overflowY: "auto", scrollbarWidth: "thin", paddingRight: 4 }}>
        {[
          { t: "Standard Cursors", range: [0, 50] },
          { t: "Premium Cursors", range: [50, 110] },
          { t: "Modern Cursors", range: [110, 150] },
          { t: "Creative Shapes", range: [150, ALL_CURSORS.length] }
        ].map(cat => (
          <div key={cat.t} style={{ marginBottom: 24, padding: "0 16px" }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: T.textMuted, textTransform: "uppercase", letterSpacing: 1, marginBottom: 12, display: "flex", alignItems: "center", gap: 8 }}>
              {cat.t}
              <div style={{ height: 1, flex: 1, background: T.rule }} />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 10 }}>
              {ALL_CURSORS.slice(cat.range[0], cat.range[1]).map((c, i) => {
                const idx = cat.range[0] + i;
                return (
                  <div key={c.id} onClick={() => up("cursorIdx", idx)}
                    style={{
                      aspectRatio: "1", borderRadius: 10, background: T.surface, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", border: `2px solid ${s.cursorIdx === idx ? T.blue : T.rule}`,
                      boxShadow: s.cursorIdx === idx ? `0 4px 12px ${T.blueSoft}` : "none", transition: "all .2s", position: "relative", overflow: "hidden", padding: 4
                    }}
                    onMouseEnter={e => { if (s.cursorIdx !== idx) e.currentTarget.style.borderColor = T.ruleLit; }}
                    onMouseLeave={e => { if (s.cursorIdx !== idx) e.currentTarget.style.borderColor = T.rule; }}>
                    <CursorSvg shape={c.shape} color={c.color} size={18} type={c.type} glow={c.glow} glowOp={s.cursorGlowOp / 100} />
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Active cursor preview */}
      <Sec t="Preview" T={T}>
        <div style={{ background: T.raised, padding: "12px", borderRadius: 10, border: `1px solid ${T.rule}`, display: "flex", alignItems: "center", gap: 12, overflow: "hidden" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 40, height: 40 }}>
            <CursorSvg shape={ALL_CURSORS[s.cursorIdx].shape} color={ALL_CURSORS[s.cursorIdx].color} size={28 * (s.cursorSz / 100)} type={ALL_CURSORS[s.cursorIdx].type} glow={ALL_CURSORS[s.cursorIdx].glow} glowOp={s.cursorGlowOp / 100} />
          </div>
          <span style={{ fontSize: 12, color: T.text, fontWeight: 700, marginLeft: "auto" }}>{ALL_CURSORS[s.cursorIdx].name}</span>
        </div>
      </Sec>
    </>),
    fx: (<>
      <Sec t="Spot Effects" T={T}>
        <Tg l="Trigger on hit" v={s.clickAnim} o={v => up("clickAnim", v)} T={T} />
        <p style={{ color: T.textMuted, fontSize: 11, lineHeight: 1.6, margin: "-6px 0 0" }}>Effects trigger exactly when the cursor hits each checkpoint.</p>
      </Sec>
      <Sec t="100 Effect Library" T={T}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 8, maxHeight: 360, overflowY: "auto", paddingRight: 4, scrollbarWidth: "thin" }}>
          {EFFECTS.map((e, i) => (
            <div key={e.id} onClick={() => up("effectIdx", i)}
              style={{
                padding: "12px 10px", borderRadius: 12, background: s.effectIdx === i ? T.blueSoft : T.base, cursor: "pointer", border: `1px solid ${s.effectIdx === i ? T.blue : T.rule}`,
                transition: "all .25s ease", textAlign: "center", position: "relative", overflow: "hidden", borderBottom: s.effectIdx === i ? `3px solid ${T.blue}` : `1px solid ${T.rule}`
              }}
              onMouseEnter={e => { if (s.effectIdx !== i) e.currentTarget.style.background = T.surface; }}
              onMouseLeave={e => { if (s.effectIdx !== i) e.currentTarget.style.background = T.base; }}>

              {/* mini visual preview in backdrop */}
              <div style={{ position: "absolute", inset: 0, opacity: 0.1, background: `linear-gradient(45deg, transparent, hsla(${e.hue}, 70%, 50%, 0.3), transparent)` }} />

              <div style={{ fontSize: 11, color: s.effectIdx === i ? T.text : T.textDim, fontWeight: 700, letterSpacing: 0.3 }}>{e.name}</div>
              <div style={{ fontSize: 9, color: s.effectIdx === i ? T.blue : T.textMuted, marginTop: 4, textTransform: "uppercase", fontWeight: 800, letterSpacing: 1 }}>{e.type}</div>

              {s.effectIdx === i && (
                <div style={{ position: "absolute", bottom: 4, right: 6, width: 4, height: 4, borderRadius: "50%", background: T.blue }} />
              )}
            </div>
          ))}
        </div>
      </Sec>
    </>),
    txt: (<>
      <Sec t="Captions" T={T}><Tg l="Show captions" v={s.showCap} o={v => up("showCap", v)} T={T} /><Sl l="Size" v={s.capSize} mn={10} mx={48} u="px" o={v => up("capSize", v)} T={T} /></Sec>
      <Sec t="Typography" T={T}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 8, maxHeight: 300, overflowY: "auto", padding: "4px 2px", scrollbarWidth: "thin" }}>
          {CAPTION_FONTS.map(f => (
            <div key={f.name} onClick={() => { up("capFont", f.name); }}
              style={{
                padding: "10px 8px", borderRadius: 8, background: s.capFont === f.name ? T.blueSoft : T.base,
                border: `1px solid ${s.capFont === f.name ? T.blue : T.rule}`, cursor: "pointer", transition: "all .2s", textAlign: "center",
                display: "flex", flexDirection: "column", gap: 4, position: "relative", overflow: "hidden"
              }}>
              <span style={{ fontSize: 10, color: s.capFont === f.name ? T.blue : T.textMuted, fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.5 }}>{f.name}</span>
              <span style={{ fontSize: 14, color: T.text, fontFamily: f.family, whiteSpace: "nowrap", textOverflow: "ellipsis", overflow: "hidden" }}>AaBbCc</span>
              {s.capFont === f.name && <div style={{ position: "absolute", top: 0, right: 0, width: 16, height: 16, background: T.blue, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}><icons.add sz={10} style={{ transform: "rotate(45deg)" }} /></div>}
            </div>
          ))}
        </div>
      </Sec>
      <Sec t="Watermark" T={T}><input value={s.watermark} onChange={e => up("watermark", e.target.value)} placeholder="@yourhandle"
        style={{ width: "100%", background: T.base, color: T.text, border: `1px solid ${T.rule}`, borderRadius: 10, padding: "10px 14px", fontSize: 13, outline: "none", fontFamily: "'DM Sans',sans-serif", transition: "border-color .2s" }}
        onFocus={e => e.target.style.borderColor = T.blue} onBlur={e => e.target.style.borderColor = T.rule} /></Sec>
    </>),
  };

  /* ═══════ RENDER ═══════ */
  const activeZoom = (playing && pi >= 0) ? (fr?.cps[pi]?.zoom || 1) : (eCp && fr ? (fr.cps.find(c => c.id === eCp)?.zoom || 1) : 1);

  if (isHeadlessRender) {
    return (
      <div style={{ width: "100vw", height: "100vh", background: mode === "dark" ? "#09090b" : "#f8f9fa", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
        <div id="export-container" style={{
          width: "100%", height: "100%", position: "relative",
          background: s.padding ? (s.bgGrad ? s.bgTheme : s.bgSolid) : "transparent",
          display: "flex", alignItems: "center", justifyContent: "center"
        }}>
          {fr && (
            <div style={{
              width: s.padding ? `${100 - (s.padAmt * 2)}%` : "100%",
              height: s.padding ? `${100 - (s.padAmt * 2)}%` : "100%",
              position: "relative", transition: "all .3s"
            }}>
              <div style={{ width: "100%", height: "100%", position: "relative", borderRadius: s.corner, overflow: "hidden", background: "#000" }}>
                <div style={{
                  width: "100%", height: "100%", transition: `transform ${s.zoomSpd}s cubic-bezier(.4,0,.2,1)`,
                  transform: `scale(${activeZoom})`, 
                  transformOrigin: playing && pi >= 0 ? `${fr.cps[pi].x}% ${fr.cps[pi].y}%` : "center",
                  position: "relative", overflow: "hidden", borderRadius: s.corner
                }}>
                  <img src={fr.src} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", borderRadius: s.corner }} />
                  {/* Watermark/Cursors */}
                  {playing && pi >= 0 && fr.cps[pi] && (
                    <div className={s.clickAnim ? "hit-motion" : ""}
                      style={{
                        position: "absolute", left: `${fr.cps[pi].x}%`, top: `${fr.cps[pi].y}%`,
                        transition: `all ${s.zoomSpd}s cubic-bezier(.34,1.56,.64,1)`, zIndex: 20, pointerEvents: "none",
                        filter: s.cursorShadow ? "drop-shadow(0 4px 8px rgba(0,0,0,.3))" : "none",
                        display: "flex", flexDirection: "column", alignItems: "flex-start"
                      }}>
                      <div className={s.clickAnim ? "hit-click" : ""} style={{ position: "relative" }}>
                        <CursorSvg shape={ALL_CURSORS[s.cursorIdx].shape} color={ALL_CURSORS[s.cursorIdx].color} size={24 * (s.cursorSz / 100)} type={ALL_CURSORS[s.cursorIdx].type} glow={ALL_CURSORS[s.cursorIdx].glow} glowOp={s.cursorGlowOp / 100} />
                        {s.showLabel && (
                          <div style={{
                            position: "absolute", top: 18 * (s.cursorSz/100), left: 10 * (s.cursorSz/100), background: ALL_CURSORS[s.cursorIdx].color, color: "white", padding: "3px 8px", borderRadius: "2px 8px 8px 8px",
                            fontSize: Math.max(9, 11 * (s.cursorSz/100)), fontWeight: 700, whiteSpace: "nowrap", boxShadow: "0 4px 12px rgba(0,0,0,.25)", border: "1.5px solid white"
                          }}>{s.labelText || ALL_CURSORS[s.cursorIdx].name}</div>
                        )}
                      </div>
                    </div>
                  )}
                  {s.clickAnim && playing && pi >= 0 && fr.cps[pi] && (
                    <div className={`fx-spot fx-${EFFECTS[s.effectIdx].type}`}
                      style={{
                        left: `${fr.cps[pi].x}%`, top: `${fr.cps[pi].y}%`,
                        "--c": ALL_CURSORS[s.cursorIdx].color, "--d": `${s.dur * EFFECTS[s.effectIdx].intensity}s`,
                        transform: `translate(-50%, -50%) scale(${EFFECTS[s.effectIdx].scale})`
                      }} />
                  )}
                </div>
                {s.watermark && <div style={{ position: "absolute", bottom: 5, right: 9, color: "rgba(255,255,255,.2)", fontSize: 9.5, fontWeight: 500, fontFamily: "'JetBrains Mono',monospace" }}>{s.watermark}</div>}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div style={{ height: "100vh", background: T.bg, color: T.text, display: "flex", flexDirection: "column", fontFamily: "'DM Sans',-apple-system,sans-serif", overflow: "hidden", position: "relative" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,100..1000;1,9..40,100..1000&family=JetBrains+Mono:wght@400;500;600&display=swap');
        @import url('${getFontImportUrl(s.capFont)}');
        *{box-sizing:border-box;margin:0}
        @keyframes radiant-emit { 0% { transform: scale(0.5); opacity: 0.1; } 100% { transform: scale(2.5); opacity: 0; } }
        @keyframes pulseRed { 0%, 100% { box-shadow: 0 0 10px rgba(255, 60, 60, 0.4); } 50% { box-shadow: 0 0 25px rgba(255, 60, 60, 0.7); } }
        
        .hit-click { animation: hit-pop 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275); }
        ::selection{background:${T.blue};color:#fff}
        ::-webkit-scrollbar{width:4px}::-webkit-scrollbar-track{background:transparent}::-webkit-scrollbar-thumb{background:${T.ruleLit};border-radius:2px}
        textarea::placeholder,input::placeholder{color: ${T.textMuted}}
        
        @keyframes capIn{from{opacity:0;transform:translateX(-50%) translateY(8px)}to{opacity:1;transform:translateX(-50%) translateY(0)}}
        @keyframes dot{0%,100%{opacity:.3}50%{opacity:.7}}
        @keyframes eq{0%,100%{height:3px}50%{height:12px}}
        .fi .fx{opacity:0}.fi:hover .fx{opacity:1}
        .fi:hover .drag-handle{opacity:1 !important}
        
        .merged-glitter {
          box-shadow: 0 0 15px #2563eb, 0 0 30px rgba(37,99,235,0.4) !important;
          animation: frame-glitter 2s linear infinite !important;
          border-width: 2px !important;
        }
        @keyframes frame-glitter {
          0% { filter: hue-rotate(0deg) brightness(1.2); border-color: #2563eb; }
          33% { filter: hue-rotate(120deg) brightness(1.6); border-color: #10b981; }
          66% { filter: hue-rotate(240deg) brightness(1.4); border-color: #8b5cf6; }
          100% { filter: hue-rotate(360deg) brightness(1.2); border-color: #2563eb; }
        }

        /* SUPER INTERACTIVE HIT ANIMATIONS */
        @keyframes cursor-pop {
          0% { transform: scale(1) rotate(0); }
          20% { transform: scale(1.3) rotate(-5deg); }
          50% { transform: scale(0.9) rotate(2deg); }
          100% { transform: scale(1) rotate(0); }
        }
        @keyframes cursor-click {
          0% { transform: translateY(0); }
          50% { transform: translateY(4px) scale(0.95); }
          100% { transform: translateY(0) scale(1); }
        }
        .hit-motion { animation: cursor-pop 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) forwards; }
        .hit-click { animation: cursor-click 0.3s ease-out forwards; }

        /* RADIANT/EMITTING CURSOR ANIMATIONS */
        @keyframes radiant-pulse { 0%,100%{transform:scale(1);opacity:.4} 50%{transform:scale(1.4);opacity:.6} }
        @keyframes radiant-emit { 0%{transform:scale(.5);opacity:.3} 100%{transform:scale(3);opacity:0} }

        /* NEW CURSOR ANIMATIONS */
        @keyframes neon-flicker { 0%,100%{opacity:1;filter:brightness(1)} 50%{opacity:0.6;filter:brightness(1.5)} 80%{opacity:0.9} }
        @keyframes glitter-spin { 0%{transform:rotate(0deg)} 100%{transform:rotate(360deg)} }

        /* 100+ PREMIUM MODERN EFFECT ANIMATIONS */
        @keyframes fx-aura { 0%{transform:translate(-50%,-50%) scale(0.5);opacity:0;filter:blur(20px)} 50%{opacity:0.6;filter:blur(10px)} 100%{transform:translate(-50%,-50%) scale(3);opacity:0;filter:blur(30px)} }
        @keyframes fx-nova { 0%{transform:translate(-50%,-50%) scale(0) rotate(0)} 100%{transform:translate(-50%,-50%) scale(4) rotate(180deg);opacity:0} }
        @keyframes fx-star { 0%{transform:translate(-50%,-50%) scale(0);opacity:1} 100%{transform:translate(-50%,-50%) scale(2.5);opacity:0;filter:drop-shadow(0 0 10px var(--c))} }
        @keyframes fx-cyber { 0%{clip-path:inset(0 0 100% 0)} 50%{clip-path:inset(0 0 0 0)} 100%{clip-path:inset(100% 0 0 0);opacity:0} }
        @keyframes fx-glaze { 0%{transform:translate(-100%,-100%) rotate(-45deg)} 100%{transform:translate(100%,100%) rotate(-45deg)} }
        @keyframes fx-quasar { 0%{transform:translate(-50%,-50%) scale(1);box-shadow:inset 0 0 0 20px var(--c)} 100%{transform:translate(-50%,-50%) scale(4);opacity:0;box-shadow:inset 0 0 0 0px var(--c)} }
        @keyframes fx-ether { 0%{opacity:0;transform:translate(-50%,-50%) scale(0.8)} 50%{opacity:0.3} 100%{opacity:0;transform:translate(-50%,-60%) scale(1.5)} }
        @keyframes fx-magma { 0%{transform:translate(-50%,-50%) scale(0.5);filter:brightness(1)} 50%{filter:brightness(2) blur(2px)} 100%{transform:translate(-50%,-50%) scale(3);opacity:0;filter:brightness(3) blur(20px)} }
        @keyframes fx-zenith { 0%{transform:translate(-50%,-50%) scale(0);border-width:0} 100%{transform:translate(-50%,-50%) scale(2);border-width:20px;opacity:0} }
        @keyframes fx-flux { 0%{stroke-dashoffset:100} 100%{stroke-dashoffset:0;opacity:0} }
        @keyframes scanline { 0% { transform: translateY(-100%); } 100% { transform: translateY(100%); } }
        @keyframes hud-flicker { 0%, 100% { opacity: 1; } 50% { opacity: 0.85; } 95% { opacity: 1; } }
        
        @keyframes fx-glitch { 0% { transform: translate(0); } 20% { transform: translate(-2px, 2px); } 40% { transform: translate(-2px, -2px); } 60% { transform: translate(2px, 2px); } 80% { transform: translate(2px, -2px); } 100% { transform: translate(0); } }
        @keyframes bloom-glow { 0%, 100% { filter: brightness(1) contrast(1); } 50% { filter: brightness(1.5) contrast(1.2) blur(2px); } }

        .fx-spot { position:absolute; pointer-events:none; z-index:19; }
        .fx-Aura { animation: fx-aura var(--d) ease-out forwards; background: radial-gradient(circle, var(--c) 0%, transparent 70%); width: 80px; height: 80px; }
        .fx-Nova { animation: fx-nova var(--d) cubic-bezier(.17,.67,1,1) forwards; width: 60px; height: 1px; background: linear-gradient(90deg, transparent, #fff, transparent); }
        .fx-Stardust { animation: fx-star var(--d) ease-out forwards; width: 10px; height: 10px; background: #fff; border-radius: 50%; box-shadow: 0 0 20px var(--c), 0 0 40px var(--c); }
        .fx-Cyber { animation: fx-cyber var(--d) steps(10) forwards; width: 40px; height: 40px; border: 2px solid var(--c); }
        .fx-Glaze { position:relative; overflow:hidden; width: 60px; height: 60px; border: 1px solid var(--rule); border-radius: 8px; }
        .fx-Glaze::after { content:''; position:absolute; top:0; left:0; width:100%; height:200%; background:linear-gradient(rgba(255,255,255,0.4), transparent); animation: fx-glaze 0.6s linear forwards; }
        .fx-Quasar { animation: fx-quasar var(--d) ease-out forwards; border-radius: 50%; width: 40px; height: 40px; }
        .fx-Ether { animation: fx-ether var(--d) ease-out forwards; width: 50px; height: 50px; background: var(--c); filter: blur(15px); }
        .fx-Magma { animation: fx-magma var(--d) ease-in forwards; background: var(--c); border-radius: 30% 70% 50% 50% / 50% 50% 70% 30%; width: 30px; height: 30px; }
        .fx-Zenith { animation: fx-zenith var(--d) cubic-bezier(0, .5, .5, 1) forwards; border: 2px solid var(--c); border-radius: 50%; width: 40px; height: 40px; }
        .fx-Flux { width: 50px; height: 50px; display: flex; align-items: center; justify-content: center; }
        .fx-Flux::before { content:''; width: 30px; height: 30px; border: 2px solid var(--c); border-radius: 50%; border-top-color: transparent; animation: fx-atomic var(--d) linear infinite, fx-shimmer 0.5s linear forwards; }
        
        .project-item {
          background: linear-gradient(135deg, ${T.blueSoft}, ${mode === 'dark' ? '#1e1b4b' : '#e0e7ff'}) !important;
          border: 1px solid ${T.blue} !important;
        }
        .project-glitter {
          box-shadow: 0 0 15px #2563eb, 0 0 30px rgba(37,99,235,0.4) !important;
          animation: frame-glitter 2s linear infinite !important;
        }
      `}</style>

      {/* noise texture overlay */}
      <div style={{
        position: "fixed", inset: 0, opacity: .03, pointerEvents: "none", zIndex: 0,
        backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")"
      }} />

      <input ref={fRef} type="file" accept="image/*" multiple onChange={onImg} style={{ display: "none" }} />
      <input ref={aRef} type="file" accept="audio/*" onChange={onAudio} style={{ display: "none" }} />

      {/* ── HEADER ── */}
      <header style={{
        display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 20px", height: 64,
        borderBottom: `1px solid ${T.rule}`, background: `${T.base}ee`, backdropFilter: "blur(20px)", WebkitBackdropFilter: "blur(20px)", flexShrink: 0, zIndex: 10
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ position: "relative", width: 32, height: 32, borderRadius: 10, background: `linear-gradient(135deg, ${T.blue}, #7c3aed)`, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: `0 8px 20px ${T.blueSoft}, inset 0 1px 1px rgba(255,255,255,0.3)` }}>
            <div style={{ position: "absolute", inset: 0, borderRadius: 10, border: "1px solid rgba(255,255,255,0.2)", pointerEvents: "none" }} />
            <icons.ply sz={16} c="#fff" />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
            <span style={{ fontSize: 16, fontWeight: 800, fontFamily: "'DM Sans',sans-serif", letterSpacing: -.6, color: T.text, lineHeight: 1 }}>Explainer<span style={{ color: T.blue, fontWeight: 900 }}>.</span><span style={{ color: T.textDim, fontWeight: 400 }}>Studio</span></span>
            <span style={{ fontSize: 9, fontWeight: 700, color: T.textMuted, letterSpacing: 1.5, textTransform: "uppercase" }}>Pro Version</span>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          {mOn && <div style={{ display: "flex", alignItems: "flex-end", gap: 2, height: 16, padding: "0 8px", background: T.blueSoft, borderRadius: 6, border: `1px solid ${T.blue}22` }}>
            {[0, 1, 2, 3, 4, 5, 6].map(i => <div key={i} style={{ width: 2, borderRadius: 1, background: T.blue, animation: `eq .5s ease-in-out ${i * .1}s infinite` }} />)}
          </div>}
          <div onClick={() => setMode(mode === "dark" ? "light" : "dark")} style={{ width: 38, height: 38, borderRadius: 12, background: T.raised, border: `1px solid ${T.rule}`, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", transition: "all .2s", boxShadow: "0 2px 8px rgba(0,0,0,0.05)" }}
            onMouseEnter={e => e.currentTarget.style.borderColor = T.blue} onMouseLeave={e => e.currentTarget.style.borderColor = T.rule}>
            {mode === "dark" ? <icons.sun sz={20} c={T.textDim} /> : <icons.moon sz={20} c={T.textDim} />}
          </div>
          <div style={{ display: "flex", background: T.base, borderRadius: 10, padding: 2, border: `1px solid ${T.rule}`, gap: 1 }}>
            {["MP4", "GIF"].map(f => (
              <button key={f} onClick={() => setExportFormat(f.toLowerCase())} 
                style={{ 
                  padding: "6px 12px", fontSize: 10, fontWeight: 700, borderRadius: 8, border: "none", cursor: "pointer", 
                  background: exportFormat === f.toLowerCase() ? T.blue : "transparent", color: exportFormat === f.toLowerCase() ? "#fff" : T.textMuted, 
                  fontFamily: "inherit", transition: "all .2s" 
                }}>
                {f}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", background: T.base, borderRadius: 10, padding: 2, border: `1px solid ${T.rule}`, gap: 1 }}>
            {["480p", "720p", "1080p", "4K"].map(r => (
              <button key={r} onClick={() => setExportRes(r)} 
                style={{ 
                  padding: "6px 10px", fontSize: 10, fontWeight: 700, borderRadius: 8, border: "none", cursor: "pointer", 
                  background: exportRes === r ? T.blue : "transparent", color: exportRes === r ? "#fff" : T.textMuted, 
                  fontFamily: "inherit", transition: "all .2s" 
                }}>
                {r}
              </button>
            ))}
          </div>
          <button onClick={recordProject} disabled={isExporting} style={{
            background: isExporting ? T.raised : `linear-gradient(to bottom, #7c3aed, ${T.blue})`, 
            color: "#fff", 
            border: "none", borderRadius: 12, padding: "10px 24px", fontSize: 13, fontWeight: 700, 
            cursor: isExporting ? "wait" : "pointer", fontFamily: "'DM Sans',sans-serif",
            boxShadow: isExporting ? "none" : `0 8px 24px ${T.blueSoft}, inset 0 1px 0 rgba(255,255,255,.2)`, 
            transition: "all .2s", display: "flex", alignItems: "center", gap: 8
          }}
            onMouseEnter={e => { if (!isExporting) { e.currentTarget.style.transform = "translateY(-1px) scale(1.02)"; e.currentTarget.style.boxShadow = `0 12px 30px ${T.blueSoft}`; } }}
            onMouseLeave={e => { if (!isExporting) { e.currentTarget.style.transform = "none"; e.currentTarget.style.boxShadow = `0 8px 24px ${T.blueSoft}`; } }}>
            {isExporting ? <icons.add sz={14} className="spin" /> : <icons.up sz={14} c="#fff" sw={3} />}
            {isExporting ? (conversionStage === "converting" ? "Conversion in Progress..." : "Capturing Frames...") : "Export Project"}
          </button>
          {!ffmpegLoaded && <div style={{ fontSize: 9, fontWeight: 700, color: T.red, opacity: 0.8, letterSpacing: 0.5 }}>WASM DRIVER LOADING...</div>}
          {ffmpegLoaded && !isExporting && <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#4ade80", boxShadow: "0 0 8px #4ade8055" }} title="FFmpeg WASM Loaded" />}
        </div>
      </header>

      {/* ── BODY ── */}
      <div style={{ display: "flex", flex: 1, overflow: "hidden", position: "relative", zIndex: 1 }}>
        {/* LEFT: frames */}
        <div style={{
          width: 196, borderRight: `1px solid ${T.rule}`, background: T.base,
          display: "flex", flexDirection: "column", overflowY: "auto", padding: 16, gap: 12, flexShrink: 0
        }}>
          <div style={{ fontSize: 10, fontWeight: 800, color: T.textMuted, textTransform: "uppercase", letterSpacing: 1.5, padding: "0 4px 8px" }}>Project Library</div>
          
          <div style={{ height: 1, background: T.rule, margin: "4px 0" }} />

          {frames.map((f, i) => (
            <div key={f.id} className="fi" 
              onClick={() => { setAi(i); setECp(null); }}
              onDragOver={e => e.preventDefault()}
              onDrop={() => {
                if (dragIdx === null || dragIdx === i) return;
                const u = [...frames];
                const item = u.splice(dragIdx, 1)[0];
                u.splice(i, 0, item);
                setF(u);
                setDragIdx(null);
              }}
              style={{
                position: "relative", borderRadius: 12, overflow: "hidden", cursor: "pointer",
                border: `1px solid ${i === ai ? T.blue : T.rule}`, background: i === ai ? T.surface : T.raised, transition: "all .2s",
                boxShadow: i === ai ? `0 8px 16px rgba(0,0,0,${mode === 'dark' ? 0.4 : 0.1})` : "none",
                opacity: dragIdx === i ? 0.4 : 1
              }}
              onMouseEnter={e => { if (i !== ai) e.currentTarget.style.borderColor = T.ruleLit; }}
              onMouseLeave={e => { if (i !== ai) e.currentTarget.style.borderColor = T.rule; }}>
              
              <div draggable onDragStart={(e) => { e.stopPropagation(); setDragIdx(i); }}
                style={{ position: "absolute", top: 6, left: 6, zIndex: 10, background: "rgba(0,0,0,0.5)", borderRadius: 6, padding: 4, cursor: "grab", opacity: 0, transition: "opacity .2s" }}
                className="drag-handle">
                <icons.add sz={12} c="#fff" />
              </div>

              <img src={f.src} alt="" style={{ width: "100%", height: 88, objectFit: "cover", display: "block", opacity: i === ai ? 1 : 0.75, pointerEvents: "none" }} />
              
              {/* DELETE BUTTON - Restored */}
              <div onClick={e => { e.stopPropagation(); frDel(i); }}
                style={{ 
                  position: "absolute", top: 6, right: 6, zIndex: 12, width: 20, height: 20, borderRadius: 6, 
                  background: "rgba(0,0,0,0.4)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", 
                  fontSize: 14, fontWeight: 400, opacity: 0, transition: "all .2s" 
                }} className="fx">
                ×
              </div>

              <div style={{
                position: "absolute", bottom: 0, left: 0, right: 0, padding: "16px 10px 6px",
                background: `linear-gradient(transparent, ${mode === 'dark' ? 'rgba(0,0,0,0.9)' : 'rgba(255,255,255,0.9)'})`, display: "flex", justifyContent: "space-between", alignItems: "flex-end", pointerEvents: "none"
              }}>
                <span style={{ fontSize: 10, fontFamily: "'DM Sans',sans-serif", color: i === ai ? T.text : T.textDim, fontWeight: 700 }}>Frame {i + 1}</span>
                <span style={{ fontSize: 10, fontFamily: "'DM Sans',sans-serif", color: T.textMuted, fontWeight: 500 }}>{f.cps.length} pts</span>
              </div>
            </div>
          ))}
          <button onClick={() => fRef.current?.click()} style={{
            border: `1px dashed ${T.ruleLit}`, borderRadius: 12, padding: "20px 0", background: "transparent", cursor: "pointer",
            display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", transition: "all .2s", color: T.textMuted, fontSize: 11, fontWeight: 700, gap: 8, width: "100%"
          }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = T.blue; e.currentTarget.style.background = T.blueSoft; e.currentTarget.style.color = T.blue; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = T.ruleLit; e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = T.textMuted; }}>
            <icons.add sz={16} /> Add Frame
          </button>
          
          <div style={{ flex: 1 }} />
          
          <button onClick={clearProject} style={{
            border: `1px solid ${T.red}22`, borderRadius: 10, padding: "8px 0", background: "transparent", cursor: "pointer",
            color: T.red, fontSize: 10, fontWeight: 700, transition: "all .2s", textTransform: "uppercase", letterSpacing: 0.5, opacity: 0.6
          }}
            onMouseEnter={e => { e.currentTarget.style.background = `${T.red}11`; e.currentTarget.style.opacity = 1; }}
            onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.opacity = 0.6; }}>
            Clear Project
          </button>
        </div>

        {/* CENTER */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", background: T.bg }}>
          {/* toolbar above canvas */}
          {/* Canvas Area - Maximized vertical space */}
          <div style={{
            flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: 24, minHeight: 0, position: "relative", overflow: "hidden",
            background: mode === 'dark' ? `radial-gradient(ellipse at 50% 35%,${T.overlay} 0%,${T.bg} 75%)` : `radial-gradient(ellipse at 50% 35%,${T.raised} 0%,${T.bg} 85%)`
          }}>
          <div className={isExporting ? "project-glitter" : ""} style={{
            width: "100%", maxWidth: 1080, height: "100%", maxHeight: "100%", borderRadius: s.corner, display: "flex", alignItems: "center", justifyContent: "center", padding: isExporting ? 2 : 0, transition: "padding 0.3s"
          }}>
            <div id="export-container" style={{
              width: "100%", height: "100%", borderRadius: s.corner, overflow: "hidden",
              background: s.bg, padding: s.padding, display: "flex", alignItems: "center", justifyContent: "center",
              boxShadow: mode === 'dark' ? `0 ${s.shadowY}px ${s.shadowBlur}px rgba(0,0,0,${s.shadowOp / 100}), 0 0 0 1px rgba(255,255,255,.05)` : `0 ${s.shadowY}px ${s.shadowBlur}px rgba(0,0,0,${s.shadowOp / 250}), 0 0 0 1px rgba(0,0,0,.05)`, position: "relative"
            }}>

              {/* Standard Focus Vignette */}
              <div style={{
                position: "absolute", inset: 0, zIndex: 10, pointerEvents: "none",
                background: activeZoom > 1.1 ? `radial-gradient(circle, transparent 20%, rgba(0,0,0,${Math.min(0.8, (activeZoom - 1) * 0.4)}) 80%)` : "none",
                transition: "background .4s ease-out"
              }} />

              <div ref={cRef} onClick={onClick} style={{ width: "100%", height: "100%", position: "relative", borderRadius: s.corner, overflow: "hidden", cursor: fr ? "crosshair" : "default", background: "#000" }}>
                {fr ? (<>
                  <div style={{
                    width: "100%", height: "100%", transition: `transform ${s.zoomSpd}s cubic-bezier(.4,0,.2,1)`,
                    transform: `scale(${activeZoom})`, 
                    transformOrigin: playing && pi >= 0 ? `${fr.cps[pi].x}% ${fr.cps[pi].y}%` : eCp ? `${fr.cps.find(c => c.id === eCp)?.x}% ${fr.cps.find(c => c.id === eCp)?.y}%` : "center",
                    position: "relative", overflow: "hidden", borderRadius: s.corner
                  }}>
                <img id="main-render-img" src={fr.src} alt="" 
                      style={{ 
                        width: "100%", height: "100%", objectFit: "cover", pointerEvents: "none", display: "block",
                        transition: fxActive ? 'none' : `filter 0.3s ease`,
                        filter: (() => {
                          if (!fxActive) return "none";
                          const p = fxP;
                          const sAnim = fxHold ? 1 + Math.sin(t / 400) * 0.1 : Math.sin(p * Math.PI);
                          switch(fxActive) {
                            case "vertigo": return `contrast(${1+sAnim*0.2}) saturate(${1+sAnim*0.3})`;
                            case "bloom": return `brightness(${1+sAnim*0.8}) blur(${sAnim*4}px)`;
                            case "bokeh": return `blur(${sAnim*10}px)`;
                            case "noir": return `grayscale(1) brightness(${1-sAnim*0.5})`;
                            case "glitch": return fxHold ? `hue-rotate(${t / 20 % 360}deg) contrast(1.2)` : `hue-rotate(${p*180}deg) contrast(1.5)`;
                            case "crt": return `sepia(0.5) hue-rotate(-30deg) contrast(1.2)`;
                            case "mercury": return `invert(${sAnim*0.1}) saturate(2) contrast(1.5)`;
                            case "vapor": return `hue-rotate(${fxHold ? t / 10 % 360 : p*360}deg) saturate(1.5)`;
                            case "xray": return `invert(${fxHold ? 0.8 : sAnim}) grayscale(1) brightness(1.5)`;
                            case "prism": return `hue-rotate(${p*90}deg) blur(${sAnim*2}px)`;
                            default: return "none";
                          }
                        })(),
                        transform: fxActive === "vertigo" ? `scale(${1 + (fxHold ? 1.1 + Math.sin(t / 600) * 0.05 : Math.sin(fxP * Math.PI) * 0.15)})` : "none",
                      }} 
                    />
                    
                    {/* Theme-specific Overlays */}
                    {fxActive === "scan" && (
                      <div style={{ position: "absolute", inset: 0, zIndex: 6, background: `linear-gradient(to bottom, transparent, ${T.blue} 50%, transparent)`, opacity: fxHold ? 0.2 + Math.sin(t / 300) * 0.1 : Math.sin(fxP * Math.PI) * 0.4, animation: "scanline 1s linear infinite" }} />
                    )}
                    {(fxActive === "data" || fxActive === "neural") && (
                      <div style={{ position: "absolute", inset: 0, zIndex: 6, opacity: fxHold ? 0.15 : Math.sin(fxP * Math.PI) * 0.3, pointerEvents: "none", backgroundImage: "radial-gradient(circle, #fff 1px, transparent 1px)", backgroundSize: "20px 20px", transform: `scale(${1 + (fxHold ? 0.5 + Math.sin(t / 1000) * 0.05 : fxP * 0.5)})` }} />
                    )}
                    {fxActive === "stargate" && (
                      <div style={{ position: "absolute", inset: 0, zIndex: 6, background: `radial-gradient(circle, transparent, ${T.blue})`, opacity: fxHold ? 0.3 : Math.sin(fxP * Math.PI) * 0.5, transform: `rotate(${fxHold ? t / 20 : fxP * 360}deg)` }} />
                    )}
                    
                    {/* Premium Light Beam Overlays */}
                    {s.showBeams && (() => {
                      const theme = BORDER_THEMES[s.borderThemeIdx];
                      const intensity = s.beamIntensity / 100;
                      const c = theme.color.replace('hsl', 'hsla').replace(')', `,${0.12 * intensity})`);
                      
                      return (<>
                        <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: "15%", background: `linear-gradient(to bottom, ${c}, transparent)`, pointerEvents: "none", zIndex: 5 }} />
                        <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: "15%", background: `linear-gradient(to top, ${c}, transparent)`, pointerEvents: "none", zIndex: 5 }} />
                        <div style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: "10%", background: `linear-gradient(to right, ${c}, transparent)`, pointerEvents: "none", zIndex: 5 }} />
                        <div style={{ position: "absolute", top: 0, bottom: 0, right: 0, width: "10%", background: `linear-gradient(to left, ${c}, transparent)`, pointerEvents: "none", zIndex: 5 }} />
                      </>);
                    })()}

                    {/* checkpoints */}
                    {fr.cps.map(cp => {
                      const isP = pi >= 0 && fr.cps[pi]?.id === cp.id, isE = eCp === cp.id, isH = hCp === cp.id;
                      if (playing && !s.stepGuide) return null;
                      // Clamp checkpoints slightly away from extreme edges to prevent "getting into frame" issues
                      const cx = Math.max(2, Math.min(98, cp.x));
                      const cy = Math.max(2, Math.min(98, cp.y));
                      return (<div key={cp.id} onClick={e => { e.stopPropagation(); setECp(cp.id); }} onMouseEnter={() => setHCp(cp.id)} onMouseLeave={() => setHCp(null)}
                        style={{ position: "absolute", left: `${cx}%`, top: `${cy}%`, transform: "translate(-50%,-50%)", transition: "all .25s cubic-bezier(.4,0,.2,1)", zIndex: isE ? 10 : 5, cursor: "pointer" }}>
                        {s.stepGuide ? (<div style={{
                          width: isP ? 34 : 28, height: isP ? 34 : 28, borderRadius: "50%", background: isP ? T.red : isE ? T.blue : s.guideColor, color: "#fff",
                          fontSize: 11, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center",
                          boxShadow: isP ? `0 0 0 3px ${T.redGlow}, 0 4px 14px rgba(0,0,0,.5)` : isE ? `0 0 0 3px ${T.blueSoft}` : `0 2px 8px ${s.guideColor}66`,
                          transition: "all .25s", fontFamily: "'JetBrains Mono',monospace"
                        }}>{cp.n}</div>
                        ) : (<div style={{
                          width: isE ? 11 : isH ? 9 : 6, height: isE ? 11 : isH ? 9 : 6, borderRadius: "50%", background: isE ? T.blue : T.textMuted,
                          boxShadow: isE ? `0 0 0 3px ${T.blueSoft}` : "none", transition: "all .2s", animation: !isE ? "dot 2.5s ease-in-out infinite" : "none"
                        }} />)}
                        {(isE || isH) && !playing && (<div onClick={e => { e.stopPropagation(); cpDel(cp.id); }}
                          style={{
                            position: "absolute", top: s.stepGuide ? -4 : -7, right: s.stepGuide ? -4 : -7, width: 14, height: 14, borderRadius: "50%",
                            background: T.elevated, border: `1px solid ${T.rule}`, color: T.textDim, fontSize: 8.5, fontWeight: 700,
                            display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer"
                          }}>×</div>)}
                      </div>);
                    })}

                    {/* cursor and effects inside zoom layer for tracking */}
                    {playing && pi >= 0 && fr.cps[pi] && (<>
                      <div className={s.clickAnim ? "hit-motion" : ""}
                        style={{
                          position: "absolute", left: `${fr.cps[pi].x}%`, top: `${fr.cps[pi].y}%`,
                          transition: `all ${s.zoomSpd}s cubic-bezier(.34,1.56,.64,1)`, zIndex: 20, pointerEvents: "none",
                          filter: s.cursorShadow ? "drop-shadow(0 4px 8px rgba(0,0,0,.3))" : "none",
                          display: "flex", flexDirection: "column", alignItems: "flex-start"
                        }}>
                        <div key={pi} className={s.clickAnim ? "hit-click" : ""}
                          style={{ position: "relative" }}>
                          <CursorSvg shape={ALL_CURSORS[s.cursorIdx].shape} color={ALL_CURSORS[s.cursorIdx].color} size={24 * (s.cursorSz / 100)} type={ALL_CURSORS[s.cursorIdx].type} glow={ALL_CURSORS[s.cursorIdx].glow} glowOp={s.cursorGlowOp / 100} />
                          {s.showLabel && (
                            <div style={{
                              position: "absolute", top: 18 * (s.cursorSz/100), left: 10 * (s.cursorSz/100), background: ALL_CURSORS[s.cursorIdx].color, color: "white", padding: "3px 8px", borderRadius: "2px 8px 8px 8px",
                              fontSize: Math.max(9, 11 * (s.cursorSz/100)), fontWeight: 700, whiteSpace: "nowrap", boxShadow: "0 4px 12px rgba(0,0,0,.25)", border: "1.5px solid white", pointerEvents: "none"
                            }}>
                              {s.labelText || ALL_CURSORS[s.cursorIdx].name}
                            </div>
                          )}
                        </div>
                      </div>
                      {/* effect rendering exactly at the spot */}
                      {s.clickAnim && (
                        <div key={`fx-${pi}`} className={`fx-spot fx-${EFFECTS[s.effectIdx].type}`}
                          style={{
                            left: `${fr.cps[pi].x}%`, top: `${fr.cps[pi].y}%`,
                            "--c": ALL_CURSORS[s.cursorIdx].color, "--d": `${s.dur * EFFECTS[s.effectIdx].intensity}s`,
                            transform: `translate(-50%, -50%) scale(${EFFECTS[s.effectIdx].scale})`
                          }} />
                      )}
                    </>)}
                  </div>
                  {s.watermark && <div style={{ position: "absolute", bottom: 5, right: 9, color: "rgba(255,255,255,.2)", fontSize: 9.5, fontWeight: 500, fontFamily: "'JetBrains Mono',monospace" }}>{s.watermark}</div>}
                </>) : (
                  <div onClick={e => { e.stopPropagation(); fRef.current?.click(); }}
                    style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 20, cursor: "pointer", background: T.surface, transition: "all .2s" }}
                    onMouseEnter={e => e.currentTarget.style.background = T.overlay} onMouseLeave={e => e.currentTarget.style.background = T.surface}>
                    <div style={{ width: 56, height: 56, borderRadius: 16, border: `2px dashed ${T.ruleLit}`, display: "flex", alignItems: "center", justifyContent: "center", background: T.raised, color: T.textMuted }}>
                      <icons.upl sz={24} />
                    </div>
                    <div style={{ textAlign: "center" }}>
                      <div style={{ fontSize: 15, fontWeight: 700, color: T.text }}>Upload Screenshots</div>
                      <div style={{ fontSize: 12, color: T.textMuted, marginTop: 6, fontFamily: "'DM Sans',sans-serif" }}>Drag & drop files or click to browse</div>
                    </div>
                  </div>
                )}
              </div>
              {/* Overlay Captions - Moved to Canvas Bottom for max visibility */}
              {playing && s.showCap && pi >= 0 && fr && fr.cps[pi]?.text && (
                <div key={`c-${pi}`} style={{
                  position: "absolute", bottom: 32, left: "50%", transform: "translateX(-50%)",
                  background: "rgba(7,7,10,.85)", backdropFilter: "blur(20px)", WebkitBackdropFilter: "blur(20px)",
                  color: "#fff", padding: "12px 32px", borderRadius: 16, fontSize: s.capSize, fontWeight: 600, maxWidth: "75%", textAlign: "center",
                  lineHeight: 1.4, animation: "capIn .4s cubic-bezier(.17,.89,.32,1.28)", whiteSpace: "pre-wrap", border: "1px solid rgba(255,255,255,.12)",
                  fontFamily: CAPTION_FONTS.find(f => f.name === s.capFont)?.family || "'DM Sans', sans-serif", zIndex: 5000, pointerEvents: "none",
                  boxShadow: "0 20px 50px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.05)"
                }}>
                  {fr.cps[pi].text}
                </div>
              )}
            </div>
          </div>
        </div>

        <div style={{ padding: "0 0 12px", display: "flex", flexDirection: "column", gap: 8, flexShrink: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <button onClick={playing ? halt : go} disabled={!fr || fr?.cps.length === 0}
                style={{
                  width: 36, height: 36, borderRadius: 10, background: playing ? T.red : T.blue, border: "none", cursor: "pointer",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  boxShadow: playing ? `0 2px 16px ${T.redGlow}, inset 0 1px 0 rgba(255,255,255,.12)` : `0 2px 16px ${T.blueSoft}, inset 0 1px 0 rgba(255,255,255,.12)`,
                  opacity: (!fr || fr?.cps.length === 0) ? 0.25 : 1, transition: "all .2s", flexShrink: 0
                }}
                onMouseEnter={e => { if (fr?.cps.length > 0) e.currentTarget.style.transform = "scale(1.06)"; }}
                onMouseLeave={e => e.currentTarget.style.transform = "none"}>
                {playing ? <icons.pau sz={13} c="#fff" /> : <icons.ply sz={13} c="#fff" />}
              </button>
              <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 2, minWidth: 0 }}>
                {fr && fr.cps.length > 0 ? fr.cps.map((cp, i) => (
                  <div key={cp.id} onClick={() => setECp(cp.id)}
                    style={{
                      flex: 1, height: 28, borderRadius: 7, background: pi === i ? T.blue : eCp === cp.id ? T.overlay : T.raised,
                      border: `1px solid ${pi === i ? T.blue : eCp === cp.id ? T.ruleLit : T.rule}`,
                      display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10.5, fontWeight: 600,
                      color: pi === i ? "#fff" : eCp === cp.id ? T.text : T.textMuted, cursor: "pointer", transition: "all .2s",
                      fontFamily: "'DM Sans',monospace", minWidth: 0, letterSpacing: .2
                    }}
                    onMouseEnter={e => { if (pi !== i) e.currentTarget.style.background = T.overlay; }}
                    onMouseLeave={e => { if (pi !== i && eCp !== cp.id) e.currentTarget.style.background = T.raised; }}>{cp.n}</div>
                )) : <div style={{ flex: 1, height: 28, borderRadius: 7, background: T.raised, border: `1px solid ${T.rule}` }} />}
              </div>
              <span style={{ fontSize: 10.5, color: T.textMuted, fontFamily: "'JetBrains Mono',monospace", flexShrink: 0, minWidth: 38, textAlign: "right", letterSpacing: .2 }}>
                {fr ? (fr.cps.length * s.dur).toFixed(1) : "0.0"}s</span>
            </div>
            {/* caption box */}
            <div style={{ background: `${T.raised}dd`, backdropFilter: "blur(10px)", borderRadius: 11, border: `1px solid ${T.rule}`, padding: 14, minHeight: 52 }}>
              {eCp && fr ? (() => {
                const cp = fr.cps.find(c => c.id === eCp); if (!cp) return null; return (
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <div style={{
                        width: 20, height: 20, borderRadius: 6, background: T.blue, color: "#fff", fontSize: 9.5, fontWeight: 700,
                        display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'JetBrains Mono',monospace", flexShrink: 0
                      }}>{cp.n}</div>
                      <span style={{ fontSize: 11.5, color: T.textMuted, marginRight: "auto" }}>Checkpoint {cp.n}</span>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div style={{ display: "flex", gap: 6 }}>
                          {["Click on", "Click this", "Select this"].map(tmpl => (
                            <div key={tmpl} onClick={() => {
                              if (s.bulk) {
                                setF(p => {
                                  const u = [...p];
                                  u[ai] = { ...u[ai], cps: u[ai].cps.map(c => ({ ...c, text: c.text ? `${tmpl} ${c.text}` : tmpl })) };
                                  return u;
                                });
                              } else {
                                cpTxt(eCp, cp.text ? `${tmpl} ${cp.text}` : tmpl);
                              }
                            }}
                              style={{
                                padding: "4px 10px", borderRadius: 12, background: T.base, border: `1px solid ${T.rule}`,
                                color: T.textDim, fontSize: 10, fontWeight: 700, cursor: "pointer", transition: "all .2s"
                              }}
                              onMouseEnter={e => { e.currentTarget.style.borderColor = T.blue; e.currentTarget.style.color = T.blue; e.currentTarget.style.background = T.blueSoft; }}
                              onMouseLeave={e => { e.currentTarget.style.borderColor = T.rule; e.currentTarget.style.color = T.textDim; e.currentTarget.style.background = T.base; }}>{tmpl}</div>
                          ))}
                        </div>
                        <div style={{ width: 1, height: 14, background: T.rule }} />
                        <button onClick={toggleSTT} 
                          style={{ 
                            width: 32, height: 32, borderRadius: 10, background: listening ? T.redGlow : T.base, 
                            border: `1px solid ${listening ? T.red : T.rule}`, color: listening ? T.red : T.textMuted,
                            cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: "all .3s",
                            animation: listening ? "pulseRed 1.5s infinite" : "none", flexShrink: 0
                          }}
                          onMouseEnter={e => { if(!listening) e.currentTarget.style.color = T.text; }}
                          onMouseLeave={e => { if(!listening) e.currentTarget.style.color = T.textMuted; }}>
                          <icons.mic sz={16} c="currentColor" f={listening ? T.red : "none"} />
                        </button>
                        <div style={{ width: 1, height: 14, background: T.rule }} />
                        <div style={{ display: "flex", alignItems: "center", gap: 6, cursor: "pointer" }} onClick={() => up("bulk", !s.bulk)}>
                          <span style={{ fontSize: 10, fontWeight: 800, color: s.bulk ? T.blue : T.textMuted, textTransform: "uppercase", letterSpacing: 0.5 }}>Bulk</span>
                          <div style={{
                            width: 32, height: 18, borderRadius: 10, background: s.bulk ? T.blue : T.overlay,
                            border: `1px solid ${s.bulk ? T.blue : T.rule}`, transition: "all .2s", display: "flex", alignItems: "center", padding: 2
                          }}>
                            <div style={{ width: 12, height: 12, borderRadius: "50%", background: "#fff", transform: s.bulk ? "translateX(14px)" : "translateX(0)", transition: "all .2s" }} />
                          </div>
                        </div>
                      </div>
                    </div>
                    <textarea value={cp.text} onChange={e => cpTxt(eCp, e.target.value)} placeholder="What happens at this step..." rows={2}
                      style={{
                        width: "100%", background: T.base, color: T.text, border: `1px solid ${T.rule}`, borderRadius: 9, padding: "9px 12px", fontSize: 13, lineHeight: 1.5,
                        resize: "none", outline: "none", fontFamily: "'DM Sans',sans-serif", transition: "border-color .2s"
                      }}
                      onFocus={e => e.target.style.borderColor = T.blue} onBlur={e => e.target.style.borderColor = T.rule} />
                  </div>);
              })() : (
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", minHeight: 24, color: T.textMuted, fontSize: 12.5 }}>
                  <div style={{ fontSize: 11, color: T.textDim, textAlign: "center", padding: "0 20px" }}>
                    {fr ? fr.cps.length > 0 ? "Select a checkpoint to manage its zoom and caption" : "Click on the screenshot to place checkpoints" : "Upload a screenshot to get started"}
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Controls */}
          </div>
        </div>

        {/* RIGHT: settings */}
        <div style={{ display: "flex", flexShrink: 0 }}>
          <div style={{
            width: 260, borderLeft: `1px solid ${T.rule}`, background: `${T.raised}cc`, backdropFilter: "blur(20px)",
            display: "flex", flexDirection: "column"
          }}>
            <div style={{ padding: "16px 16px 12px", borderBottom: `1px solid ${T.rule}` }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: T.text, letterSpacing: .3, textTransform: "uppercase" }}>{({ img: "Layout", snd: "Audio", ptr: "Cursor", fx: "Effects", txt: "Text" })[tab]}</span>
            </div>
            <div style={{ flex: 1, overflowY: "auto", padding: "2px 0" }}>{P[tab]}</div>
            <div style={{ padding: "10px 12px", borderTop: `1px solid ${T.rule}` }}>
              <button onClick={() => { setF([]); setAi(0); setS(DEF); setECp(null); synRef.current.stop(); if (audioElRef.current) audioElRef.current.pause(); setMOn(false); }}
                style={{
                  width: "100%", background: T.surface, color: T.textMuted, border: `1px solid ${T.rule}`, borderRadius: 10, padding: "8px 0", fontSize: 11.5, fontWeight: 600,
                  cursor: "pointer", fontFamily: "inherit", transition: "all .15s", letterSpacing: -.1
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = T.ruleLit; e.currentTarget.style.color = T.text; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = T.rule; e.currentTarget.style.color = T.textMuted; }}>Reset project</button>
            </div>
          </div>
          <div style={{
            width: 56, background: T.base, borderLeft: `1px solid ${T.rule}`,
            display: "flex", flexDirection: "column", alignItems: "center", paddingTop: 8, gap: 2
          }}>
            {[{ id: "img", ic: icons.img, lb: "Layout" }, { id: "snd", ic: icons.snd, lb: "Audio" }, { id: "ptr", ic: icons.ptr, lb: "Cursor" }, { id: "fx", ic: icons.fx, lb: "Effects" }, { id: "txt", ic: icons.txt, lb: "Text" }].map(t => (
              <button key={t.id} onClick={() => setTab(t.id)} style={{
                width: 48, padding: "10px 0 8px", borderRadius: 10, border: "none", cursor: "pointer",
                background: tab === t.id ? T.surface : "transparent", display: "flex", flexDirection: "column", alignItems: "center", gap: 4,
                transition: "all .15s", position: "relative"
              }}
                onMouseEnter={e => { if (tab !== t.id) e.currentTarget.style.background = T.surface; }}
                onMouseLeave={e => { if (tab !== t.id) e.currentTarget.style.background = "transparent"; }}>
                <t.ic sz={18} c={tab === t.id ? T.blue : T.textMuted} />
                <span style={{ fontSize: 8.5, fontWeight: 600, color: tab === t.id ? T.blue : T.textMuted, letterSpacing: .3 }}>{t.lb}</span>
                {(t.id === "snd" && s.track !== "none") && <div style={{ position: "absolute", top: 4, right: 8, width: 4, height: 4, borderRadius: "50%", background: mOn ? T.blue : T.textMuted }} />}
              </button>
            ))}
          </div>
        </div>
      </div>
      {/* HIDDEN RECORDER CANVAS */}
      <canvas ref={exportCanvasRef} width={exportRes === "4K" ? 3840 : exportRes === "1080p" ? 1920 : exportRes === "480p" ? 854 : 1280} height={exportRes === "4K" ? 2160 : exportRes === "1080p" ? 1080 : exportRes === "480p" ? 480 : 720} style={{ position: "fixed", top: -9999, left: -9999, pointerEvents: "none" }} />

      {/* FFmpeg WASM Monitor System (Fireship Style) */}
      {isExporting && conversionStage === "converting" && (
        <div style={{
          position: "fixed", inset: 0, background: "rgba(0,0,0,0.85)", backdropFilter: "blur(12px)",
          zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: 40
        }}>
          <div style={{ width: "100%", maxWidth: 640, background: "#0c0d10", borderRadius: 20, border: "1px solid rgba(255,255,255,0.1)", overflow: "hidden", boxShadow: "0 30px 60px rgba(0,0,0,0.5)" }}>
            <div style={{ background: "#1a1b22", padding: "12px 20px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", gap: 6 }}>
                <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#ff5f56" }} />
                <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#ffbd2e" }} />
                <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#27c93f" }} />
              </div>
              <div style={{ fontSize: 11, fontWeight: 700, opacity: 0.5, letterSpacing: 1 }}>FFMPEG_WASM_V0.12</div>
              <div />
            </div>
            <div style={{ padding: 30 }}>
              <div style={{ marginBottom: 20 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: "#fff" }}>Converting to {exportFormat.toUpperCase()}...</span>
                  <span style={{ fontSize: 12, fontWeight: 700, color: T.blue }}>{ffmpegProgress}%</span>
                </div>
                <div style={{ height: 6, background: "rgba(255,255,255,0.05)", borderRadius: 3, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${ffmpegProgress}%`, background: T.blue, transition: "width 0.3s ease" }} />
                </div>
              </div>
              <div style={{ height: 200, background: "#050608", borderRadius: 12, padding: 16, border: "1px solid rgba(255,255,255,0.05)", display: "flex", flexDirection: "column", gap: 6, overflow: "hidden" }}>
                {ffmpegLogs.map((log, i) => (
                  <div key={i} style={{ fontSize: 10, fontFamily: "'JetBrains Mono', monospace", color: i === ffmpegLogs.length - 1 ? T.blue : "rgba(255,255,255,0.4)", textIndent: -8, paddingLeft: 8 }}>
                    <span style={{ opacity: 0.3 }}>$</span> {log}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ═══════ PRIMITIVES ═══════ */
function Sec({ t, children, T }) {
  return (<div style={{ margin: "8px 12px", padding: "16px", background: T.surface, borderRadius: 14, border: `1px solid ${T.rule}` }}>
    <div style={{ fontSize: 10, fontWeight: 700, color: T.textMuted, textTransform: "uppercase", letterSpacing: 1.2, marginBottom: 16 }}>{t}</div>
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>{children}</div>
  </div>);
}

function Sl({ l, v, mn, mx, st = 1, u, o, T }) {
  return (<div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <span style={{ fontSize: 12, fontWeight: 500, color: T.textDim }}>{l}</span>
    </div>
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <input type="range" min={mn} max={mx} step={st} value={v} onChange={e => o(Number(e.target.value))}
        style={{ flex: 1, height: 36, appearance: "none", background: "transparent", borderRadius: 18, outline: "none", cursor: "pointer" }} />
      <span style={{ fontSize: 12, fontWeight: 600, color: T.textDim, minWidth: 40, textAlign: "right", fontFamily: "'DM Sans',sans-serif" }}>{st < 1 ? v.toFixed(1) : v}{u}</span>
    </div>
  </div>);
}

function Tg({ l, v, o, T }) {
  return (<div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "4px 0" }}>
    <span style={{ fontSize: 12, fontWeight: 500, color: T.textDim }}>{l}</span>
    <div onClick={() => o(!v)} style={{
      width: 40, height: 22, borderRadius: 12, cursor: "pointer", background: v ? T.blue : T.overlay,
      border: `1px solid ${v ? T.blue : T.rule}`, transition: "all .25s cubic-bezier(.4,0,.2,1)", display: "flex", alignItems: "center", padding: 2, flexShrink: 0,
      boxShadow: v ? `0 0 12px ${T.blueSoft}` : "inset 0 1px 3px rgba(0,0,0,0.15)"
    }}>
      <div style={{
        width: 16, height: 16, borderRadius: "50%", background: "#fff", transition: "all .25s cubic-bezier(0.4, 0, 0.2, 1)",
        transform: v ? "translateX(18px)" : "translateX(0)", boxShadow: "0 1px 4px rgba(0,0,0,0.2)"
      }} />
    </div>
  </div>);
}

function Sw({ bg, on, oc, T }) {
  return (<div onClick={oc} style={{
    width: "100%", aspectRatio: "1", borderRadius: 10, background: bg, cursor: "pointer",
    border: `2.5px solid ${on ? T.blue : "transparent"}`, boxShadow: on ? `0 0 0 2px ${T.blueSoft}, 0 4px 12px ${T.blueSoft}` : "0 2px 6px rgba(0,0,0,0.15)", transition: "all .2s"
  }}
    onMouseEnter={e => { if (!on) e.currentTarget.style.transform = "scale(1.12)"; }}
    onMouseLeave={e => e.currentTarget.style.transform = "none"} />);
}

