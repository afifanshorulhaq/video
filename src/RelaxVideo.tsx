import React from "react";
import { z } from "zod";
import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  CalculateMetadataFunction,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Background } from "./components/Background";
import { BreathingOrb, ChannelMark, TitleIntro } from "./components/Overlays";
import { PRESET_IDS, THEMES } from "./presets";

export const relaxSchema = z.object({
  preset: z.enum(PRESET_IDS),
  title: z.string(),
  subtitle: z.string(),
  channelName: z.string(),
  showTitle: z.boolean(),
  showBreathingOrb: z.boolean(),
  showBreathingGuide: z.boolean(),
  withAudio: z.boolean(),
  /** file audio di folder public/ (otomatis diisi dari public/music.json) */
  audioFile: z.string(),
  /** panjang loop visual (detik). Harus sama antara RelaxIntro & RelaxLoop. */
  loopSeconds: z.number().int().min(10).max(300),
  seed: z.number().int(),
});

export type RelaxProps = z.infer<typeof relaxSchema>;

type MusicMeta = {
  file: string;
  preset: string;
  durationInSeconds: number;
};

/** Durasi klip intro/loop = loopSeconds */
export const calculateLoopMetadata: CalculateMetadataFunction<RelaxProps> = ({
  props,
}) => ({ durationInFrames: props.loopSeconds * 30 });

/** Durasi RelaxFull mengikuti musik hasil generate (public/music.json). */
export const calculateFullMetadata: CalculateMetadataFunction<
  RelaxProps
> = async ({ props, abortSignal }) => {
  const fps = 30;
  try {
    const res = await fetch(staticFile("music.json"), { signal: abortSignal });
    const meta = (await res.json()) as MusicMeta;
    return {
      durationInFrames: Math.ceil(meta.durationInSeconds * fps),
      props: { ...props, audioFile: meta.file },
      defaultOutName: `relax-${props.preset}-${Math.round(meta.durationInSeconds / 60)}min`,
    };
  } catch {
    // belum generate musik -> tampilkan 1 loop saja
    return { durationInFrames: props.loopSeconds * fps };
  }
};

export const RelaxVideo: React.FC<RelaxProps> = (props) => {
  const theme = THEMES[props.preset];
  const { fps, durationInFrames } = useVideoConfig();
  const frame = useCurrentFrame();
  const loopFrames = props.loopSeconds * fps;

  return (
    <AbsoluteFill style={{ backgroundColor: theme.sky[0] }}>
      <Background theme={theme} loopFrames={loopFrames} seed={props.seed} />
      {props.showBreathingOrb ? (
        <BreathingOrb
          theme={theme}
          loopFrames={loopFrames}
          showGuide={props.showBreathingGuide}
          afterTitle={props.showTitle}
        />
      ) : null}
      {props.showTitle ? (
        <TitleIntro
          theme={theme}
          title={props.title}
          subtitle={props.subtitle}
        />
      ) : null}
      <ChannelMark theme={theme} channelName={props.channelName} />
      {props.withAudio ? <Audio src={staticFile(props.audioFile)} /> : null}
      {props.withAudio ? (
        // fade ke hitam di 10 detik terakhir (hanya versi full)
        <AbsoluteFill
          style={{
            backgroundColor: "black",
            opacity: interpolate(
              frame,
              [durationInFrames - 10 * fps, durationInFrames - 1],
              [0, 1],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
            ),
          }}
        />
      ) : null}
    </AbsoluteFill>
  );
};
