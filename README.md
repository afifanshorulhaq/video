# 🎧 video — Generator Video Musik Relaksasi 1 Jam (Remotion)

Bikin video **musik relaksasi 1 jam** siap upload YouTube, lengkap dengan
**thumbnail**, **pilihan judul**, dan **caption/deskripsi dengan hook**.

- 🎵 **Musik dibuat otomatis & original** (synth prosedural: pad ambient, piano/bel lembut,
  hujan, ombak, singing bowl, reverb). Tidak pakai sample orang lain → aman dari klaim Content ID.
  Setiap `--seed` menghasilkan lagu yang berbeda.
- 🎬 **Visual Remotion** yang bergerak pelan dan *seamless loop* (bintang, hujan, ombak, cahaya aurora,
  orb napas 10 detik).
- ⚡ **Cepat**: hanya render 2 klip × 60 detik, lalu diulang sampai 1 jam tanpa re-encode.
- 📝 **Judul + caption + tag + chapter** otomatis per tema.

## Tema / preset

| Preset             | Suasana                                         | Visual                 |
| ------------------ | ----------------------------------------------- | ---------------------- |
| `deep-sleep`       | pad gelap & dalam, piano sangat jarang, hujan tipis | langit malam berbintang |
| `calm-piano`       | piano lembut lebih aktif (belajar / kerja / healing) | senja hangat           |
| `rain-night`       | suara hujan + musik lembut                      | hujan malam            |
| `ocean-meditation` | ombak + singing bowl + drone meditasi           | laut & ombak           |

## Cara pakai

```bash
npm install
```

**1. Generate musik 1 jam** (± 2 menit prosesnya)

```bash
npm run music -- --preset rain-night --minutes 60
```

Opsi: `--seed 123` (lagu yang sama persis bisa dibuat ulang), `--tuning 432` (versi "432 Hz"),
`--format mp3|wav`. Hasil: `public/music.m4a` + `public/music.json`.

**2. Build video + thumbnail + judul/caption**

```bash
npm run build:video -- --channel "Nama Channel Kamu"
```

Opsi: `--title "Hujan Malam"` `--subtitle "1 Jam Musik Relaksasi"` (teks di 13 detik pertama video),
`--guide` (tampilkan teks "tarik napas / hembuskan"), `--no-orb`, `--visual-seed 5`.

Hasil di folder `out/`:

- `relax-<preset>-60min.mp4` → video siap upload
- `thumbnail-<preset>.png` → thumbnail 1280×720
- `youtube-<preset>.txt` → 12 pilihan judul, deskripsi dengan hook, chapter, tag, hashtag

**Edit tampilan secara visual** (ganti warna, teks, posisi):

```bash
npm run dev
```

Alternatif render penuh langsung dari Remotion (lebih lambat, ±108.000 frame):

```bash
npm run render:full
```

> Kalau Remotion gagal download Chrome (jaringan terbatas), tambahkan
> `--browser-executable /path/ke/chrome` di `npm run build:video`.

## Tips supaya video perform di YouTube

Lihat [YOUTUBE.md](YOUTUBE.md) untuk strategi hook, judul, thumbnail, dan jadwal upload.

## Struktur

```
scripts/generate-music.mjs   synth musik prosedural → AAC (ffmpeg bawaan Remotion)
scripts/build-video.mjs      render intro+loop → ulang sampai 1 jam → gabung audio
scripts/youtube-metadata.mjs judul, caption, chapter, tag
content/youtube.json         bank judul & hook per preset (edit di sini)
src/components/Background.tsx visual seamless loop per tema
src/components/Overlays.tsx  judul pembuka, orb napas, nama channel
src/Thumbnail.tsx            thumbnail YouTube
```
