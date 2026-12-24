# Wild West Saloon Arcade — Theme, FX & Loading Blueprint

> **Spesifikasi lengkap** untuk mengubah tema **Kafe Arcade** menjadi **Wild West Saloon Arcade** yang imersif, lengkap dengan efek *after-click*, *mouse trail*, *loading screen* sinematik, transisi halaman, dan audio barat — terinspirasi dari arsitektur overlay FX (`<canvas class="sakuga-fx">`) yang ditemukan langsung pada inspeksi `https://www.gamenostalgia.id/`.

---

## 1. Hasil Observasi dari `gamenostalgia.id`

Dari inspeksi langsung struktur DOM `https://www.gamenostalgia.id/`:
- **Layer Efek Terpisah (`<canvas class="sakuga-fx">`):** Efek *after-click*, percikan, dan trail dirender di **satu canvas fixed fullscreen** dengan `pointer-events: none` di atas seluruh halaman, bukan dengan membuat puluhan elemen DOM `<div>` baru setiap klik.
- **Keuntungan Utama:**
  - Tetap **60fps mulus** meski pengguna mengklik cepat berkali-kali.
  - **Zero React re-render** dan **zero ganggu interaksi** (tombol, kartu, dan game canvas tetap responsif 100%).
  - Mudah dinonaktifkan saat `prefers-reduced-motion: reduce` atau saat pengguna berada di layar bermain aktif.

---

## 2. Identitas Visual: "Wild West Saloon Arcade"

### A. Palet Warna & Token Semantik (`src/styles/tokens.css`)

#### Light Mode — "Sunlit Parchment / High Noon"
| Token | Nama | Hex | Fungsi |
|---|---|---|---|
| `--bg-table` | Aged Parchment | `#EFE2C6` | Latar utama kertas poster barat |
| `--bg-table-grain` | Prairie Sand | `#E3CFA6` | Tekstur pasir / serat kayu halus |
| `--surface-coaster` | Wanted Cream | `#FAF2E1` | Kartu game bergaya poster / papan kayu |
| `--surface-elevated` | Sunlit Ivory | `#FFFBF0` | Input, modal, popover |
| `--bar-roast` | Dark Saloon Oak | `#2D1D14` | Topbar & footer papan kayu gelap |
| `--ink-primary` | Sepia Charcoal | `#2A1C13` | Teks utama kontras tinggi (WCAG AA) |
| `--ink-secondary` | Dusty Bark | `#6E5644` | Subtitle, metadata, label sekunder |
| `--border-coaster` | Leather Rope | `#C9AD86` | Bingkai kartu, garis jahitan kulit |
| `--accent-primary` | Canyon Terracotta | `#B84A2C` | Tombol utama, CTA, badge aktif |
| `--accent-secondary` | Desert Sage | `#567350` | Sukses, mode 2P, status terbuka |
| `--accent-star` | Sheriff Brass Gold | `#D49A2A` | Bintang (`★`), lencana, efek kilau |
| `--danger` | Crimson Clay | `#A93226` | Error & pelanggaran |

#### Dark Mode — "Midnight Saloon Timber"
| Token | Nama | Hex | Fungsi |
|---|---|---|---|
| `--bg-table` | Night Timber | `#1A120D` | Latar utama bar malam (bukan `#000000`) |
| `--bg-table-grain` | Burnt Walnut | `#241912` | Tekstur papan kayu vertikal |
| `--surface-coaster` | Dark Oak Card | `#2A1E17` | Kartu game & panel lobi |
| `--surface-elevated` | Saddle Leather | `#35261D` | Input & modal |
| `--bar-roast` | Charred Espresso | `#120C09` | Topbar |
| `--ink-primary` | Warm Bone | `#F4E7CF` | Teks utama |
| `--ink-secondary` | Dusty Tan | `#B89F84` | Teks sekunder |
| `--border-coaster` | Aged Brass Edge | `#4B3728` | Bingkai kartu |
| `--accent-primary` | Lantern Ember | `#DC643E` | CTA utama |
| `--accent-secondary` | Cactus Green | `#6E9466` | Aksen sekunder |
| `--accent-star` | Polished Brass | `#EAB344` | Bintang & efek kilau |

