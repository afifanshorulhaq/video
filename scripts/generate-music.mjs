#!/usr/bin/env node
/**
 * Generator musik relaksasi prosedural (tanpa sample, 100% original).
 *
 * Mensintesis pad ambient + piano/bel lembut + suara alam (hujan / ombak)
 * + reverb, lalu di-encode ke AAC lewat ffmpeg bawaan Remotion.
 * Hasil setiap seed berbeda, jadi aman dari klaim Content ID.
 *
 * Contoh:
 *   node scripts/generate-music.mjs --preset deep-sleep --minutes 60
 *   node scripts/generate-music.mjs --preset rain-night --minutes 60 --seed 7 --tuning 432
 *   node scripts/generate-music.mjs --minutes 1          # preview cepat
 */
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// ---------------------------------------------------------------- CLI args
const argv = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  if (i === -1) return fallback;
  const v = argv[i + 1];
  return v === undefined || v.startsWith("--") ? true : v;
};

const PRESETS = {
  "deep-sleep": {
    label: "Deep Sleep",
    root: 50, // D3
    chordSeconds: 22,
    padGain: 0.42,
    padBrightness: 0.06,
    pluckRate: 0.07, // not per detik
    pluckGain: 0.13,
    phraseChance: 0.15,
    bowlEvery: 0,
    rainGain: 0.05,
    oceanGain: 0,
    droneGain: 0.16,
    reverbMix: 0.5,
  },
  "calm-piano": {
    label: "Calm Piano",
    root: 48, // C3
    chordSeconds: 16,
    padGain: 0.26,
    padBrightness: 0.09,
    pluckRate: 0.32,
    pluckGain: 0.2,
    phraseChance: 0.45,
    bowlEvery: 0,
    rainGain: 0.025,
    oceanGain: 0,
    droneGain: 0.1,
    reverbMix: 0.42,
  },
  "rain-night": {
    label: "Rain Night",
    root: 45, // A2
    chordSeconds: 20,
    padGain: 0.3,
    padBrightness: 0.07,
    pluckRate: 0.14,
    pluckGain: 0.15,
    phraseChance: 0.3,
    bowlEvery: 0,
    rainGain: 0.17,
    oceanGain: 0,
    droneGain: 0.12,
    reverbMix: 0.45,
  },
  "ocean-meditation": {
    label: "Ocean Meditation",
    root: 47, // B2
    chordSeconds: 26,
    padGain: 0.32,
    padBrightness: 0.06,
    pluckRate: 0.05,
    pluckGain: 0.11,
    phraseChance: 0.1,
    bowlEvery: 42, // singing bowl kira-kira tiap 42 detik
    rainGain: 0,
    oceanGain: 0.14,
    droneGain: 0.18,
    reverbMix: 0.55,
  },
};

const presetName = String(arg("preset", "deep-sleep"));
const P = PRESETS[presetName];
if (!P) {
  console.error(
    `Preset "${presetName}" tidak ada. Pilihan: ${Object.keys(PRESETS).join(", ")}`,
  );
  process.exit(1);
}
const MINUTES = Number(arg("minutes", 60));
const SEED = Number(arg("seed", Math.floor(Math.random() * 1e9)));
const TUNING = Number(arg("tuning", 440)); // 440 atau 432
const FORMAT = String(arg("format", "m4a")); // m4a | mp3 | wav
const OUT = path.resolve(ROOT, String(arg("out", `public/music.${FORMAT}`)));

const SR = 44100;
const TOTAL = Math.round(MINUTES * 60 * SR);
const FADE_IN = 6 * SR;
const FADE_OUT = Math.min(15 * SR, Math.floor(TOTAL / 4));
const CTRL = 64; // control-rate block

