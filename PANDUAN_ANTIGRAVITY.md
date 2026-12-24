# Panduan Lanjutan: Menyamakan Semua Game dengan Saloon Quick Draw

Untuk dipakai dengan Antigravity CLI. Kerjakan **satu game per sesi**.

## 0. Cara pakai

1. Pilih satu game di bagian 3 atau 4.
2. Generate gambarnya (bagian 2), simpan ke `assets-raw/<folder-game>/` dengan nama yang tertulis.
3. Tempel perintah ini ke Antigravity, ganti bagian dalam `<...>`:

```text
Baca PANDUAN_ANTIGRAVITY.md. Kerjakan game <nama game> saja, ikuti bagian 1 (formula),
bagian game tersebut (bagian 3 atau 4), mekaniknya di bagian 7, suaranya di bagian 8,
dan bagian 5 (cek selesai). Gambar mentah ada di assets-raw/<folder>/.
Contoh acuan: src/games/saloon-quick-draw/QuickDrawEngine.ts.
Kerjakan Tahap A dulu, tunjukkan screenshot, tunggu persetujuanku sebelum Tahap B.
Jangan commit sebelum aku minta.
```

## 1. Formula (pola Quick Draw)

**Prinsip:** begitu masuk game, rasanya masih di dunia yang sama dengan cover-nya.

| Lapisan | Aturan |
|---|---|
| Latar | Ilustrasi cat air + garis tinta, sudut pandang sesuai permainan, bagian tengah kosong |
| Benda permainan | Sprite PNG transparan, dipotong dari latar magenta |
| Tangan / alat | Benda yang dipegang pemain terlihat (pistol, stik, busur, dart) dan bergerak mengikuti input |
| Respons input | Hentakan / ayunan pada alat dalam 1 frame |
| Respons kena | Benda pecah atau bereaksi + partikel + angka skor |
| Respons meleset | Tetap ada jejak (lubang peluru, debu) |
| Keterbacaan | Bidikan bergaris tepi gelap; benda terlarang diberi tanda jelas |

**Aturan teknis**

- Logika, fisika, dan skor lama dipertahankan di Tahap A. Yang diganti `render()` dan hit-test.
- Gambar bersifat opsional: pakai `loadArt()` dan `ready()` seperti di Quick Draw, bentuk lama jadi cadangan.
- **Geometri yang menentukan skor atau fisika tetap digambar kode** (sektor dart, bantalan billiard, dinding pinball). Generator gambar tidak presisi.
- Koordinat memakai ukuran logis canvas (tertulis di tiap game). Setel posisi setelah melihat gambar latar.
- Skin non-default: lapisi latar dengan `soft-light` warna `pal.surface`, seperti Quick Draw.
- Area main mengisi penuh kartu dan membesar mengikuti tinggi layar (lihat `maxWidth` di `QuickDrawGame.tsx`, tanpa `maxWidth` pada canvas, dan `setupHiDPICanvas(..., 2)` agar tidak buram).
- Ikon di HUD harus mirip bendanya (peluru Quick Draw berbentuk selongsong), bukan kotak.
- Tanpa library baru. Canvas 2D dan `engine/particles.ts` sudah cukup.

**Tahap A = tampilan dan rasa. Tahap B = isi permainan.**

## 2. Membuat gambar

Lampirkan **cover game tersebut** (`public/assets/games/<id>.jpg`) di setiap prompt, lalu awali dengan:

```text
[GAYA] Same art style as the attached image: hand-painted watercolor with fine ink lines,
warm Wild West saloon colors. No text, no letters, no numbers, no watermark.
```

Untuk sprite, akhiri dengan:

```text
[MAGENTA] Isolated on a perfectly flat solid magenta #FF00FF background, no shadow, no ground,
fully visible with margin around it, no white border.
```

Jangan minta benda berwarna ungu atau pink, karena akan ikut terpotong.

**Memproses gambar** (butuh `pip install pillow numpy`):

```bash
# latar
python3 scripts/process_assets.py bg assets-raw/<game>/bg.jpg public/assets/ingame/<game>/bg.jpg 1360
# satu benda
python3 scripts/process_assets.py sprite assets-raw/<game>/x.jpg public/assets/ingame/<game>/x.png 360
# benda ke-1 dari tiga yang berjejer (ulangi dengan 0.33 0.66 dan 0.66 1)
python3 scripts/process_assets.py sprite assets-raw/<game>/row.jpg public/assets/ingame/<game>/a.png 360 0 0.33
```

