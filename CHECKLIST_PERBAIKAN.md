# Checklist Perbaikan: Wild West Arcade

Tanggal: 24 Desember 2026. Acuan: `PENILAIAN_GAMEPLAY.md`.

## Sudah diperbaiki

- [x] **HUD tidak terlihat** (tombol Lobi, Restart, skor, timer, giliran, tab lobi). Konten sekarang dilukis di atas latar dekorasi. `src/styles/layout.css`
- [x] **5 game placeholder tidak dijual lagi.** Kartunya berlabel "Segera Hadir" dan tidak bisa dibuka, gacha game dinonaktifkan, dan skin game tersebut keluar dari gacha skin. `GameCard.tsx`, `AppStore.tsx`, `GachaView.tsx`, `skins.ts`
- [x] **Mini-game placeholder dihapus** (`PreviewMiniGame.tsx`).
- [x] **Teks gacha dan panduan disesuaikan** (Indonesia dan Inggris), termasuk menyembunyikan "Game Terkunci Tersisa: 0".
- [x] **Dart "1P vs AI" sekarang punya AI.** Giliran bergantian, akurasi AI mengikuti tingkat kesulitan, dan ada pemenang di akhir. `DartEngine.ts`, `DartGame.tsx`
- [x] **Petunjuk jumlah lemparan Dart** dikoreksi dari 5 menjadi 6.
- [x] **Meja billiard tidak lagi bergeser** saat label giliran memanjang. `BilliardGame.tsx`
- [x] **Favicon 404** diperbaiki. `index.html`
- [x] **Cover Quick Draw, Dart Throw, dan Prairie Archery** diganti ilustrasi yang segaya dengan cover lain, dikecilkan ke 1152×864 (sekitar 400 KB). `public/assets/games/`
- [x] **Tampilan dan rasa Saloon Quick Draw** disamakan dengan cover: latar saloon dilukis, target bergambar yang pecah saat kena, pistol di tangan dengan hentakan dan isi ulang, asap, serta lubang peluru. Aset di `public/assets/ingame/quick-draw/`, sumbernya di `assets-raw/quick-draw/`.

## Cara verifikasi

- [x] `npm run build` lolos (ada peringatan ukuran bundle di atas 500 kB).
- [x] Dicek di browser ukuran HP: kartu "Segera Hadir", gacha, billiard, dan satu ronde penuh Dart lawan AI. Tidak ada error konsol.
- [x] Dicek di desktop: HUD dan overlay tur Hexa.

## Catatan

- Akurasi AI Dart belum diuji dengan pemain sungguhan. Angkanya ada di `aiThrow()` (`spread`: 170 / 120 / 75; makin kecil makin akurat). Hanya tingkat Sedang yang dicoba.
- AI Dart selalu mengincar tengah papan, belum memilih sektor.
- Pemain yang sudah membuka game placeholder tetap tercatat memilikinya, tetapi belum bisa memainkannya. Bintangnya belum dikembalikan.

## Belum diperbaiki

- [ ] Perbesar area main di HP (billiard, archery, quick draw).
- [ ] Teks petunjuk di bawah papan Hexa dan Dart nyaris tidak terbaca.
- [ ] Pesan billiard "Pukulan Break!" masih tampil setelah break dimulai.
- [ ] Buat Connect 4 sungguhan sebagai game berbayar pertama.
- [ ] Buat Rhythm Barista, Drift Meja Mini, Laser Mirror, dan Memory Flip Duel.
- [ ] Perkaya Pinball (misi, ramp), Quick Draw (gelombang, target bergerak), dan Dart (mode 301).
- [ ] Samakan kualitas aset dalam game dengan gambar sampul untuk Billiard, Hexa, Pinball, Dart, dan Archery (Quick Draw sudah).
- [ ] Tambah efek pada momen penting dan musik latar.
- [ ] Progres yang membuka hadiah, serta bintang gratis dari bermain.
- [ ] Pembayaran sungguhan dengan saldo di server (**wajib sebelum berjualan**).
