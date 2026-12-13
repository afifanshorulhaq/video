import React from "react";
import { Composition, Folder, Still } from "remotion";
import {
  calculateFullMetadata,
  calculateLoopMetadata,
  RelaxProps,
  RelaxVideo,
  relaxSchema,
} from "./RelaxVideo";
import { Thumbnail, thumbnailSchema } from "./Thumbnail";

const FPS = 30;
const LOOP_SECONDS = 60;

const base: RelaxProps = {
  preset: "deep-sleep",
  title: "Tidur Nyenyak",
  subtitle: "1 Jam Musik Relaksasi",
  channelName: "",
  showTitle: true,
  showBreathingOrb: true,
  showBreathingGuide: false,
  withAudio: false,
  audioFile: "music.m4a",
  loopSeconds: LOOP_SECONDS,
  seed: 1,
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Folder name="Relaksasi">
        {/* Jalur cepat: render 2 klip 60 detik, lalu `npm run build:1h` mengulangnya sampai 1 jam */}
        <Composition
          id="RelaxIntro"
          component={RelaxVideo}
          schema={relaxSchema}
          durationInFrames={LOOP_SECONDS * FPS}
          fps={FPS}
          width={1920}
          height={1080}
          defaultProps={{ ...base, showTitle: true }}
          calculateMetadata={calculateLoopMetadata}
        />
        <Composition
          id="RelaxLoop"
          component={RelaxVideo}
          schema={relaxSchema}
          durationInFrames={LOOP_SECONDS * FPS}
          fps={FPS}
          width={1920}
          height={1080}
          defaultProps={{ ...base, showTitle: false }}
          calculateMetadata={calculateLoopMetadata}
        />
        {/* Jalur lengkap: render seluruh durasi + audio langsung dari Remotion (lambat) */}
        <Composition
          id="RelaxFull"
          component={RelaxVideo}
          schema={relaxSchema}
          durationInFrames={LOOP_SECONDS * FPS}
          fps={FPS}
          width={1920}
          height={1080}
          defaultProps={{ ...base, withAudio: true }}
          calculateMetadata={calculateFullMetadata}
        />
        <Still
          id="Thumbnail"
          component={Thumbnail}
          schema={thumbnailSchema}
          width={1280}
          height={720}
          defaultProps={{
            preset: "deep-sleep",
            hookLine1: "SUSAH TIDUR?",
            hookLine2: "Putar ini.",
            badge: "1 JAM",
            seed: 1,
          }}
        />
      </Folder>
    </>
  );
};