Ekstensi file dari Gemini boleh apa saja; ganti nama sesuai daftar.

---

## 3. Game yang sudah bisa dimainkan

Urutan yang disarankan: Archery, Dart, Pinball, Billiard, Hexa.

### 3.1 Prairie Archery (`prairie-archery`, canvas 720×400)

Kode: `src/games/prairie-archery/`. Busur di (95, 258), tanah di y=340, target di x≈585–615, y≈248.

**Tahap A**
- Latar padang dan mesa dilukis; matahari, kaktus, dan bendera angin lama boleh dihapus, tetapi **bendera angin tetap digambar kode** karena memberi informasi.
- Busur dan tangan berputar mengikuti `aimAngle`; tali tertarik sesuai `power`.
- Anak panah memakai sprite, menancap dan bergetar sebentar di target.
- Target bergoyang saat kena; jerami beterbangan; bullseye memberi kilatan dan jeda 0,1 detik.
- Lintasan bantu tetap ada.

**Tahap B:** jarak target berubah tiap 2 panah, balon bonus yang melintas, burung sebagai rintangan, kamera mengikuti panah.

**Gambar** (`assets-raw/prairie-archery/`)

`bg.jpg`, 16:9
```text
[GAYA] Side view of a golden-hour desert prairie archery range: red-rock mesas in the distance,
a few saguaro cacti, flat dry ground filling the bottom 15% of the image. Wide empty sky and
empty middle ground. No bow, no target, no arrows, no people. Full bleed.
```
`bow.jpg`
```text
[GAYA] Side view of a cowboy's left hand holding a wooden longbow vertically, bow curving to
the right, NO bowstring, no arrow, sleeve leaving the left edge. [MAGENTA]
```
`target.jpg`
```text
[GAYA] A round straw archery target seen at a steep side angle so it looks like a tall narrow
ellipse, concentric rings from centre: gold (20% of height), terracotta (44%), sage green (70%),
cream outer ring (100%). No stand, no arrows. [MAGENTA]
```
`arrow.jpg`
```text
[GAYA] A single wooden arrow lying perfectly horizontal, steel head pointing right,
feather fletching on the left. [MAGENTA]
```

Target digambar setinggi 108 (radius 54) karena zona skornya 11 / 24 / 38 / 54. Tali busur dan penyangga digambar kode.

### 3.2 Saloon Dart Throw (`saloon-dart-throw`, canvas 520×480)

Kode: `src/games/saloon-dart-throw/`. Pusat papan (260, 240), radius 178.

**Tahap A**
- **Papan tetap digambar kode** (sektor harus pas dengan skor). Perkaya: tekstur serat, kawat logam, bayangan.
- Dinding saloon dan bingkai kayu bundar di sekeliling papan memakai gambar.
- Dart menancap memakai sprite (biru/merah untuk P1/AI), bukan titik.
- Tangan memegang dart di bawah, mengayun saat melempar; dart mengecil saat terbang.
- Papan bergetar saat kena; Triple dan Bullseye memberi ledakan partikel dan tulisan besar.

**Tahap B:** mode 301 (skor berkurang, harus pas nol), 3 dart per giliran, AI yang membidik sektor (`aiThrow()` sekarang hanya mengincar tengah), meter tenaga.

**Gambar** (`assets-raw/saloon-dart-throw/`)

`bg.jpg`, 1:1 (setel cover-fit)
```text
[GAYA] Front view of a saloon wall of dark aged wooden planks, oil lanterns at the left and right
edges, a few old blank wanted posters near the corners. The centre is completely empty. No dartboard.
```
`frame.jpg`
```text
[GAYA] Front view, perfectly circular thick wooden ring frame with brass rivets, the inside of the
ring is empty magenta. [MAGENTA]
```
`hand.jpg`
```text
[GAYA] First-person view from behind of a cowboy's right hand pinching a dart, pointing up and
away, sleeve leaving the bottom edge. [MAGENTA]
```
`darts.jpg`
```text
[GAYA] Two throwing darts side by side seen from behind at a slight angle, stuck-in-board pose,
tip pointing up-left: the first with a deep blue feather, the second with a red feather. [MAGENTA]
```