### B. Tipografi
- **Display / Judul:** `Rye` atau `Fraunces` (sentuhan poster barat retro yang tetap tajam & mudah dibaca di layar kecil).
- **Body / UI:** `Outfit`.
- **Angka / Skor / Timer / Harga:** `JetBrains Mono` (`tabular-nums`).

### C. Latar Belakang & Dekorasi Tepi Layar
- **Tekstur Papan Kayu Saloon / Kertas Poster:** Kombinasi `repeating-linear-gradient` serat kayu vertikal tipis + vignette hangat di pinggir layar + *subtle paper grain*.
- **Ornamen Tepi (SVG ringan, `opacity: 0.14–0.22`, `pointer-events: none`):**
  - Kiri: Topi koboi, tapal kuda (*horseshoe*), kaktus saguaro, lentera minyak.
  - Kanan: Lencana bintang sheriff, kompas barat, silinder revolver, tali laso melingkar.
- **Kartu Game Bergaya "Wanted Poster / Wooden Sign":**
  - Paku kuningan kecil (*brass rivets*) di ke-4 sudut kartu.
  - Border garis ganda seperti poster kayu tua.
  - Efek hover naik (`y: -4px`) + bayangan jatuh hangat + sedikit getaran paku halus.

---

## 3. Sistem Efek Mouse & After-Click (`src/fx/WildWestFxCanvas.tsx`)

Terinspirasi langsung dari arsitektur `<canvas class="sakuga-fx">` milik `gamenostalgia.id`:

### Arsitektur Teknis (60FPS Anti-Lag)
- 1 elemen `<canvas>` dengan `position: fixed; inset: 0; pointer-events: none; z-index: 120;`.
- Skala DPR dibatasi maksimal `2x` (`Math.min(window.devicePixelRatio || 1, 2)`).
- Menggunakan **Object Pool** tetap (maks `120` partikel, `14` ring/decal, `24` partikel mouse trail) — **zero alokasi objek per frame**.
- Otomatis **berhenti (`requestAnimationFrame` idle)** saat semua partikel habis (0% beban CPU saat diam!).
- Otomatis mematikan efek *mouse trail* saat pengguna berada di perangkat sentuh murni atau ketika `prefers-reduced-motion: reduce`.

### Daftar Efek After-Click (Kontekstual)
1. **Klik Area Kosong / Background:**
   - **Dust Puff Ring:** Cincin debu pasir hangat mengembang & memudar (`0.38s`).
   - **Micro Brass Sparks:** 5–6 percikan kuning emas kecil menyebar cepat.
   - **Fading Stamp (opsional):** Jejak kecil *tapal kuda / retakan tembakan kayu* (`opacity: 0.35 → 0`, durasi `1.2s`).
2. **Klik Tombol / Kartu Game (`button`, `[role="button"]`, `a`):**
   - **Revolver Spark Burst:** 10 percikan emas-terracotta tajam menyebar radial.
   - **Shockwave Ring Ganda:** Cincin dalam putih krem + cincin luar oranye lentera.
   - **Tactile Feedback:** Animasi tombol menekan singkat (`scale: 0.96`).
3. **Klik Top-Up Bintang / Gacha / Beli Skin:**
   - **Gold Star Confetti:** 14 partikel berbentuk bintang ★ & koin kuningan memantul dengan gravitasi lembut.

### Efek Mouse Trail (Desktop)
- Saat pointer bergerak (di-throttle tiap `24ms` atau jarak `>= 10px`):
  - Memunculkan **debu emas padang rumput (*prairie embers / chalk dust*)** berukuran `2–4px` yang melayang perlahan ke atas dan memudar (`0.45s`).
  - Saat kursor berada di atas `<canvas>` game aktif (misal saat membidik **Cafe Billiard** atau **Prairie Archery**), trail otomatis **mengecil/pause** agar tidak mengganggu fokus membidik!

