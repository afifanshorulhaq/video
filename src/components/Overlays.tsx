import React from "react";
import {
  AbsoluteFill,
  Easing,
  Interactive,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { loadFont as loadSerif } from "@remotion/google-fonts/CormorantGaramond";
import { loadFont as loadSans } from "@remotion/google-fonts/Nunito";
import type { Theme } from "../presets";

export const { fontFamily: serif } = loadSerif("normal", {
  weights: ["500", "600"],
  subsets: ["latin"],
});
export const { fontFamily: sans } = loadSans("normal", {
  weights: ["400", "700"],
  subsets: ["latin"],
});

const TAU = Math.PI * 2;

/** Orb napas: 1 siklus = 10 detik (6 napas/menit, ritme napas relaksasi). */
export const BreathingOrb: React.FC<{
  theme: Theme;
  loopFrames: number;
  showGuide: boolean;
  /** true di klip intro: orb baru muncul setelah judul hilang */
  afterTitle: boolean;
}> = ({ theme, loopFrames, showGuide, afterTitle }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  // jumlah siklus per loop dibulatkan agar tetap seamless
  const cycles = Math.max(1, Math.round(loopFrames / (10 * fps)));
  const u = (frame % loopFrames) / loopFrames;
  const b = 0.5 - 0.5 * Math.cos(TAU * cycles * u); // 0 -> 1 -> 0
  const inhale = Math.sin(TAU * cycles * u) >= 0;

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        opacity: afterTitle
          ? interpolate(frame, [12 * fps, 16 * fps], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })
          : 1,
      }}
    >
      <div
        style={{
          width: 360,
          height: 360,
          borderRadius: "50%",
          scale: String(0.7 + 0.45 * b),
          opacity: 0.35 + 0.35 * b,
          background: `radial-gradient(circle, ${theme.accent}cc 0%, ${theme.glows[0]}55 45%, transparent 70%)`,
        }}
      />
      {showGuide ? (
        <div
          style={{
            position: "absolute",
            fontFamily: sans,
            fontSize: 40,
            letterSpacing: 8,
            textTransform: "uppercase",
            color: theme.text,
            opacity: 0.25 + 0.45 * Math.abs(Math.sin(TAU * cycles * u)),
          }}
        >
          {inhale ? "tarik napas" : "hembuskan"}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/** Judul pembuka (hanya ~13 detik pertama), lalu layar bersih untuk tidur. */
export const TitleIntro: React.FC<{
  theme: Theme;
  title: string;
  subtitle: string;
}> = ({ theme, title, subtitle }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        flexDirection: "column",
        gap: 28,
        padding: "0 160px",
        textAlign: "center",
      }}
    >
      <Interactive.Div
        name="Title"
        style={{
          fontFamily: serif,
          fontWeight: 600,
          fontSize: 120,
          lineHeight: 1.05,
          color: theme.text,
          textShadow: "0 6px 40px rgba(0,0,0,0.5)",
          opacity: interpolate(
            frame,
            [1 * fps, 3.5 * fps, 10 * fps, 13 * fps],
            [0, 1, 1, 0],
            {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.45, 0, 0.55, 1),
            },
          ),
          translate: interpolate(
            frame,
            [1 * fps, 4 * fps],
            ["0px 30px", "0px 0px"],
            {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
            },
          ),
        }}
      >
        {title}
      </Interactive.Div>
      <Interactive.Div
        name="Subtitle"
        style={{
          fontFamily: sans,
          fontSize: 48,
          letterSpacing: 4,
          color: theme.accent,
          opacity: interpolate(
            frame,
            [2.5 * fps, 5 * fps, 10 * fps, 13 * fps],
            [0, 0.9, 0.9, 0],
            {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.45, 0, 0.55, 1),
            },
          ),
        }}
      >
        {subtitle}
      </Interactive.Div>
    </AbsoluteFill>
  );
};

export const ChannelMark: React.FC<{ theme: Theme; channelName: string }> = ({
  theme,
  channelName,
}) => {
  if (!channelName) return null;
  return (
    <AbsoluteFill
      style={{
        justifyContent: "flex-end",
        alignItems: "flex-end",
        padding: "0 90px 70px 0",
      }}
    >
      <Interactive.Div
        name="Channel name"
        style={{
          fontFamily: sans,
          fontSize: 30,
          letterSpacing: 3,
          color: theme.text,
          opacity: 0.45,
        }}
      >
        {channelName}
      </Interactive.Div>
    </AbsoluteFill>
  );
};