Bagian dalam `frame` magenta, jadi ikut transparan.

### 3.3 Bounce Pinball (`bounce-pinball`, canvas 420×600)

Kode: `src/games/bounce-pinball/`. Lengkung atas pusat (215, 206) radius 191. Bumper: (145,195,r24), (245,188,r24), (195,268,r21), (100,292,r16), (290,292,r16). Flipper panjang 74, poros (114,526) dan (278,526).

**Tahap A**
- Latar meja dilukis (kayu dan felt berhias), **dinding dan rel digambar kode** di atasnya dengan gaya kuningan.
- Bumper memakai sprite, membesar dan menyala saat kena.
- Flipper memakai sprite, berporos di ujung kiri; bola logam dengan kilau.
- Pelontar terlihat tertekan sesuai tenaga; guncangan kecil saat bumper beruntun.

**Tahap B:** 3 lampu huruf untuk multiball, deretan target jatuh, satu ramp, jackpot, papan misi.

**Gambar** (`assets-raw/bounce-pinball/`)

`bg.jpg`, 3:4 lalu dipotong ke 420×600
```text
[GAYA] Straight top-down view of an EMPTY vintage wooden tabletop pinball playfield: aged cream
and terracotta painted surface with faded western ornaments (horseshoes, cactus, stars).
No bumpers, no flippers, no ball, no rails. Full bleed.
```
`bumper.jpg`
```text
[GAYA] Top-down view of one round brass pinball bumper with a terracotta cap and a small star
emblem, perfectly circular. [MAGENTA]
```
`flipper.jpg`
```text
[GAYA] Top-down view of one pinball flipper, perfectly horizontal, thick rounded pivot end on the
left, tapering to the right, polished wood with brass trim. [MAGENTA]
```

Flipper kanan = sprite yang sama dibalik.

### 3.4 Cafe Billiard (`cafe-billiard`, canvas 760×420)

Kode: `src/games/cafe-billiard/`. Rail 38, radius bola 11, radius lubang 19.

**Tahap A**
- **Posisi bantalan, lubang, dan bola tetap dari kode.** Gambar hanya tekstur: kayu untuk rail, felt untuk laken, kuningan untuk sudut.
- Stik memakai sprite dan menghentak saat memukul; kapur biru beterbangan.
- Bola diberi bayangan dan kilau; bola masuk mengecil ke dalam lubang dan muncul di rak bawah.
- Cahaya lampu gantung di tengah meja.
- HP: putar meja menjadi vertikal (ingat ubah koordinat pointer).
- Perbaiki pesan "Pukulan Break!" yang masih tampil setelah break.

**Tahap B:** spin (atas, bawah, samping), pilih lubang untuk bola 8, mode tantangan trik.

**Gambar** (`assets-raw/cafe-billiard/`)

`felt.jpg`, 16:9
```text
[GAYA] Seamless flat top-down texture of green billiard felt cloth painted in watercolor,
even lighting, no objects, no edges.
```
`wood.jpg`, 16:9
```text
[GAYA] Seamless flat top-down texture of polished walnut wood grain running horizontally,
even lighting, no objects.
```
`cue.jpg`
```text
[GAYA] A single billiard cue stick lying perfectly horizontal, blue-chalked tip pointing right,
dark leather grip on the left. [MAGENTA]
```

### 3.5 Hexa Territory (`hexa-territory`, canvas 520×500)

Kode: `src/games/hexa-territory/`. 37 petak runcing-atas, ukuran 34, pusat (260, 250).

**Tahap A**
- Latar meja saloon dengan papan kayu; petak kosong dan bidak memakai sprite.
- Petak yang direbut **membalik satu per satu** (jeda 0,08 detik) dengan bunyi naik.
- Lompat bergerak melengkung dengan bayangan; gandakan tumbuh dari petak asal.
- Tandai langkah terakhir AI. Pindahkan teks petunjuk ke kotak berlatar agar terbaca.

**Tahap B:** 3–4 bentuk papan, petak penghalang, petak bonus, kampanye melawan beberapa tokoh.

