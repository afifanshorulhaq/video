# 📈 Panduan Judul, Hook & Caption YouTube

Semua teks ada di [`content/youtube.json`](content/youtube.json). Jalankan
`npm run metadata -- --preset <preset>` untuk mendapat file siap copy-paste.

## Kenapa hook-nya dibuat seperti ini

Video relaksasi diklik karena **perasaan penonton saat itu** (susah tidur, overthinking, cemas, capek),
bukan karena nama lagunya. Jadi setiap judul memakai salah satu pola berikut:

| Pola                         | Contoh                                                              |
| ---------------------------- | ------------------------------------------------------------------- |
| **Sebut masalahnya** + solusi | *Susah Tidur? Putar Ini, Matikan Lampu 🌙 Musik Relaksasi 1 Jam…*   |
| **Momen spesifik**           | *Overthinking Jam 2 Pagi? Musik Ini Bikin Pikiran Diam*            |
| **Tantangan kecil**          | *Coba Dengarkan 5 Menit Saja… Musik Tidur 1 Jam yang Bikin Mata Berat* |
| **Empati / bicara langsung** | *Kamu Capek Hari Ini. Istirahat Dulu ya 🤍*                          |
| **Gambaran suasana**         | *Malam Hujan, Selimut, dan Musik Ini 🤍*                             |

Aturan yang dipakai:

- Kata kunci pencarian (**musik tidur, musik relaksasi 1 jam, suara hujan, musik meditasi**) tetap ada
  di judul supaya muncul di search, bukan hanya di beranda.
- Bagian terpenting ada di **40 karakter pertama** (yang terlihat di HP).
- Maksimal 1 emoji, tidak ALL CAPS satu judul penuh.
- Tidak menjanjikan klaim medis ("menyembuhkan insomnia") — aman dari pelanggaran kebijakan.

## Caption / deskripsi

**2 baris pertama = hook** (yang tampil sebelum "...selengkapnya"). Isinya mengulang perasaan
penonton + apa yang mereka dapat. Lalu: cara mendengarkan, chapter, ajakan komentar
("kamu dengar dari kota mana?") yang memancing interaksi, dan 3 hashtag.

## Thumbnail

Teks 2–4 kata, kontras tinggi, rata kiri, badge **1 JAM** di kanan bawah. Pasangan teks:

- `deep-sleep` → **SUSAH TIDUR? / Putar ini.**
- `calm-piano` → **PIKIRAN PENUH? / Dengar ini.**
- `rain-night` → **HUJAN + MUSIK / Langsung tidur.**
- `ocean-meditation` → **CEMAS? / Tarik napas.**

## 13 detik pertama video

Judul pendek muncul lalu menghilang, kemudian layar menjadi tenang (orb napas). Penonton yang mau tidur
tidak terganggu teks, tapi penonton baru langsung tahu ini video apa.

## Checklist upload

- [ ] Pilih 1 judul, lakukan A/B test thumbnail (fitur *Test & Compare* YouTube) dengan 2–3 teks berbeda
- [ ] Matikan **iklan mid-roll** kalau judul menyebut "tanpa iklan di tengah"
- [ ] Masukkan ke playlist "Musik Tidur 1 Jam" (playlist panjang = watch time naik)
- [ ] Upload jam **19.00–21.00 WIB** (penonton mulai mencari musik tidur)
- [ ] Ganti `--seed` dan `--visual-seed` di setiap upload — video yang terlalu mirip satu sama lain
      berisiko dianggap *konten repetitif* oleh kebijakan monetisasi YouTube