// ---------------------------------------------------------------- utils
function mulberry32(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(SEED);
const rand = (a, b) => a + (b - a) * rnd();
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const mtof = (m) => TUNING * Math.pow(2, (m - 69) / 12);

const TABLE_SIZE = 8192;
const MASK = TABLE_SIZE - 1;
const SINE = new Float32Array(TABLE_SIZE + 1);
const SOFT = new Float32Array(TABLE_SIZE + 1); // sine + harmonik lembut (pad)
for (let i = 0; i <= TABLE_SIZE; i++) {
  const x = (i / TABLE_SIZE) * Math.PI * 2;
  SINE[i] = Math.sin(x);
  SOFT[i] =
    (Math.sin(x) +
      0.28 * Math.sin(2 * x) +
      0.1 * Math.sin(3 * x) +
      0.04 * Math.sin(5 * x)) /
    1.3;
}
// phase in [0,1)
const lookup = (table, phase) => {
  const p = phase * TABLE_SIZE;
  const i = p | 0;
  const f = p - i;
  return table[i & MASK] + (table[(i & MASK) + 1] - table[i & MASK]) * f;
};

// ---------------------------------------------------------------- harmony
// Voicing chord dalam semitone relatif ke root (tangga nada mayor).
const CHORDS = {
  I: [0, 7, 11, 16],
  ii: [-10, 5, 9, 12],
  iii: [-8, 4, 7, 11],
  IV: [-7, 4, 9, 12],
  V: [-5, 2, 7, 14],
  vi: [-3, 4, 7, 12],
};
const PROGRESSIONS = [
  ["I", "vi", "IV", "V"],
  ["I", "IV", "vi", "V"],
  ["vi", "IV", "I", "V"],
  ["I", "iii", "IV", "IV"],
  ["IV", "I", "V", "vi"],
  ["I", "V", "vi", "IV"],
  ["ii", "V", "I", "I"],
  ["I", "IV", "I", "V"],
];
const PENTA = [0, 2, 4, 7, 9];

const chordSamples = Math.round(P.chordSeconds * SR);
const crossSamples = Math.round(Math.min(8, P.chordSeconds * 0.4) * SR);
const nSlots = Math.ceil(TOTAL / chordSamples) + 2;
const slots = [];
{
  let prog = PROGRESSIONS[0];
  for (let k = 0; k < nSlots; k++) {
    if (k % 4 === 0) prog = pick(PROGRESSIONS);
    const name = prog[k % 4];
    // sedikit variasi oktaf pada nada teratas supaya tidak monoton
    const notes = CHORDS[name].map((n, idx) =>
      idx === 3 && rnd() < 0.3 ? n + 12 : n,
    );
    slots.push({ name, notes: notes.map((n) => P.root + n) });
  }
}

// ---------------------------------------------------------------- pad layers
// Dua layer bergantian (slot genap / ganjil) supaya crossfade antar chord mulus.
function makeLayer() {
  return {
    voices: Array.from({ length: 4 }, (_, i) => ({
      phases: [rnd(), rnd()],
      incs: [0, 0],
      pan: i % 2 === 0 ? 0.35 : 0.65,
    })),
    slot: -1,
  };
}
const layers = [makeLayer(), makeLayer()];

function layerEnv(k, t) {
  // slot k aktif dari k*C sampai (k+1)*C + X
  const start = k * chordSamples;
  const end = (k + 1) * chordSamples;
  if (t < start || t >= end + crossSamples) return 0;
  if (t < start + crossSamples) {
    const x = (t - start) / crossSamples;
    return k === 0 ? 1 : 0.5 - 0.5 * Math.cos(Math.PI * x);
  }
  if (t >= end) {
    const x = (t - end) / crossSamples;
    return 0.5 + 0.5 * Math.cos(Math.PI * x);
  }
  return 1;
}

// ---------------------------------------------------------------- plucks / bells
const plucks = []; // active voices
function addPluck(midi, amp, decaySec, pan, startDelay = 0) {
  const f = mtof(midi);
  plucks.push({
    phase: [0, 0, 0],
    inc: [f / SR, (2 * f * 1.0007) / SR, (3 * f * 0.9994) / SR],
    amp: [amp, amp * 0.38, amp * 0.14],
    dec: [
      Math.exp(-1 / (decaySec * SR)),
      Math.exp(-1 / (decaySec * 0.45 * SR)),
      Math.exp(-1 / (decaySec * 0.22 * SR)),
    ],
    att: 0,
    attInc: 1 / (0.006 * SR),
    pan,
    delay: startDelay,
  });
}
function addBowl(midi, amp) {
  const f = mtof(midi);
  // parsial tidak harmonis khas singing bowl + beating pelan
  plucks.push({
    phase: [0, 0, 0, 0],
    inc: [f / SR, (f * 1.004) / SR, (f * 2.71) / SR, (f * 5.15) / SR],
    amp: [amp * 0.6, amp * 0.5, amp * 0.3, amp * 0.1],
    dec: [
      Math.exp(-1 / (14 * SR)),
      Math.exp(-1 / (13 * SR)),
      Math.exp(-1 / (7 * SR)),
      Math.exp(-1 / (3 * SR)),
    ],
    att: 0,
    attInc: 1 / (0.08 * SR),
    pan: rand(0.35, 0.65),
    delay: 0,
  });
}

let nextPluck = Math.round(rand(4, 10) * SR);
let nextBowl = P.bowlEvery ? Math.round(rand(8, 15) * SR) : Infinity;

function scheduleEvents(t) {
  const slot = slots[Math.floor(t / chordSamples)];
  if (t >= nextPluck) {
    if (rnd() < P.phraseChance) {
      // frase melodi pendek 3-5 nada di pentatonik
      const len = 3 + Math.floor(rnd() * 3);
      let deg = Math.floor(rnd() * PENTA.length);
      let oct = 12 + (rnd() < 0.5 ? 0 : 12);
      let delay = 0;
      for (let i = 0; i < len; i++) {
        const midi = P.root + oct + PENTA[deg];
        addPluck(
          midi,
          P.pluckGain * rand(0.6, 1),
          rand(2.5, 4.5),
          rand(0.3, 0.7),
          delay,
        );
        delay += Math.round(rand(0.45, 1.1) * SR);
        deg += pick([-1, 1, 1, 2, -2]);
        if (deg < 0) {
          deg += PENTA.length;
          oct -= 12;
        }
        if (deg >= PENTA.length) {
          deg -= PENTA.length;
          oct += 12;
        }
        oct = Math.max(12, Math.min(24, oct));
      }
    } else {
      // satu nada dari chord yang sedang berbunyi (selalu konsonan)
      const base = pick(slot.notes);
      const midi = base + pick([12, 12, 24]);
      addPluck(midi, P.pluckGain * rand(0.5, 1), rand(3, 6), rand(0.25, 0.75));
      if (rnd() < 0.25) {
        addPluck(
          midi - 12,
          P.pluckGain * 0.5,
          rand(4, 7),
          0.5,
          Math.round(0.02 * SR),
        );
      }
    }
    // Poisson interval
    const mean = 1 / P.pluckRate;
    nextPluck = t + Math.round(Math.max(0.6, -Math.log(1 - rnd()) * mean) * SR);
  }
  if (t >= nextBowl) {
    addBowl(P.root + pick([0, 7, 12]), 0.16);
    nextBowl = t + Math.round(P.bowlEvery * rand(0.7, 1.3) * SR);
  }
}

// ---------------------------------------------------------------- nature noise
const noise = {
  bL: 0,
  bR: 0, // brown
  lp1L: 0,
  lp1R: 0,
  lp2L: 0,
  lp2R: 0, // rain bandpass
  oLpL: 0,
  oLpR: 0, // ocean lowpass
};
let wave = { start: 0, len: 10 * SR, peak: 1 };
function waveEnv(t) {
  let x = (t - wave.start) / wave.len;
  if (x >= 1) {
    wave = { start: t, len: Math.round(rand(7, 13) * SR), peak: rand(0.55, 1) };
    x = 0;
  }
  // naik cepat, surut pelan
  const e =
    x < 0.35
      ? Math.sin((x / 0.35) * Math.PI * 0.5)
      : Math.pow(1 - (x - 0.35) / 0.65, 1.6);
  return 0.18 + 0.82 * e * wave.peak;
}

// ---------------------------------------------------------------- reverb (Freeverb)
function makeReverb(spread) {
  const combT = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617].map(
    (n) => n + spread,
  );
  const apT = [556, 441, 341, 225].map((n) => n + spread);
  return {
    combs: combT.map((n) => ({ buf: new Float32Array(n), i: 0, store: 0 })),
    aps: apT.map((n) => ({ buf: new Float32Array(n), i: 0 })),
  };
}
const revL = makeReverb(0);
const revR = makeReverb(23);
const ROOM = 0.9;
const DAMP = 0.35;
function reverb(r, x) {
  let out = 0;
  for (let c = 0; c < 8; c++) {
    const cb = r.combs[c];
    const y = cb.buf[cb.i];
    cb.store = y * (1 - DAMP) + cb.store * DAMP;
    cb.buf[cb.i] = x + cb.store * ROOM;
    if (++cb.i >= cb.buf.length) cb.i = 0;
    out += y;
  }
  for (let a = 0; a < 4; a++) {
    const ap = r.aps[a];
    const b = ap.buf[ap.i];
    ap.buf[ap.i] = out + b * 0.5;
    out = b - out;
    if (++ap.i >= ap.buf.length) ap.i = 0;
  }
  return out;
}