**Gambar** (`assets-raw/hexa-territory/`)

`bg.jpg`, 1:1
```text
[GAYA] Straight top-down view of a round-cornered wooden game board on a saloon table, the large
centre area is plain smooth wood, a coffee mug and poker chips only in the far corners.
```
`tiles.jpg`
```text
[GAYA] Three pointy-top hexagon ceramic game tiles in one row with wide gaps, straight top-down:
first plain sandy cream and recessed, second glazed terracotta with a small brass bull head,
third glazed sage green with a small brass star. Regular hexagons. [MAGENTA]
```

---

## 4. Game yang belum dibuat

Ini membuat game baru, bukan mempercantik. Untuk tiap game:

1. Buat `src/games/<id>/<Nama>Engine.ts` dan `<Nama>Game.tsx` (tiru struktur Quick Draw).
2. Tambahkan routing di `src/App.tsx`.
3. Ubah `isFullPlayable: true` di `src/data/games.ts`. Kartu, gacha game, dan skin gacha **otomatis aktif**.
4. Sesuaikan lagi teks gacha dan panduan di `src/i18n/translations.ts` dan `src/components/GuideOverlay.tsx` (sekarang menyebut "Segera Hadir").
5. Pakai `skin.palette`, `recordGameResult`, `SpotlightTour`, dan `sfx` seperti game lain.

**Jangan aktifkan sebelum game-nya benar-benar selesai**, karena pemain membayar 5★.

| Game | Inti permainan | Harus ada agar layak dibayar | Gambar (tambahkan [GAYA], sprite + [MAGENTA]) |
|---|---|---|---|
| Connect 4 (`connect-4`) | 7×6, susun 4; 1P lawan AI dan 2P | AI 3 tingkat (minimax), koin jatuh memantul, garis kemenangan menyala | `bg`: saloon table, empty centre. `frame`: front view wooden 7x6 rack, holes solid magenta. `coins`: two round wooden tokens in a row, terracotta and cream |
| Rhythm Barista (`rhythm-barista`) | 4 jalur D/F/J/K atau tap, not jatuh mengikuti lagu | 3 lagu buatan Web Audio, Perfect/Good/Miss, kombo, cangkir terisi | `bg`: saloon coffee counter, gramophone at the side, empty centre. `notes`: coffee bean, milk drop, sugar cube, cinnamon stick in a row. `cup`: empty coffee mug, front view |
| Drift Meja Mini (`drift-meja-mini`) | Balap tampak atas, drift, 3 lap; 1P lawan AI dan 2P | Fisika drift, 3 lintasan, jejak ban, waktu terbaik | `bg`: top-down wooden saloon table texture. `cars`: two tiny vintage racers top-down, red and green. `props`: mug, donut plate, menu stand, top-down |
| Laser Mirror (`laser-mirror`) | Putar cermin agar sinar mengenai lentera | Minimal 20 level, bintang per level, sinar berpendar | `bg`: wooden puzzle board top-down, empty. `pieces`: brass mirror, lantern emitter, lantern target, wooden block in a row |
| Memory Flip Duel (`memory-flip-duel`) | Cocokkan pasangan; 1P lawan waktu dan 2P | Animasi balik 3D, ukuran 4×4 dan 6×6, AI berdaya ingat terbatas | `bg`: saloon card table. `back`: one ornate card back. `faces`: 8 cards, hat, boot, horseshoe, revolver, cactus, star, whiskey, wagon wheel (dua gambar berisi 4) |

Saran urutan: Connect 4, Memory, Laser Mirror, Rhythm, Drift.

---

## 5. Cek selesai (wajib untuk tiap game)

- [ ] `npm run build` lolos.
- [ ] Dimainkan sampai layar akhir di HP (390×844) dan desktop, dengan screenshot.
- [ ] Tidak ada error konsol.
- [ ] Posisi sprite pas; area klik sesuai gambar.
- [ ] Tetap jalan saat folder `public/assets/ingame/<game>/` tidak ada.
- [ ] HUD dan overlay tur terlihat.
- [ ] Ganti skin tetap ada bedanya.
- [ ] Tiap aksi penting bersuara (bagian 8), tidak pecah, dan diam saat speaker dimatikan.
- [ ] `CHECKLIST_PERBAIKAN.md` diperbarui.

