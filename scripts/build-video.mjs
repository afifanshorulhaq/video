#!/usr/bin/env node
/**
 * Jalur CEPAT bikin video 1 jam:
 *  1. render RelaxIntro (loop pertama + judul) dan RelaxLoop (loop tanpa judul)
 *  2. ulang RelaxLoop sampai durasi musik (tanpa re-encode)
 *  3. gabungkan dengan public/music.m4a
 *  4. render thumbnail + file metadata YouTube
 *
 * Render 2 menit visual, bukan 60 menit -> ~30x lebih cepat.
 *
 *   node scripts/build-video.mjs [--title "Hujan Malam"] [--subtitle "..."] [--channel "Nama"] [--guide] [--no-orb]
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const argv = process.argv.slice(2);
const arg = (n, f) => {
  const i = argv.indexOf(`--${n}`);
  if (i === -1) return f;
  const v = argv[i + 1];
  return v === undefined || v.startsWith("--") ? true : v;
};

const metaPath = path.join(ROOT, "public", "music.json");
if (!existsSync(metaPath)) {
  console.error(
    "❌ Belum ada musik. Jalankan dulu: npm run music -- --preset deep-sleep --minutes 60",
  );
  process.exit(1);
}
const music = JSON.parse(readFileSync(metaPath, "utf8"));
const audioPath = path.join(ROOT, "public", music.file);
const preset = music.preset;
const yt = JSON.parse(
  readFileSync(path.join(ROOT, "content", "youtube.json"), "utf8"),
)[preset];

const loopSeconds = Number(arg("loop-seconds", 60));
const seed = Number(arg("visual-seed", music.seed % 100000));
const props = {
  preset,
  title: String(arg("title", yt.videoTitle)),
  subtitle: String(arg("subtitle", yt.videoSubtitle)),
  channelName: String(arg("channel", "")),
  showTitle: true,
  showBreathingOrb: !argv.includes("--no-orb"),
  showBreathingGuide: argv.includes("--guide"),
  withAudio: false,
  audioFile: music.file,
  loopSeconds,
  seed,
};

const OUT = path.join(ROOT, "out");
const TMP = path.join(OUT, "_parts");
mkdirSync(TMP, { recursive: true });

const run = (cmd, args) => {
  console.log(`\n$ ${cmd} ${args.join(" ")}`);
  const r = spawnSync(cmd, args, { cwd: ROOT, stdio: "inherit" });
  if (r.status !== 0) process.exit(r.status ?? 1);
};

// opsional: pakai Chrome/Chromium yang sudah terpasang
const browser = arg("browser-executable", null);
const browserArgs = browser ? [`--browser-executable=${browser}`] : [];
// --crf: makin besar = file makin kecil (20 = kualitas tinggi, 26 = hemat ukuran)
const crf = Number(arg("crf", 20));
const common = [
  "--codec=h264",
  `--crf=${crf}`,
  "--x264-preset=slow",
  "--pixel-format=yuv420p",
  ...browserArgs,
];

const introProps = path.join(TMP, "intro-props.json");
const loopProps = path.join(TMP, "loop-props.json");
writeFileSync(introProps, JSON.stringify(props));
writeFileSync(loopProps, JSON.stringify({ ...props, showTitle: false }));

run("npx", [
  "remotion",
  "render",
  "RelaxIntro",
  path.join(TMP, "intro.mp4"),
  `--props=${introProps}`,
  ...common,
]);
run("npx", [
  "remotion",
  "render",
  "RelaxLoop",
  path.join(TMP, "loop.mp4"),
  `--props=${loopProps}`,
  ...common,
]);

// daftar concat: intro + loop x N
const D = music.durationInSeconds;
const n = Math.max(0, Math.ceil((D - loopSeconds) / loopSeconds));
const list = [
  "file 'intro.mp4'",
  ...Array.from({ length: n }, () => "file 'loop.mp4'"),
].join("\n");
writeFileSync(path.join(TMP, "list.txt"), list + "\n");

const finalName = `relax-${preset}-${Math.round(D / 60)}min.mp4`;
const finalPath = path.join(OUT, finalName);
run("npx", [
  "remotion",
  "ffmpeg",
  "-hide_banner",
  "-loglevel",
  "error",
  "-y",
  "-f",
  "concat",
  "-safe",
  "0",
  "-i",
  path.join(TMP, "list.txt"),
  "-i",
  audioPath,
  "-map",
  "0:v:0",
  "-map",
  "1:a:0",
  "-c:v",
  "copy",
  "-c:a",
  "copy",
  "-t",
  String(D),
  "-movflags",
  "+faststart",
  finalPath,
]);

// thumbnail
const thumbProps = path.join(TMP, "thumb-props.json");
writeFileSync(
  thumbProps,
  JSON.stringify({
    preset,
    hookLine1: yt.thumbnailText[0],
    hookLine2: yt.thumbnailText[1],
    badge: `${Math.round(D / 60) >= 60 ? Math.round(D / 3600) + " JAM" : Math.round(D / 60) + " MENIT"}`,
    seed,
  }),
);
run("npx", [
  "remotion",
  "still",
  "Thumbnail",
  path.join(OUT, `thumbnail-${preset}.png`),
  `--props=${thumbProps}`,
  ...browserArgs,
]);

run("node", [
  "scripts/youtube-metadata.mjs",
  "--preset",
  preset,
  ...(props.channelName ? ["--channel", props.channelName] : []),
]);

console.log(`\n✅ Video siap upload: out/${finalName}`);
console.log(`🖼️  Thumbnail:        out/thumbnail-${preset}.png`);
console.log(`📝 Judul & caption:  out/youtube-${preset}.txt`);
