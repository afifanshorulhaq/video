import React, { useMemo } from "react";
import { AbsoluteFill, random, useCurrentFrame } from "remotion";
import type { Theme } from "../presets";

/**
 * Semua gerakan di sini PERIODIK terhadap `loopFrames`
 * (frekuensi selalu kelipatan bulat dari 1 loop). Artinya frame terakhir
 * menyambung mulus ke frame pertama, sehingga cukup render 1 loop pendek
 * lalu diulang sampai 1 jam tanpa terlihat "patah".
 */
const TAU = Math.PI * 2;

export const Background: React.FC<{
  theme: Theme;
  loopFrames: number;
  seed: number;
}> = ({ theme, loopFrames, seed }) => {
  const frame = useCurrentFrame();
  const u = (frame % loopFrames) / loopFrames; // 0..1 dalam satu loop

  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(180deg, ${theme.sky[0]} 0%, ${theme.sky[1]} 55%, ${theme.sky[2]} 100%)`,
        overflow: "hidden",
      }}
    >
      <Glows theme={theme} u={u} />
      {theme.scene === "stars" || theme.scene === "piano" ? (
        <Particles
          theme={theme}
          u={u}
          seed={seed}
          count={theme.scene === "stars" ? 120 : 60}
        />
      ) : null}
      {theme.scene === "rain" ? <Rain theme={theme} u={u} seed={seed} /> : null}
      {theme.scene === "ocean" ? (
        <>
          <Particles theme={theme} u={u} seed={seed} count={50} />
          <Waves theme={theme} u={u} />
        </>
      ) : null}
      <Vignette />
    </AbsoluteFill>
  );
};

const Glows: React.FC<{ theme: Theme; u: number }> = ({ theme, u }) => {
  const blobs = [
    {
      x: 0.25,
      y: 0.35,
      r: 900,
      ax: 0.08,
      ay: 0.06,
      kx: 1,
      ky: 2,
      p: 0.0,
      c: theme.glows[0],
    },
    {
      x: 0.72,
      y: 0.45,
      r: 1000,
      ax: 0.07,
      ay: 0.08,
      kx: 2,
      ky: 1,
      p: 0.33,
      c: theme.glows[1],
    },
    {
      x: 0.5,
      y: 0.8,
      r: 1100,
      ax: 0.1,
      ay: 0.04,
      kx: 1,
      ky: 1,
      p: 0.66,
      c: theme.glows[2],
    },
  ];
  return (
    <AbsoluteFill style={{ mixBlendMode: "screen" }}>
      {blobs.map((b, i) => {
        const cx = (b.x + b.ax * Math.sin(TAU * (b.kx * u + b.p))) * 1920;
        const cy =
          (b.y + b.ay * Math.sin(TAU * (b.ky * u + b.p + 0.25))) * 1080;
        const o = 0.32 + 0.12 * Math.sin(TAU * (u * 2 + b.p));
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: cx - b.r / 2,
              top: cy - b.r / 2,
              width: b.r,
              height: b.r,
              borderRadius: "50%",
              opacity: o,
              background: `radial-gradient(circle, ${b.c} 0%, ${b.c}55 30%, transparent 68%)`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

const Particles: React.FC<{
  theme: Theme;
  u: number;
  seed: number;
  count: number;
}> = ({ theme, u, seed, count }) => {
  const items = useMemo(
    () =>
      new Array(count).fill(0).map((_, i) => ({
        x: random(`x-${seed}-${i}`),
        y: random(`y-${seed}-${i}`),
        size: 1.5 + random(`s-${seed}-${i}`) * 3.5,
        drift: 10 + random(`d-${seed}-${i}`) * 40,
        tw: 2 + Math.floor(random(`t-${seed}-${i}`) * 6), // kedip per loop (bulat)
        ph: random(`p-${seed}-${i}`),
        rise: random(`r-${seed}-${i}`) < 0.35 ? 1 : 0, // sebagian partikel naik pelan
      })),
    [count, seed],
  );
  return (
    <AbsoluteFill>
      {items.map((p, i) => {
        const y = (((p.y - p.rise * u) % 1) + 1) % 1;
        const x = p.x * 1920 + p.drift * Math.sin(TAU * (u + p.ph));
        const o = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(TAU * (p.tw * u + p.ph)));
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x,
              top: y * 1080,
              width: p.size,
              height: p.size,
              borderRadius: "50%",
              background: theme.accent,
              opacity: o * 0.8,
              boxShadow: `0 0 ${p.size * 4}px ${theme.accent}`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

const Rain: React.FC<{ theme: Theme; u: number; seed: number }> = ({
  theme,
  u,
  seed,
}) => {
  const drops = useMemo(
    () =>
      new Array(140).fill(0).map((_, i) => ({
        x: random(`rx-${seed}-${i}`),
        y: random(`ry-${seed}-${i}`),
        // jumlah jatuh per loop harus bulat agar seamless
        k: 18 + Math.floor(random(`rk-${seed}-${i}`) * 22),
        len: 30 + random(`rl-${seed}-${i}`) * 60,
        o: 0.08 + random(`ro-${seed}-${i}`) * 0.22,
      })),
    [seed],
  );
  return (
    <AbsoluteFill style={{ rotate: "8deg", scale: "1.15" }}>
      {drops.map((d, i) => {
        const y = ((d.y + d.k * u) % 1) * 1200 - 100;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: d.x * 1920,
              top: y,
              width: 1.5,
              height: d.len,
              opacity: d.o,
              background: `linear-gradient(180deg, transparent, ${theme.accent})`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

const Waves: React.FC<{ theme: Theme; u: number }> = ({ theme, u }) => {
  const layers = [
    { base: 820, amp: 18, k: 2, speed: 1, o: 0.18 },
    { base: 870, amp: 24, k: 3, speed: -1, o: 0.24 },
    { base: 930, amp: 20, k: 2, speed: 2, o: 0.32 },
    { base: 990, amp: 14, k: 4, speed: -2, o: 0.45 },
  ];
  return (
    <AbsoluteFill>
      <svg width={1920} height={1080} viewBox="0 0 1920 1080">
        {layers.map((l, i) => {
          let d = `M 0 1080 `;
          for (let x = 0; x <= 1920; x += 24) {
            const y =
              l.base +
              l.amp * Math.sin(TAU * ((x / 1920) * l.k + l.speed * u)) +
              l.amp *
                0.4 *
                Math.sin(TAU * ((x / 1920) * (l.k + 3) - l.speed * 2 * u));
            d += `L ${x} ${y.toFixed(1)} `;
          }
          d += "L 1920 1080 Z";
          return <path key={i} d={d} fill={theme.glows[i % 3]} opacity={l.o} />;
        })}
      </svg>
    </AbsoluteFill>
  );
};

const Vignette: React.FC = () => (
  <AbsoluteFill
    style={{
      background:
        "radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,0.55) 100%)",
    }}
  />
);