## 6. Di luar gameplay (sebelum berjualan)

Pembayaran sungguhan dengan saldo di server, pengembalian bintang untuk pemain yang sempat membuka game placeholder, dan area main yang lebih besar di HP.

---

## 7. Mekanik lengkap

"Sekarang" diambil dari kode. "Tambahan" adalah **usulan yang belum diuji**: angkanya titik awal, setel setelah dimainkan.
Urutan kesulitan selalu **Mudah / Sedang / Sulit**. Semua game: skor dikirim lewat `recordGameResult`, ada layar akhir dengan "Main Lagi", dan bisa diulang kapan saja.

### 7.0 Saloon Quick Draw (acuan, Tahap B opsional)

**Sekarang:** 45 detik, 6 peluru, isi ulang 0,55 dtk. Bandit 100, botol 180, sheriff -150. Kombo +25 per tingkat (maks 8), meleset mereset kombo. Target tampil 2,4 / 1,85 / 1,4 dtk; muncul tiap 0,95 / 0,72 / 0,52 dtk.

**Tambahan:** 3 gelombang 20 dtk (jeda muncul dikali 1,0 / 0,85 / 0,7); bandit membalas tembak setelah cincin peringatan 0,8 dtk, 3 nyawa; botol emas langka +500; bos di akhir butuh 8 kena.

### 7.1 Prairie Archery

**Sekarang:** 8 panah. Kecepatan = 360 + tenaga x 520, gravitasi 520, tenaga minimal 12%. Angin acak maks 40 / 80 / 120, diacak tiap tembakan. Skor menurut jarak dari pusat: <=11: 100, <=24: 70, <=38: 45, <=54: 25. Target diam / naik turun 20 px / 36 px.

**Tambahan:**
- 4 ronde x 2 panah; jarak target x = 450, 530, 610, 660.
- Syarat lanjut tiap ronde: 70 / 100 / 130 poin. Gagal = selesai.
- Balon melintas tiap 6 dtk: +50 dan +1 panah.
- Bullseye beruntun: pengali x1,5 lalu x2 (maks).
- Burung terbang di tingkat Sulit: kena = panah jatuh.
- Lintasan bantu: 100% / 50% / 25% panjangnya.

### 7.2 Saloon Dart Throw

**Sekarang:** 6 lemparan per pemain, kunci X lalu Y, kecepatan garis 1,8 / 2,5 / 3,35. Bullseye 50, bull 25, ring double dan triple. AI mengincar tengah dengan sebaran 170 / 120 / 75 px.

**Tambahan (mode 301, pilihan selain mode skor):**
- Mulai 301, giliran 3 dart, harus habis pas nol.
- Melewati nol = bust, giliran batal. Mudah: bebas menutup; Sedang dan Sulit: wajib double.
- Batas 10 giliran; sisa terkecil menang.
- AI memilih sasaran: triple 20 jika sisa > 60, selain itu angka yang menutup atau menyisakan 32 / 40. Sebaran tetap dipakai sebagai ketidaktepatan.
- Tenaga: tap ketiga pada meter; di luar zona hijau dart turun 0-40 px.

### 7.3 Bounce Pinball

**Sekarang:** 3 bola, bumper 100/120/160 x kombo (maks x5, hilang setelah 2,6 dtk), gravitasi 620 / 740 / 860.

**Tambahan:**
- **Lampu W-E-S-T** (4 jalur atas): semua menyala = multiball 3 bola selama sampai tersisa 1, skor x2.
- **3 target jatuh** di kiri: 500 per target; semua jatuh = +3000 lalu bangkit.
- **Ramp kanan:** +1000; 3 kali dalam 10 dtk = jackpot 10.000.
- **Misi berurutan:** 15 bumper, lalu 3 target, lalu 2 ramp. Selesai = bola ekstra.
- Bola diselamatkan jika jatuh dalam 8 / 5 / 0 dtk pertama.
- Tilt: tombol guncang, 3 kali dalam 5 dtk mematikan flipper untuk bola itu.

### 7.4 Cafe Billiard

**Sekarang:** 8-ball solid/stripe, ball-in-hand, 1P lawan AI dan 2P, tarik maks 210 px, kecepatan maks 980. **Baca `BilliardEngine.ts` untuk aturan foul dan AI sebelum mengubah.**

