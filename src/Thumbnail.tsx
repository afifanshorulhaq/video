import React from "react";
import { z } from "zod";
import { AbsoluteFill, Interactive } from "remotion";
import { Background } from "./components/Background";
import { sans, serif } from "./components/Overlays";
import { PRESET_IDS, THEMES } from "./presets";

export const thumbnailSchema = z.object({
  preset: z.enum(PRESET_IDS),
  hookLine1: z.string(),
  hookLine2: z.string(),
  badge: z.string(),
  seed: z.number().int(),
});

export type ThumbnailProps = z.infer<typeof thumbnailSchema>;

/**
 * Thumbnail YouTube 1280x720. Teks besar & kontras supaya terbaca di HP.
 * Komposisi asli 1920x1080 di-scale agar background identik dengan video.
 */
export const Thumbnail: React.FC<ThumbnailProps> = ({
  preset,
  hookLine1,
  hookLine2,
  badge,
  seed,
}) => {
  const theme = THEMES[preset];
  return (
    <AbsoluteFill style={{ backgroundColor: theme.sky[0] }}>
      <AbsoluteFill
        style={{
          width: 1920,
          height: 1080,
          scale: String(1280 / 1920),
          transformOrigin: "0 0",
        }}
      >
        <Background theme={theme} loopFrames={1800} seed={seed} />
      </AbsoluteFill>
      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "flex-start",
          flexDirection: "column",
          padding: "0 80px",
          gap: 8,
        }}
      >
        <Interactive.Div
          name="Hook line 1"
          style={{
            fontFamily: sans,
            fontWeight: 700,
            fontSize: 104,
            lineHeight: 1,
            color: "#ffffff",
            textShadow: "0 6px 30px rgba(0,0,0,0.7)",
          }}
        >
          {hookLine1}
        </Interactive.Div>
        <Interactive.Div
          name="Hook line 2"
          style={{
            fontFamily: serif,
            fontWeight: 600,
            fontSize: 96,
            lineHeight: 1.05,
            color: theme.accent,
            textShadow: "0 6px 30px rgba(0,0,0,0.7)",
          }}
        >
          {hookLine2}
        </Interactive.Div>
      </AbsoluteFill>
      <AbsoluteFill
        style={{
          justifyContent: "flex-end",
          alignItems: "flex-end",
          padding: 48,
        }}
      >
        <Interactive.Div
          name="Badge"
          style={{
            fontFamily: sans,
            fontWeight: 700,
            fontSize: 52,
            color: theme.sky[0],
            backgroundColor: theme.accent,
            padding: "10px 26px",
            borderRadius: 18,
          }}
        >
          {badge}
        </Interactive.Div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