### Kursor Custom Wild West (Opsional / Toggleable)
- Kursor default desktop menggunakan SVG brass pointer/crosshair ringan (`<= 32×32px`), tetap otomatis kembali ke `text` pada `<input>` dan `grab/crosshair` di dalam area game.

---

## 4. Loading Screen & Transisi Halaman (`src/components/WildWestLoader.tsx`)

### A. Initial Boot Loading Screen
Muncul singkat (~`0.9s–1.2s` atau sampai font & gambar siap) saat pertama kali membuka website:
1. **Visual Utama:**
   - Latar perkamen gelap dengan vignette hangat & border tali laso.
   - **Silinder Revolver 6-Ruang** (SVG animasi berputar bertahap *click-click-click* pakai GSAP / CSS transform) atau **Tumbleweed** menggelinding di atas garis horizon padang rumput.
   - Judul besar: **WILD WEST ARCADE** (atau *Kafe Arcade — Wild West Edition*).
2. **Progress Bar "Sumbu Dinamit" (*Burning Fuse*):**
   - Garis sumbu cokelat yang menyusut/terisi dengan **percikan api emas** berjalan di ujungnya (`scaleX` transform, bukan `width`).
3. **Animasi Keluar "Pintu Saloon" (*Swinging Saloon Doors*):**
   - Dua panel kayu kiri & kanan membuka ke samping (`translateX(-100%)` & `translateX(100%)` dengan easing `power3.inOut`) memperlihatkan Hub secara dramatis!

### B. Transisi Antar Halaman (Hub ↔ Lobi ↔ Gacha ↔ Game)
- Transisi cepat `0.26s`: panel masuk dari bawah tipis (`y: 12px → 0`, `opacity: 0 → 1`) diiringi hembusan debu halus (`WildWestFxCanvas`) — ringan dan tidak memperlambat navigasi.

---

## 5. Upgrade Audio Barat (`src/audio/sfx.ts`)

Semua dibuat prosedural via **Web Audio API** (zero download MP3):
- `uiWoodTap()` — Ketukan kayu saloon hangat saat klik kartu/tab.
- `spurHover()` — Denting halus *brass spur* saat hover kartu (opsional, volume sangat pelan).
- `revolverClick()` — Suara *cocking hammer* logam saat buka modal Top-Up / Gacha.
- `saloonBell()` — Lonceng bar klasik saat berhasil membuka game/skin baru atau menang.
- `fuseSpark()` — Desis lembut saat loading screen (opsional, setelah gesture pengguna).

---

## 6. Rencana File & Langkah Implementasi

Urutan pengerjaan paling rapi & minim risiko:

1. **Tokens & Background** — Perbarui `src/styles/tokens.css`, `src/styles/layout.css`, dan tambahkan ornamen SVG tepi layar (`src/assets/svg/WildWestDecor.tsx`).
2. **Global FX Canvas** — Buat `src/fx/WildWestFxCanvas.tsx` (pool partikel *after-click*, *dust ring*, *star burst*, dan *mouse trail*), pasang sekali di `src/App.tsx`.
3. **Loading Screen** — Buat `src/components/WildWestLoader.tsx` (silinder revolver berputar + *burning fuse* + animasi keluar *saloon doors*).
4. **Audio Upgrade** — Tambahkan `uiWoodTap`, `revolverClick`, dan `saloonBell` di `src/audio/sfx.ts`.
5. **Verifikasi 60FPS & Reduced Motion** — Uji di desktop & mobile, pastikan 0 console error, 0 FPS drop saat main Billiard/Pinball/Archery, dan `npm run typecheck && npm run build` lulus.

---

## 7. Red Dead Redemption-Inspired UI & Component Language

Agar **seluruh tampilan web, komponen, dan elemen UI** benar-benar terasa seperti berada di zaman **Wild West / Red Dead Redemption** (bukan sekadar ganti warna):