**Tambahan:**
- **Spin:** titik kontak pada gambar bola putih. Atas = terus maju setelah tumbukan, bawah = mundur, samping = ubah pantulan bantalan.
- **Sebut lubang** untuk bola 8 (Sedang dan Sulit).
- Panjang garis bidik: penuh + pantulan / sampai bola sasaran / pendek.
- Jam giliran di Sulit: 30 dtk, habis = foul.
- **Mode trik:** 15 susunan tetap, 3 percobaan, 1-3 bintang.

### 7.5 Hexa Territory

**Sekarang:** 37 petak, 3 bidak per pihak. Gandakan (jarak 1) atau lompat (jarak 2), lawan yang bersebelahan direbut. AI: sering acak / langkah terbaik saat itu / memperhitungkan balasan.

**Tambahan:**
- Petak batu (tidak bisa ditempati), petak emas (nilai 2 di akhir), sumur (bidak di sini tidak bisa direbut).
- Kekuatan sekali pakai per ronde: **Dinamit** (kosongkan 1 petak bidak lawan) dan **Sheriff** (1 bidakmu kebal 2 giliran).
- **Kampanye 12 papan:** 4 lawan x 3 papan, bintang menurut selisih petak (1+, 8+, 16+).

### 7.6 Connect 4

- Papan 7x6, bergiliran, klik kolom; 4 sejajar (datar, tegak, miring) menang; penuh = seri. Kolom penuh ditolak.
- AI minimax alpha-beta, kedalaman 2 / 4 / 7; Mudah 30% acak; selalu ambil kemenangan dan blokir kekalahan di Sedang dan Sulit.
- Best of 3, giliran awal bergantian.
- Variasi: **Pop Out** (keluarkan koin sendiri dari dasar) dan jam 10 dtk.
- Skor 1P: 1000 + 25 x petak kosong tersisa, x1 / x1,5 / x2.

### 7.7 Rhythm Barista

- 4 jalur (D F J K atau tap), not turun ke garis; waktu jatuh 2,0 / 1,6 / 1,2 dtk.
- Penilaian: Perfect <=45 ms (300), Good <=100 ms (100), selain itu Miss. Pengali +0,1 per 10 kombo (maks x2).
- Not tahan (susu dituang): tekan sampai ekor habis.
- Cangkir terisi oleh Perfect/Good; bar "rasa" turun 8% per Miss, habis = gagal (Mudah: tidak bisa gagal).
- 3 lagu 60-90 dtk (90, 110, 130 BPM) dari Web Audio. Waktu not **harus** mengacu `AudioContext.currentTime`, bukan frame.
- Sediakan kalibrasi jeda audio. Akhir lagu: nilai S / A / B / C.

### 7.8 Drift Meja Mini

- Kendali: gas, rem, belok (WASD/panah; HP: tombol kiri, kanan, gas).
- Fisika: kecepatan samping diredam (cengkeraman 8); saat tombol drift atau belok tajam, cengkeraman 2.
- Drift > 0,5 dtk mengisi boost; lepas = tambah kecepatan 25% selama 1 dtk.
- 3 lap dengan titik periksa berurutan agar tidak bisa memotong. Keluar lintasan: kecepatan x0,6; tabrak benda: memantul.
- 3 AI mengikuti titik lintasan, kecepatan 85% / 95% / 103%. 2P berbagi layar.
- 3 lintasan, simpan waktu terbaik dan hantu lap terbaik.

### 7.9 Laser Mirror

- Grid 8x8. Ketuk cermin = putar 45 derajat. Sinar dihitung ulang tiap putaran (batasi 64 pantulan agar tidak berputar terus).
- Menang: semua lentera sasaran menyala bersamaan.
- Benda: cermin tetap, balok penghalang, pembelah sinar (level 8+), filter warna (level 14+).
- 20 level sebagai data; bintang: putaran <= optimal = 3, <= optimal+3 = 2, selesai = 1.
- Petunjuk: tunjukkan satu cermin yang benar, mengurangi 1 bintang.
- Tiap level harus diuji bisa diselesaikan (tulis satu tes brute-force).

### 7.10 Memory Flip Duel

