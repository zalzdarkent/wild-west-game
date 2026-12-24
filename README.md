# Wild West Arcade

Kumpulan mini-game meja bertema saloon koboi, berjalan di browser.

> **Status: beta awal (v0.1.0).** Masih jauh dari versi 1.0. Banyak bagian akan berubah, dan belum untuk dijual.

![Saloon Quick Draw](docs/screenshots/quick-draw.jpg)

## Permainan

| Game | Mode | Kondisi |
|---|---|---|
| Saloon Quick Draw | 1P | Sudah memakai tampilan lukisan penuh |
| Cafe Billiard 8-Ball | 1P lawan AI, 2P lokal | Bisa dimainkan |
| Hexa Territory | 1P lawan AI, 2P lokal | Bisa dimainkan |
| Saloon Dart Throw | 1P lawan AI, 2P lokal | Bisa dimainkan |
| Prairie Archery | 1P | Bisa dimainkan |
| Bounce Pinball | 1P | Bisa dimainkan |
| Connect 4, Rhythm Barista, Drift Meja Mini, Laser Mirror, Memory Flip Duel | | Segera hadir |

## Cuplikan

| | |
|---|---|
| ![Beranda](docs/screenshots/hub.jpg) | ![Cafe Billiard](docs/screenshots/billiard.jpg) |
| ![Hexa Territory](docs/screenshots/hexa.jpg) | ![Dart Throw](docs/screenshots/dart.jpg) |
| ![Prairie Archery](docs/screenshots/archery.jpg) | ![Bounce Pinball](docs/screenshots/pinball.jpg) |

## Menjalankan

Butuh Node.js 18 atau lebih baru.

```bash
npm install
npm run dev        # server pengembangan
npm run build      # build produksi ke dist/
npm run preview    # mencoba hasil build
```

## Teknologi

React 19, TypeScript, Vite, Canvas 2D, dan GSAP. Efek suara dibuat langsung dengan Web Audio. Ilustrasi dibuat dengan bantuan AI generatif.

## Batasan saat ini

- **Top up hanya simulasi.** Tidak ada uang yang diproses, dan saldo disimpan di browser.
- Selain Quick Draw, grafis di dalam game masih bentuk sederhana.
- Area main di layar HP masih kecil.

## Dokumen

- [Panduan pengembangan lanjutan](PANDUAN_ANTIGRAVITY.md): formula tampilan, mekanik, dan prompt aset tiap game
- [Penilaian gameplay](PENILAIAN_GAMEPLAY.md): kondisi awal sebelum perbaikan
- [Checklist perbaikan](CHECKLIST_PERBAIKAN.md)