// ---------------------------------------------------------------- render loop
const droneFreq = mtof(P.root - 12);
let dronePhase = 0;
let dronePhase2 = 0;
let padLpL = 0;
let padLpR = 0;
// DC blocker (high-pass ~20 Hz) di master
const DC_R = 1 - (2 * Math.PI * 20) / SR;
let dcxL = 0,
  dcyL = 0,
  dcxR = 0,
  dcyR = 0;

// sedikit detune pad (cent)
const DETUNE = [Math.pow(2, -4 / 1200), Math.pow(2, 5 / 1200)];

function renderChunk(start, frames, outBuf) {
  const layerGain = [0, 0];
  let padCoef = P.padBrightness;
  let rainAm = 1;
  let oceanEnv = 0;

  for (let n = 0; n < frames; n++) {
    const t = start + n;

    if ((t & (CTRL - 1)) === 0) {
      // ---- control rate
      const k = Math.floor(t / chordSamples);
      for (let p = 0; p < 2; p++) {
        // slot terbaru dengan paritas p yang sudah mulai
        const kp = k % 2 === p ? k : k - 1;
        const L = layers[p];
        if (kp >= 0 && L.slot !== kp) {
          L.slot = kp;
          const notes = slots[kp].notes;
          for (let v = 0; v < 4; v++) {
            const f = mtof(notes[v]);
            L.voices[v].incs[0] = (f * DETUNE[0]) / SR;
            L.voices[v].incs[1] = (f * DETUNE[1]) / SR;
          }
        }
        layerGain[p] = kp >= 0 ? layerEnv(kp, t) : 0;
      }
      // kecerahan pad berevolusi pelan (periode ~3 menit)
      padCoef =
        P.padBrightness *
        (0.75 + 0.5 * (0.5 + 0.5 * Math.sin((t / SR) * 0.035)));
      rainAm =
        0.8 + 0.2 * Math.sin((t / SR) * 0.11) * Math.sin((t / SR) * 0.023);
      oceanEnv = P.oceanGain ? waveEnv(t) : 0;
      scheduleEvents(t);
    }

    // ---- pad
    let padL = 0;
    let padR = 0;
    for (let p = 0; p < 2; p++) {
      const g = layerGain[p];
      if (g === 0) continue;
      const vs = layers[p].voices;
      for (let v = 0; v < 4; v++) {
        const vo = vs[v];
        let s = lookup(SOFT, vo.phases[0]) + lookup(SOFT, vo.phases[1]);
        vo.phases[0] += vo.incs[0];
        if (vo.phases[0] >= 1) vo.phases[0] -= 1;
        vo.phases[1] += vo.incs[1];
        if (vo.phases[1] >= 1) vo.phases[1] -= 1;
        s *= g * 0.125;
        padL += s * (1 - vo.pan);
        padR += s * vo.pan;
      }
    }
    // keep phases of silent layers advancing is unnecessary (phase reset is inaudible under fade)
    padLpL += padCoef * (padL - padLpL);
    padLpR += padCoef * (padR - padLpR);
    // two-pole-ish: blend filtered + a bit of raw for air
    padL = (padLpL * 0.85 + padL * 0.15) * P.padGain * 2.2;
    padR = (padLpR * 0.85 + padR * 0.15) * P.padGain * 2.2;

    // ---- drone
    const dr =
      (lookup(SINE, dronePhase) + 0.5 * lookup(SINE, dronePhase2)) *
      P.droneGain *
      (0.85 + 0.15 * Math.sin((t / SR) * 0.07));
    dronePhase += droneFreq / SR;
    if (dronePhase >= 1) dronePhase -= 1;
    dronePhase2 += (droneFreq * 2.003) / SR;
    if (dronePhase2 >= 1) dronePhase2 -= 1;

    // ---- plucks
    let plL = 0;
    let plR = 0;
    for (let i = plucks.length - 1; i >= 0; i--) {
      const v = plucks[i];
      if (v.delay > 0) {
        v.delay--;
        continue;
      }
      let s = 0;
      let alive = false;
      for (let h = 0; h < v.inc.length; h++) {
        s += lookup(SINE, v.phase[h]) * v.amp[h];
        v.phase[h] += v.inc[h];
        if (v.phase[h] >= 1) v.phase[h] -= 1;
        v.amp[h] *= v.dec[h];
        if (v.amp[h] > 1e-5) alive = true;
      }
      if (v.att < 1) {
        v.att = Math.min(1, v.att + v.attInc);
        s *= v.att;
      }
      plL += s * (1 - v.pan);
      plR += s * v.pan;
      if (!alive) plucks.splice(i, 1);
    }

    // ---- nature
    let natL = 0;
    let natR = 0;
    if (P.rainGain) {
      const wL = rnd() * 2 - 1;
      const wR = rnd() * 2 - 1;
      noise.lp1L += 0.35 * (wL - noise.lp1L);
      noise.lp1R += 0.35 * (wR - noise.lp1R);
      noise.lp2L += 0.04 * (noise.lp1L - noise.lp2L);
      noise.lp2R += 0.04 * (noise.lp1R - noise.lp2R);
      let rL = noise.lp1L - noise.lp2L;
      let rR = noise.lp1R - noise.lp2R;
      // tetesan acak
      if (rnd() < 0.0009) rL += (rnd() * 2 - 1) * 1.2;
      if (rnd() < 0.0009) rR += (rnd() * 2 - 1) * 1.2;
      natL += rL * P.rainGain * rainAm;
      natR += rR * P.rainGain * rainAm;
    }
    if (P.oceanGain) {
      noise.bL = (noise.bL + (rnd() * 2 - 1) * 0.02) * 0.998;
      noise.bR = (noise.bR + (rnd() * 2 - 1) * 0.02) * 0.998;
      const c = 0.02 + 0.12 * oceanEnv;
      noise.oLpL +=
        c * (noise.bL * 8 + (rnd() * 2 - 1) * 0.15 * oceanEnv - noise.oLpL);
      noise.oLpR +=
        c * (noise.bR * 8 + (rnd() * 2 - 1) * 0.15 * oceanEnv - noise.oLpR);
      natL += noise.oLpL * P.oceanGain * oceanEnv;
      natR += noise.oLpR * P.oceanGain * oceanEnv;
    }

    // ---- reverb send
    const sendL = padL * 0.6 + plL;
    const sendR = padR * 0.6 + plR;
    const wetL = reverb(revL, (sendL + sendR) * 0.5 * 0.03 + sendL * 0.012);
    const wetR = reverb(revR, (sendL + sendR) * 0.5 * 0.03 + sendR * 0.012);

    let L = padL + plL + dr + natL + wetL * P.reverbMix * 2.2;
    let R = padR + plR + dr + natR + wetR * P.reverbMix * 2.2;

    // ---- DC blocker
    dcyL = L - dcxL + DC_R * dcyL;
    dcxL = L;
    L = dcyL;
    dcyR = R - dcxR + DC_R * dcyR;
    dcxR = R;
    R = dcyR;

    // ---- master fades + soft clip
    let g = 1.25;
    if (t < FADE_IN) g *= t / FADE_IN;
    if (t > TOTAL - FADE_OUT) g *= Math.max(0, (TOTAL - t) / FADE_OUT);
    L = Math.tanh(L * g);
    R = Math.tanh(R * g);

    outBuf[n * 2] = Math.max(-32767, Math.min(32767, Math.round(L * 30000)));
    outBuf[n * 2 + 1] = Math.max(
      -32767,
      Math.min(32767, Math.round(R * 30000)),
    );
  }
}