- Kartu 4x3 / 4x4 / 6x6. Buka 2; cocok = tetap terbuka dan main lagi, tidak cocok = tertutup setelah 0,9 dtk dan ganti giliran.
- 1P: batas 60 / 90 / 150 dtk; cocok beruntun x2, x3; sisa waktu jadi bonus 10 per dtk.
- AI mengingat kartu yang pernah terbuka dengan peluang 35% / 65% / 90%.
- Kartu khusus (Sulit): **Dinamit** mengacak posisi 4 kartu, **Sheriff** mengintip 1 kartu 2 dtk.
- Ketukan diabaikan selama animasi balik.

---

## 8. Suara gameplay

Acuan: suara Quick Draw di `src/audio/sfx.ts` (`gunshot`, `reload`, `dryFire`, `glassBreak`, `woodHit`, `badgeDing`).

### 8.1 Prinsip

- Suara harus terdengar seperti **bendanya**, bukan "beep". Nada murni hanya untuk logam berdering, musik, dan jingle.
- Lapisan: **serangan** (letupan atau klik) + **badan** (noise tersaring) + **ekor** (gema atau dering).
- Tiap aksi pemain bersuara pada frame yang sama. Meleset juga bersuara.
- Variasikan sedikit tiap kali (frekuensi +-6%) agar tidak terasa diulang.
- Durasi suara mengikuti animasi (contoh: reload 0,55 dtk).

### 8.2 Bahan yang tersedia di `sfx.ts`

| Fungsi | Guna |
|---|---|
| `noise(durasi, tipeFilter, frekuensi, volume, jeda, frekuensiAkhir)` | Letupan, gesekan, pecahan, angin, kayu |
| `tone(frekuensi, durasi, gelombang, volume, jeda, frekuensiAkhir)` | Dentum rendah, dering logam, jingle |
| `click(jeda, frekuensi, volume)` | Benturan logam kecil (mekanisme) |

Aturan volume: puncak gabungan **di bawah 1,0**. `noise` lewat kompresor, `tone` tidak. Suara yang sering berulang (gesekan, pantulan) pakai 0,05-0,2; momen besar 0,3-0,5. Suara dari tumbukan fisika dibatasi (maks 1 kali tiap 40 ms) agar tidak menumpuk.

Semua suara harus lewat `getContext()` supaya tombol mute tetap bekerja. Suara panjang (tali busur ditarik, bola menggelinding) harus bisa dihentikan, termasuk saat keluar dari game.

### 8.3 Daftar suara per game

Resep adalah titik awal dan **belum didengar**. Setel dengan telinga.

**Prairie Archery** (sekarang: `arrowRelease`, `arrowThud`, `stackTopple`)

| Momen | Resep |
|---|---|
| Menarik tali | `noise` bandpass 300-700, pelan, nada derit naik mengikuti `power` |
| Melepas | "twang": `tone` triangle 220→90 0,18 dtk + `noise` highpass 2000 0,06 dtk |
| Panah terbang | desing: `noise` bandpass 1800→700 0,4 dtk, pelan |
| Kena jerami | `noise` lowpass 900→250 0,12 dtk + `tone` 120→60 |
| Bullseye | suara kena + dering 1318 dan 1975 Hz |
| Meleset ke tanah | `noise` lowpass 400 0,15 dtk |
| Balon / angin | letupan `noise` highpass 1500 0,05 dtk / latar `noise` lowpass 300 mengikuti kekuatan angin |

**Saloon Dart Throw** (sekarang: `arrowRelease`, `arrowThud`, `tap`)

| Momen | Resep |
|---|---|
| Kunci X / Y | `click` 2400 / 3000 |
| Lempar | `noise` bandpass 1200→2600 0,14 dtk |
| Menancap | `noise` bandpass 1400 0,03 dtk + `tone` 140→80 0,07 dtk |
| Kena kawat | `click` 4200 + dering 2600 pendek |
| Double / Triple | menancap + 1 / 2 dering naik |
| Bullseye | menancap + lonceng 880 dan 1320 |
| Bust (301) | `tone` sawtooth 200→90 |

**Bounce Pinball** (sekarang: `flipper`, `bumper`, `stackTopple`, `gameOver`)

