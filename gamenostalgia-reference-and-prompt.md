# Blueprint & Prompt Craft Anything: Game Hub "Serupa Tapi Tak Sama"

Dokumen ini berisi hasil analisa mendalam dari **[gamenostalgia.id](https://www.gamenostalgia.id/)** beserta rancangan konsep game original (**bukan kloning**), sistem ekonomi **Top-Up Bintang & Gacha**, serta **prompt siap pakai** untuk platform **Craft Anything (Art Craft)**.

---

## 1. Hasil Analisa Mendalam `gamenostalgia.id`

Dari inspeksi langsung alur aplikasi dan UI-nya, kekuatan utama `gamenostalgia.id` bukan hanya pada satu game, melainkan pada **arsitektur hub + loop progresinya**:

1. **Alur Onboarding Halus**:
   - Modal sambutan pertama (*"Siapa Namamu?"* + pilihan bahasa ID/EN).
   - Modal info update terbaru (*"Ada yang Baru"*).
   - Panduan interaktif 5 langkah (*Coach Marks*: cara buka kartu, filter, gacha, toko).
2. **Estetika Konsisten & Nostalgik**:
   - Tema **"Buku Tulis Sekolah"** (kertas bergaris krem hangat + header coklat tua + stiker mainan jadul di tepi layar + toggle Light/Dark mode).
   - Kartu game bergaya **Polaroid** dengan indikator gembok untuk game yang belum terbuka.
3. **Toolbar Hub yang Rapi**:
   - Filter jumlah pemain (`1P` / `2P`), tombol Pencarian, dan banner **Mesin Gacha** (*Kapsul Capit*).
4. **Struktur Lobi per Mini-Game**:
   - Setiap game punya halaman lobi seragam: progres Level & Bintang, tombol **MAIN (1P vs AI)**, tombol **Main Bareng (2P satu perangkat)**, selector tingkat kesulitan (`Easy`, `Medium`, `Hard`, `Extra`), serta 3 tab: **LEVEL**, **MODE**, dan **TOKO** (beli skin karakter pakai Bintang).
5. **Daftar 24 Game di `gamenostalgia.id` (Wajib Dihindari agar Tidak Kloning)**:
   *Balap Karung, Kelereng, Gimbot, Kartu Domino, Ular Tangga, Pukul Binatang, Mancing Botol, Adu Layangan, SOS Buku Tulis, Billiard, Tembak Bebek, Gear Crash, Lempar Ping Pong, Gasing Modern, Gelang Air, Catur, Karambol, Gasing Tradisional, Lempar Kaleng, Tutup Lingkaran, Lempar Gelang, Kartu Remi, Congklak, Air Hockey.*

---

## 2. Konsep Original: **"Kafe Arcade" (Serupa Tapi Tak Sama)**

Untuk menjaga *feel* yang seru, ringan, dan bisa dimainkan 1P atau 2P seperti referensi, namun dengan **identitas dan konten 100% berbeda**:

- **Tema Visual**: **"Cozy Retro Diner & Board Kafe"**
  - Latar belakang bertekstur **meja kayu kafe / alas menu retro** (palet warna hangat: *oatmeal cream*, *terracotta*, *matcha green*, dan *dark roast coffee* untuk header, lengkap dengan Light/Dark mode).
  - Kartu game bergaya **Kartu Menu / Coaster Kafe** berbingkai rapi dengan ilustrasi vektor bersih (bukan Polaroid buku tulis).
  - Dekorasi pinggir layar berupa elemen kafe/arcade (cangkir kopi, dadu, koin arcade, kartu, donat), bukan mainan SD 90-an.
- **Daftar Mini-Game Original (Tidak Ada di `gamenostalgia.id`)**:
  1. **Stack & Serve** *(Terbuka Awal)* — Game *timing & physics* menyusun pesanan burger/gelas setinggi mungkin tanpa jatuh (1P skor tinggi / 2P adu tinggi).
  2. **Hexa Territory** *(Terbuka Awal)* — Strategi *turn-based* merebut petak heksagonal di papan (1P vs AI / 2P *pass-and-play*).
  3. **Bounce Pinball** *(Terbuka Awal)* — Arcade *pinball* meja mini dengan bumper, target bonus, dan kombo skor.
  4. **Connect 4 (Empat Sekawan)** *(Terkunci — via Gacha)* — Adu cepat menyusun 4 koin sejajar (1P vs AI / 2P).
  5. **Rhythm Barista** *(Terkunci — via Gacha)* — Game ketuk irama (*tap-rhythm*) meracik kopi sesuai ketukan musik.
  6. **Drift Meja Mini** *(Terkunci — via Gacha)* — Balap mobil RC *top-down* di lintasan meja kafe dengan rintangan gelas & buku.
  7. **Laser Mirror** *(Terkunci — via Gacha)* — Puzzle memutar cermin untuk memantulkan sinar ke target.
  8. **Memory Flip Duel** *(Terkunci — via Gacha)* — Adu cepat mengingat dan mencocokkan kartu (1P *time attack* / 2P *duel*).

---

## 3. Desain Ekonomi: Top-Up Bintang, Gacha & Toko Skin

Sesuai kebutuhanmu, sistem monetisasi dibuat berbeda dari `gamenostalgia.id`: **Gacha & Skin membutuhkan Bintang (★) hasil Top-Up**.

### A. Aturan Harga Top-Up (Custom Input Converter)
- **Hanya 1 Paket Dasar Termurah**:
  - **Rp 10.000 = 6 Bintang (★)** *(~Rp 1.667 / bintang)*.
  - **Tidak ada paket nominal tetap lainnya** (tidak ada tombol 20rb, 50rb, 100rb).
- **Custom Top-Up (Input Jumlah Bintang Bebas)**:
  - Jika pemain ingin lebih dari 6 Bintang, disediakan kolom input **"Masukkan Jumlah Bintang"** (minimal `6★`).
  - Sistem otomatis mengonversi jumlah Bintang ke nominal Rupiah secara *real-time* menggunakan rumus:
    ```text
    Harga (Rp) = Math.ceil((Jumlah_Bintang * (10000 / 6)) / 100) * 100
    ```
  - Contoh hasil konversi otomatis:
    - `6 ★` = **Rp 10.000** (Paket Dasar)
    - `10 ★` = **Rp 16.700**
    - `12 ★` = **Rp 20.000**
    - `18 ★` = **Rp 30.000**
    - `30 ★` = **Rp 50.000**
- **Alur Pembayaran di UI**:
  - Saat klik tombol **Top Up** atau klik saldo `★` di header, muncul modal Top-Up dengan pilihan: `[Paket Hemat Rp 10.000 (6★)]` atau `[Input Jumlah Bintang Sendiri]`, lalu tombol **"Bayar Sekarang"** (pada tahap prototipe disimulasikan dengan QRIS/E-Wallet mock checkout yang langsung menambah saldo Bintang, dan siap disambungkan ke Payment Gateway seperti Midtrans/Xendit/Tripay saat rilis).

### B. Sistem Mesin Gacha & Toko Skin
- **Mesin Gacha ("Capsule Spinner")**:
  - Wajib punya Bintang hasil Top-Up untuk memutar Gacha.
  - **Gacha Game Baru**: `5★` per putaran (membuka 1 mini-game yang masih terkunci secara acak, dijamin tidak duplikat).
  - **Gacha Skin Eksklusif**: `3★` per putaran (mendapatkan skin karakter, tema papan, atau efek partikel dengan tingkat kelangkaan *Common / Rare / Epic / Legendary*; jika dapat duplikat, otomatis dikonversi kembali menjadi `1★`).
- **Toko Skin (Direct Buy di Lobi Tiap Game)**:
  - Pemain juga bisa membeli skin langsung tanpa gacha di tab **TOKO** pada lobi masing-masing game dengan harga bervariasi (`2★` – `12★`).

---

## 4. Prompt Siap Pakai untuk Craft Anything (Art Craft)

Gunakan **Prompt Tahap 1** terlebih dahulu agar fondasi Hub, Top-Up Converter, Gacha, Toko Skin, dan 3 game pertama terbangun dengan rapi dan bebas bug. Setelah jadi, baru lanjutkan dengan **Prompt Tahap 2**.

### Prompt Tahap 1 — Hub + Top-Up Converter + Gacha + Skin + 3 Game Awal

```text
Build an original web mini-game hub called "Kafe Arcade" with a warm "Cozy Retro Diner & Board Cafe" aesthetic (NOT a school notebook theme).

1. Visual Style & Layout:
- Warm oatmeal/parchment cafe table background (#F7F1E5) with subtle wood/cardboard coaster textures, terracotta accents (#C85A32), matcha green highlights (#5A7D5B), and a dark roast coffee top bar (#2C1E18). Include Light/Dark mode toggle.
- Cafe coaster / menu-card style game cards with clean custom SVG/illustrated icons, game title, player badge (1P/2P), and lock icon on locked games.
- Onboarding: First-time modal asking for Player Nickname and Language (ID/EN), plus a brief 4-step dismissible guide.

2. Top-Up & Star Economy (Strict Pricing Rules):
- Players need Stars (★) to spin the Gacha and buy Skins.
- Clicking the Star balance in the top bar or "Top Up" opens the Top-Up Modal:
  - Offer ONLY ONE fixed starter package: "Paket Hemat: 6★ = Rp 10.000". Do NOT add other fixed tier packages (no 20k, 50k, 100k preset cards).
  - Below it, provide a "Custom Star Top-Up" input where the user types any desired number of Stars (minimum 6).
  - Automatically calculate and display the IDR price in real-time using the rate: Math.ceil((stars * (10000 / 6)) / 100) * 100 (so 6★ = Rp 10.000, 12★ = Rp 20.000, 10★ = Rp 16.700, etc.).
  - Include a simulated QRIS / E-Wallet checkout confirmation modal that credits the purchased Stars to the player's balance and persists in localStorage.

3. Gacha Machine & Skin Shop:
- Toolbar on Home: Filter by Player Mode (All / 1P / 2P), Search bar, and a "Mesin Gacha" banner.
- Gacha Screen has two machines (requires Top-Up Stars):
  - "Gacha Game Baru (5★ per spin)": Unlocks 1 random locked mini-game (no duplicates) with an animated capsule reveal.
  - "Gacha Skin (3★ per spin)": Drops a random skin (Common/Rare/Epic/Legendary) for the mini-games; duplicate skins refund 1★.
- Pre-Game Lobby for every game: Shows game title, Level/High Score, "PLAY (1P vs AI)" button, "Play Together (2P Local)" button, Difficulty selector (Easy/Medium/Hard), and tabs for LEVEL, MODE, and SHOP (TOKO) where players can buy/equip skins directly using Stars (2★ to 12★).

4. Initial 3 Fully Playable Mini-Games (Unlocked by default):
- "Stack & Serve": Timing & physics stacking game—drop burgers/cafe cups onto a moving tray to build the tallest tower without toppling. Supports 1P high-score and 2P alternating/split duel, plus equippable food/cup skins.
- "Hexa Territory": Turn-based strategy board game on a hexagonal grid—place tiles and capture adjacent opponent tiles (1P vs Smart AI or 2P pass-and-play), with equippable board/tile skins.
- "Bounce Pinball": Retro tabletop arcade pinball with flippers, bumpers, combo multipliers, and 3 balls per round, with equippable ball & table theme skins.

Also display 5 locked upcoming mini-game cards ("Connect 4", "Rhythm Barista", "Drift Meja Mini", "Laser Mirror", "Memory Flip Duel") so the Gacha Machine has games to unlock (show a clean playable placeholder or mini-version when unlocked until expanded). Persist all stars, top-up history, unlocked games, and skins in localStorage.
```

---

### Prompt Tahap 2 — Menambah / Menyempurnakan Game Terkunci (Satu per Satu)

Setelah Prompt Tahap 1 berjalan dengan baik, gunakan prompt ini untuk mengisi game yang masih berstatus placeholder:

```text
Upgrade the locked/unlocked mini-game "[NAMA GAME, misal: Connect 4 / Rhythm Barista]" in the existing "Kafe Arcade" hub into a full, polished playable game:
- Keep the existing pre-game lobby (1P vs AI, 2P local, Easy/Medium/Hard difficulty, and SHOP skins).
- Implement full gameplay mechanics for [jelaskan singkat mekaniknya, misal: "4-in-a-row coin drop with smooth gravity animation and win-line highlight"].
- Connect the equipped skins from the SHOP tab so changing skins visibly changes the in-game visuals/colors.
- Save high scores and match stats to localStorage.
```