// ---------------------------------------------------------------- encode via ffmpeg
mkdirSync(path.dirname(OUT), { recursive: true });
const codecArgs = {
  m4a: ["-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-f", "mp4"],
  mp3: ["-c:a", "libmp3lame", "-b:a", "192k", "-f", "mp3"],
  wav: ["-c:a", "pcm_s16le", "-f", "wav"],
}[FORMAT];
if (!codecArgs) {
  console.error("--format harus m4a, mp3 atau wav");
  process.exit(1);
}

const ff = spawn(
  "npx",
  [
    "remotion",
    "ffmpeg",
    "-hide_banner",
    "-loglevel",
    "error",
    "-y",
    "-f",
    "s16le",
    "-ar",
    String(SR),
    "-ac",
    "2",
    "-i",
    "pipe:0",
    ...codecArgs,
    OUT,
  ],
  { cwd: ROOT, stdio: ["pipe", "inherit", "inherit"] },
);
ff.stdin.on("error", () => {}); // error asli dilaporkan lewat exit code ffmpeg
const ffDone = new Promise((resolve, reject) => {
  ff.on("error", reject);
  ff.on("close", (code) =>
    code === 0 ? resolve() : reject(new Error(`ffmpeg exit ${code}`)),
  );
});

console.log(
  `🎵 Preset: ${P.label} | Durasi: ${MINUTES} menit | Seed: ${SEED} | Tuning: ${TUNING} Hz`,
);
const CHUNK = SR; // 1 detik per chunk
const buf = new Int16Array(CHUNK * 2);
const t0 = Date.now();
let lastLog = 0;
for (let pos = 0; pos < TOTAL; pos += CHUNK) {
  const frames = Math.min(CHUNK, TOTAL - pos);
  renderChunk(pos, frames, buf);
  const bytes = Buffer.from(buf.buffer, 0, frames * 4);
  if (ff.exitCode !== null) break;
  if (!ff.stdin.write(bytes)) {
    await new Promise((r) => {
      const done = () => {
        ff.stdin.off("drain", done);
        ff.off("close", done);
        r();
      };
      ff.stdin.on("drain", done);
      ff.on("close", done);
    });
  }
  const pct = Math.floor(((pos + frames) / TOTAL) * 100);
  if (pct >= lastLog + 5 || pos + frames >= TOTAL) {
    lastLog = pct;
    const el = (Date.now() - t0) / 1000;
    process.stdout.write(`\r   ${pct}%  (${el.toFixed(0)} dtk)   `);
  }
}
ff.stdin.end();
await ffDone;

const meta = {
  file: path.relative(path.join(ROOT, "public"), OUT).split(path.sep).join("/"),
  preset: presetName,
  label: P.label,
  minutes: MINUTES,
  durationInSeconds: TOTAL / SR,
  seed: SEED,
  tuning: TUNING,
  createdAt: new Date().toISOString(),
};
writeFileSync(
  path.join(ROOT, "public", "music.json"),
  JSON.stringify(meta, null, 2),
);
console.log(`\n✅ Selesai: ${path.relative(ROOT, OUT)} (+ public/music.json)`);
console.log(
  `   Simpan seed ${SEED} kalau mau generate ulang musik yang sama persis.`,
);