| Momen | Resep |
|---|---|
| Flipper | solenoid: `noise` lowpass 700 0,04 dtk + `click` 1100 |
| Pelontar | pegas: `tone` 90→300 saat ditahan, `noise` + `click` saat lepas |
| Bumper | lonceng 660 + 1320, naik mengikuti kombo, + `click` |
| Dinding / rel | `click` 1800, volume mengikuti kecepatan |
| Target jatuh | `noise` bandpass 500 0,08 dtk |
| Ramp / jackpot | arpeggio naik / arpeggio + deretan lonceng |
| Bola hilang | `tone` 300→70 0,5 dtk |

**Cafe Billiard** (sekarang: `billiardStrike`, `billiardHit`, `billiardCushion`, `billiardPocket`)

| Momen | Resep |
|---|---|
| Pukulan stik | `noise` bandpass 2200 0,025 dtk + `tone` 190, volume mengikuti tenaga |
| Bola ke bola | `noise` highpass 2500 0,018 dtk + `tone` 2100→1700 0,03 dtk |
| Bantalan | `noise` lowpass 500 0,06 dtk |
| Masuk lubang | kulit: `noise` lowpass 600 0,1 dtk, lalu 2 `click` rendah menggelinding |
| Break | tumpukan 6-8 bola-ke-bola berjarak 8-20 ms |
| Foul | `tone` sawtooth 180→100 |

**Hexa Territory** (sekarang: `hexPlace`, `hexCapture`, `victory`, `gameOver`)

| Momen | Resep |
|---|---|
| Pilih bidak | `click` 1400 pelan |
| Gandakan | keramik: `click` 2200 + `tone` 520 0,08 dtk |
| Lompat | desing pendek, lalu ketuk keramik saat mendarat |
| Rebut | tiap petak berbalik: `click` + nada naik (jeda 0,08 dtk, sama dengan animasi) |
| Dinamit / Sheriff | ledakan (`noise` lowpass 1500→100) / dering lencana |

**Game yang belum dibuat**

| Game | Suara wajib |
|---|---|
| Connect 4 | koin meluncur (`noise` bandpass 900), pantulan kayu 2 kali makin pelan, garis menang (arpeggio) |
| Rhythm Barista | lagu 3 buah, biji kopi, tuang susu (`noise` bandpass panjang), Perfect/Good/Miss berbeda jelas |
| Drift Meja Mini | mesin (`sawtooth` mengikuti kecepatan), decit ban (`noise` bandpass saat drift), tabrak cangkir, hitung mundur |
| Laser Mirror | cermin berputar (`click` ganda), dengung sinar pelan, lentera menyala (akor), level selesai |
| Memory Flip Duel | balik kartu (`noise` highpass 0,08 dtk), cocok (2 nada naik), salah (2 nada turun), dinamit |

**Seluruh aplikasi:** tombol (`click` kayu), buka menu, putar gacha, hadiah langka, menang, kalah.

### 8.4 Suasana dan musik (belum ada)

- Latar saloon per game: gumaman dan derit kayu (volume <= 0,05), angin untuk Archery.
- Musik piano saloon pendek berulang, dibuat dengan Web Audio atau file CC0.
- Tambahkan sakelar **musik** terpisah dari **efek** (sekarang hanya ada satu tombol mute). Musik mulai setelah interaksi pertama.

### 8.5 Rekaman asli (opsional, hasil paling realistis)

- Pakai hanya file berlisensi **CC0** (misalnya dari freesound.org atau kenney.nl, cek lisensi tiap file). Catat sumbernya di `public/assets/sfx/SUMBER.md`.
- Simpan sebagai `public/assets/sfx/<game>/<momen>.mp3` atau `.ogg`, mono, pendek.
- Muat sekali ke `AudioBuffer`; jika file tidak ada, pakai suara buatan kode sebagai cadangan (pola yang sama dengan gambar).

### 8.6 Cek suara

- [ ] Didengar dengan speaker dan earphone.
- [ ] Puncak diukur dengan `OfflineAudioContext`, di bawah 1,0.
- [ ] Tidak menumpuk saat banyak tumbukan.
- [ ] Mute mematikan semuanya, termasuk suara panjang dan musik.
- [ ] Tidak ada suara tersisa setelah keluar dari game.