### A. Estetika Utama ("Frontier Ledger & Wheeler Catalogue")
- Terinspirasi nuansa **katalog Wheeler, Rawson & Co.** dan **poster Wanted** ala *Red Dead Redemption*:
  - **Crimson Ink (`#8C1F1A`)** sebagai aksen dramatis utama untuk tombol `MAIN`, stempel gembok, dan pita judul.
  - **Sudut Tajam / Sedikit Terpotong (`border-radius: 3px–6px` atau `clip-path` notch sudut)** — **hindari** sudut terlalu bulat/pill modern (`rounded-2xl` / `999px`) agar terasa cetak kayu & kulit asli abad ke-19.
  - **Garis Pemisah Hairline Berornamen:** `──────── ✦ ────────` antara header, toolbar, dan grid game.
  - **Tekstur Kertas Tua & Vignette:** Overlay *film grain* super halus (`opacity: 0.04`) dan bayangan tepi gelap hangat di sekeliling layar.

### B. Peta Redesign Setiap Komponen & Elemen
| Komponen | Gaya Lama (Kafe Modern) | Gaya Baru (Wild West / RDR) |
|---|---|---|
| **TopBar** | Bar espresso bulat modern | **Papan Kayu Saloon Berbingkai Kuningan** — logo stempel koboi, saldo **Bintang Sheriff (`★`)** berbingkai kuningan, toggle ID/EN/Tema/Suara bergaya sakelar logam antik. |
| **Tombol (`Button`)** | Pill terracotta lembut | **Stamped Crimson & Leather Buttons** — sudut tajam dengan *double hairline border*, huruf *uppercase* ber-tracking lebar (`0.06em`), efek tekan seperti stempel besi. |
| **Kartu Game (`GameCard`)** | Coaster membulat | **Poster Katalog / Wanted Poster** — bingkai ganda tinta sepia, **paku kuningan (*brass rivets*)** di 4 sudut, pita badge `1P/2P` bergaya label kertas tua, **stempel segel lilin merah (`TERKUNCI`)** untuk game terkunci. |
| **Toolbar Filter & Search** | Pill segmented rounded | **Tab Buku Ledger & Pencarian Berbingkai Kuningan** — garis bawah tinta merah saat aktif, ikon kaca pembesar klasik. |
| **Modal (`TopUp`, `Onboarding`, `Guide`)** | Sheet modal biasa | **Lembar Perkamen Ganda / Nota Frontier** — sudut terpotong ala dokumen tua, riwayat Top-Up bergaya **struk kertas cetak kuno** dengan angka `JetBrains Mono`. |
| **Mesin Gacha (`GachaView`)** | Kotak kartu standar | **Peti Relik & Dispenser Kuningan Barat** — panggung sorot lentera hangat, kapsul kuningan-merah, kartu hadiah berbingkai *Wanted Border*. |
| **Pre-Game Lobby (`GameLobby`)** | Hero kartu standar | **Lembar Tantangan Saloon** — judul serif woodblock tebal, garis pembatas horizontal tinta, daftar skin tab `TOKO` berbentuk **lempeng katalog logam/kayu**. |
| **Frame Game Canvas** | Card border biasa | **Bingkai Papan Kayu & Kuningan** yang konsisten membungkus semua 6 game (*Billiard, Hexa, Pinball, Quick Draw, Dart, Archery*). |
| **Loading Screen** | Belum ada | **Sepia Vignette + Silinder Revolver 6-Ruang Berputar + Sumbu Dinamit Terbakar + Pintu Saloon Membuka**. |
| **Spotlight Tour** | Cutout putih bersih | **Cutout Sorot Lentera** dengan bingkai *dashed rope*, kartu panduan bergaya sobekan perkamen kecil. |

### C. Aturan Anti-Bloat (Tetap Cepat & Tajam)
- Semua tekstur kertas, *notch* sudut, garis ganda, dan *rivet* kuningan dibuat murni lewat **CSS & inline SVG ringan** — **tidak ada** file tekstur PNG berat sehingga loading tetap instan dan game tetap **60fps**.

