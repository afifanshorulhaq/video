#!/usr/bin/env node
/**
 * Bikin file siap-upload YouTube: pilihan judul, deskripsi (hook di 2 baris
 * pertama = yang terlihat sebelum "...selengkapnya"), chapter, tag, hashtag.
 *
 *   node scripts/youtube-metadata.mjs --preset rain-night [--channel "Nama Channel"]
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const argv = process.argv.slice(2);
const arg = (n, f) => {
  const i = argv.indexOf(`--${n}`);
  return i === -1 ? f : argv[i + 1];
};

const metaPath = path.join(ROOT, "public", "music.json");
const music = existsSync(metaPath)
  ? JSON.parse(readFileSync(metaPath, "utf8"))
  : null;
const preset = arg("preset", music?.preset ?? "deep-sleep");
const channel = arg("channel", "");
const all = JSON.parse(
  readFileSync(path.join(ROOT, "content", "youtube.json"), "utf8"),
);
const c = all[preset];
if (!c) {
  console.error(`Preset "${preset}" tidak ada di content/youtube.json`);
  process.exit(1);
}
const minutes = Math.round(
  music?.durationInSeconds ? music.durationInSeconds / 60 : 60,
);

const ts = (m) =>
  m >= 60
    ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}:00`
    : `${String(m).padStart(2, "0")}:00`;
const chapterPlan = [
  [0, "Mulai — pejamkan mata, tarik napas pelan"],
  [Math.round(minutes * 0.08), "Tubuh mulai rileks"],
  [Math.round(minutes * 0.25), "Pikiran melambat"],
  [Math.round(minutes * 0.5), "Masuk istirahat dalam"],
  [Math.round(minutes * 0.75), "Tenang & pulas"],
  [Math.max(1, minutes - 1), "Penutup lembut"],
];
const chapters = chapterPlan
  .filter(([m], i, arr) => i === 0 || m > arr[i - 1][0])
  .map(([m, label]) => `${ts(m)} ${label}`)
  .join("\n");

const description = `${c.descriptionHook.join("\n")}

━━━━━━━━━━━━━━━━━━
🎧 Cara terbaik mendengarkan:
• Pakai earphone / headphone, volume pelan
• Redupkan layar HP atau aktifkan timer tidur
• Simpan ke playlist biar gampang diputar lagi tiap malam

⏱️ Chapter
${chapters}

💬 Tulis di kolom komentar: kamu dengar ini dari kota mana & jam berapa? 🌙
🔔 Subscribe${channel ? ` ${channel}` : ""} — musik relaksasi baru setiap minggu.

Musik ini dibuat original secara prosedural (bukan rekaman ulang lagu orang lain).
Musik ini untuk relaksasi, bukan pengganti saran medis.

${c.hashtags.join(" ")}`;

const tags = [];
let len = 0;
for (const t of c.tags) {
  if (len + t.length + 1 > 480) break; // batas tag YouTube 500 karakter
  tags.push(t);
  len += t.length + 1;
}

const out = `=== PILIHAN JUDUL (pilih 1, maks 100 karakter) ===
${c.titles.map((t, i) => `${String(i + 1).padStart(2, " ")}. ${t}  [${[...t].length} kar]`).join("\n")}

=== TEKS THUMBNAIL ===
${c.thumbnailText.join(" / ")}

=== DESKRIPSI / CAPTION ===
${description}

=== TAGS (copy ke kolom tag) ===
${tags.join(", ")}
`;

mkdirSync(path.join(ROOT, "out"), { recursive: true });
const file = path.join(ROOT, "out", `youtube-${preset}.txt`);
writeFileSync(file, out);
console.log(out);
console.log(`📝 Disimpan ke ${path.relative(ROOT, file)}`);
