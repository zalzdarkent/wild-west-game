# Daftar Ide Game Baru — Wild West Arcade

Dokumen ini berisi daftar rancangan **6 mini-game otentik bertema Wild West** yang dirancang selaras dengan gaya **cat air + garis tinta halus** (*hand-painted watercolor with fine ink lines*), tampilan layar penuh tanpa kotak, serta sistem penonton reaktif (`SaloonCrowdStage`).

> **Catatan Pembuatan Aset Gemini Web:**
> - Untuk setiap prompt, lampirkan salah satu cover game Wild West yang sudah ada (mis. `public/assets/games/saloon-quick-draw.jpg`) agar gaya lukisan cat airnya seragam.
> - Sprite dengan latar `#FF00FF` dapat diproses otomatis menjadi PNG transparan dengan `scripts/process_assets.py`.

---

## 1. Five Finger Fillet (`five-finger-fillet`)

Permainan klasik meja bar koboi (terinspirasi dari RDR2) versi komik cat air yang aman tanpa darah: menusukkan ujung pisau tumpul/belati kayu secara ritmis ke sela-sela jari yang terbentang di atas meja saloon.

- **Mode:** `1P` (Endless / Time Attack) & `1P vs AI` / `2P` (Bergantian atau Split-Screen)
- **Sudut Pandang:** Top-down miring (*First-person looking down at wooden saloon table*)

### Aturan Main (Rules)
1. Pemain memiliki **5 celah jari** (kiri ibu jari sampai kanan kelingking, dilabeli tombol `1–5` atau tap langsung di celah).
2. Pola tusukan muncul sebagai urutan ritmis (misal: `1-2-1-3-1-4-1-5`, lalu makin cepat tiap ronde).
3. **Menang / Skor:** Setiap tusukan tepat di celah memberi `+100` (dikalikan *streak* kombo). Menyelesaikan 1 putaran pola memberi bonus `+300` dan menaikkan tempo.
4. **Salah / Kena Jari:** Jika pemain menekan celah yang salah atau meleset ke jari, jari terangkat kaget dengan efek komik `"OUCH!"` dan nyawa berkurang **1** (total 3 nyawa; di mode Duel 2P, pemain dengan nyawa habis duluan kalah).
5. **Tingkat Kesulitan:**
   - **Mudah:** Tempo lambat, 3 nyawa, jeda antar ronde panjang.
   - **Sedang:** Tempo naik bertahap, pola bolak-balik.
   - **Sulit:** Tempo cepat + pola acak mendadak (*mirror pattern*).

### Mekanik & Kontrol
- **Desktop:** Tombol angka `1 2 3 4 5` atau `A S D F G` / klik langsung di celah target yang menyala.
- **Mobile:** Tap langsung di area celah jari yang menyala dengan cincin indikator ritme (*timing ring*).
- **Animasi:** Pisau berayun cepat ke titik celah, meninggalkan bekas goresan tipis di kayu meja; saat meleset, tangan tersentak naik dengan ikon bintang komik.

### Efek Suara (SFX)
| Momen | Resep / Karakter Suara |
|---|---|
| Tusukan tepat di kayu | `noise` bandpass `1400 Hz` (`0.03s`) + `tone` triangle `190 → 95 Hz` (ketukan kayu renyah) |
| Tusukan kombo cepat | Nada ketukan naik tipis tiap hit beruntun |
| Selesai 1 putaran pola | Arpeggio saloon brass/chime singkat |
| Kena jari (`OUCH!`) | `tone` sawtooth turun `320 → 140 Hz` + tepukan meja (`lowpass 400 Hz`) |
| Reaksi Penonton | `hit` saat 1 pola selesai, `big` saat *streak* x10, `miss` saat kena jari |

### Prompt Aset Gemini Web
- **Cover (`public/assets/games/five-finger-fillet.jpg`, 4:3):**
  ```text
  Same art style as the attached image: hand-painted watercolor with fine ink lines, warm Wild West saloon colors. No text, no letters, no numbers, no watermark. Dramatic close-up angled top-down view of a weathered wooden saloon table lit by a warm oil lantern, a cowboy's hand spread flat on the wood with a shiny steel Bowie knife poised mid-air between two fingers, tiny knife nick marks on the oak planks, beer mugs blurred in the background.
  ```
- **Background Meja Saloon (`bg.jpg`, 16:9):**
  ```text
  Same art style as the attached image: hand-painted watercolor with fine ink lines, warm Wild West saloon colors. No text, no letters, no numbers, no watermark. Wide 16:9 top-down angled view of a scratched dark oak saloon tabletop surface filling the frame, warm lantern glow from the top-left, a wooden beer mug and scattered playing cards at the far corners. Keep the entire centre of the table completely empty. No hands, no knives.
  ```
- **Tangan Terbentang (`hand-flat.jpg`, sprite):**
  ```text
  Same art style as the attached image: hand-painted watercolor with fine ink lines, warm Wild West saloon colors. No text, no letters, no numbers, no watermark. Straight top-down view of a cowboy's left hand spread wide flat with fingers separated evenly, worn leather cuff at the wrist leaving the bottom edge. Isolated on a perfectly flat solid magenta #FF00FF background, no shadow, no table, fully visible with margin around it, no white border.
  ```
- **Pisau Koboi (`knife.jpg`, sprite):**
  ```text
  Same art style as the attached image: hand-painted watercolor with fine ink lines, warm Wild West saloon colors. No text, no letters, no numbers, no watermark. A classic Wild West Bowie knife with brass guard and wooden handle held vertically, sharp blade pointing straight down. Isolated on a perfectly flat solid magenta #FF00FF background, no shadow, no hand, fully visible with margin around it, no white border.
  ```
- **Penonton (`crowd`):** Memakai `saloon-crowd/` (`bartender.png`, `cowboy.png`, `gambler.png`) yang sudah ada!

---

## 2. High Noon Duel (`high-noon-duel`)

Duel koboi 1v1 klasik di jalan berdebu saat matahari terbenam. Menguji kesabaran, ketenangan, dan refleks sepersekian detik.

- **Mode:** `1P vs AI` (5 Lawan berurutan dari Penjahat sampai Sheriff) & `2P Lokal`
- **Sudut Pandang:** Side-view sinematik (*letterbox* jalan kota koboi)

### Aturan Main (Rules)
1. Kedua koboi berdiri saling berhadapan di jalan utama kota.
2. Pemain menunggu hitungan acak (`2–6 detik`) dengan suara detak jam / angin padang pasir hingga muncul tanda besar **`DRAW!`**.
3. **Menang Ronde:** Siapa yang menekan tombol tembak paling cepat setelah `DRAW!` menang ronde (Best of 3 atau 5 ronde).
4. **Curi Start (Foul):** Menekan tombol sebelum `DRAW!` muncul langsung dianggap **kalah ronde** (*Disqualified / Jammed Gun*).
5. **Tingkat Kesulitan AI:**
   - **Mudah:** Reaksi AI `420–560 ms`.
   - **Sedang:** Reaksi AI `270–380 ms`.
   - **Sulit:** Reaksi AI `175–240 ms` (nyaris secepat kilat).

### Mekanik & Kontrol
- **1P:** Klik/Tap di mana saja atau tekan `Spasi` saat `DRAW!` muncul.
- **2P Lokal:** Pemain 1 tekan `A` (atau tap sisi kiri layar), Pemain 2 tekan `L` (atau tap sisi kanan layar).
- **Juice:** Layar menyempit sinematik (*letterbox* hitam tipis atas-bawah) saat fase tegang (*staredown*), kilatan api revolver + gerak lambat singkat (*slow-mo*) saat tembakan penentu dilepaskan.

### Efek Suara (SFX)
| Momen | Resep / Karakter Suara |
|---|---|
| Fase tegang (*Staredown*) | Angin padang pasir pelan (`lowpass 280 Hz`) + detak jam kayu pelan tiap `0.8s` |
| Sinyal `DRAW!` | Lonceng gereja / lonceng besi keras (`880 Hz` + `1320 Hz` metalik) |
| Tembakan duel | Pakai sampel `gunshot-revolver.mp3` yang sudah ada |
| Curi start (`FOUL`) | Bunyi klik pelatuk macet (`dryFire`) + nada turun |
| Reaksi Penonton | `big` saat menang duel cepat (`< 250ms`), `miss` saat curi start |

### Prompt Aset Gemini Web
- **Cover (`public/assets/games/high-noon-duel.jpg`, 4:3):**
  ```text
  Same art style as the attached image: hand-painted watercolor with fine ink lines, warm Wild West colors. No text, no letters, no numbers, no watermark. Dramatic golden-hour high-noon standoff on a dusty Wild West town street: two cowboy gunslingers facing each other from opposite sides, hands hovering near their holstered revolvers, wooden saloon porches on both sides, a tumbleweed rolling in the golden dust.
  ```
- **Background Jalan Kota (`bg.jpg`, 16:9):**
  ```text
  Same art style as the attached image: hand-painted watercolor with fine ink lines, warm Wild West colors. No text, no letters, no numbers, no watermark. Wide 16:9 side-view of an empty dusty Wild West main street at golden sunset: wooden saloon and sheriff buildings lined along the back, flat sandy dirt road in the foreground, dramatic orange-gold sky. Completely empty street with no people, no horses, no guns.
  ```
- **Sprite Koboi Kiri & Kanan (`cowboy-left.jpg`, `cowboy-right.jpg`, sprite):**
  ```text
  Same art style as the attached image: hand-painted watercolor with fine ink lines, warm Wild West colors. No text, no letters, no numbers, no watermark. Full-body side view of a rugged Wild West gunslinger standing in a tense standoff pose facing right, brown duster coat, cowboy hat, hand hovering just above a holstered revolver. Isolated on a perfectly flat solid magenta #FF00FF background, no shadow, no ground, fully visible with margin around it, no white border.
  ```
  *(Untuk lawan kanan, ganti `facing right` menjadi `facing left` dan pakai jas hitam/merah marun.)*
- **Penonton Bersembunyi di Beranda (`crowd-porch.jpg`, sprite):**
  ```text
  Same art style as the attached image: hand-painted watercolor with fine ink lines, warm Wild West colors. No text, no letters, no numbers, no watermark. A group of 4 nervous Wild West townsfolk peeking out from behind wooden saloon barrels and porch posts, watching a street duel with wide eyes and raised hands. Isolated on a perfectly flat solid magenta #FF00FF background, no shadow, no ground, fully visible with margin around it, no white border.
  ```

---

## 3. Horseshoe Toss (`horseshoe-toss`)

Permainan klasik halaman belakang saloon: melempar tapal kuda besi ke tiang pasak kayu/besi di kotak pasir berdebu.

- **Mode:** `1P` (10 Lemparan) & `1P vs AI` / `2P Lokal` (5 Ronde × 2 Tapal Kuda)
- **Sudut Pandang:** Semi-3D dari belakang pelempar menghadap kotak pasir (*over-the-shoulder / angled range*)

### Aturan Main (Rules)
1. Setiap pemain melempar **2 tapal kuda per ronde** (total 5 ronde).
2. **Sistem Poin:**
   - **Ringer** (tapal kuda melingkari pasak, jarak ≤ 12 px): `+3 poin` (atau `+100`).
   - **Leaner / Dekat** (jarak ≤ 32 px): `+2 poin` (atau `+60`).
   - **Masuk Kotak Pasir** (jarak ≤ 65 px): `+1 poin` (atau `+25`).
   - **Luar Kotak:** `0 poin`.
3. Ada angin samping ringan yang memengaruhi lintasan lemparan.

### Mekanik & Kontrol
- **Tarik & Lempar (Drag & Release) atau 2-Tap Power:**
  - Drag dari bawah ke arah pasak untuk menentukan sudut kiri-kanan dan kekuatan lemparan (atau meter ayun vertikal + horizontal).
- **Fisika:** Tapal kuda berputar (*spin*) di udara, membesar-mengecil sesuai perspektif kedalaman, lalu memantul/menggeser sedikit di pasir saat mendarat.

### Efek Suara (SFX)
| Momen | Resep / Karakter Suara |
|---|---|
| Lempar tapal kuda | Desingan logam berat (`noise` bandpass `600 → 1100 Hz`, `0.15s`) |
| Kena pasir (*Sand thud*) | `noise` lowpass `450 Hz` (`0.12s`) + gesekan pasir lembut |
| **Ringer** (kena tiang besi!) | Denting besi nyaring (`tone` sine `1450 Hz` + `2180 Hz` resonansi panjang `0.45s`) |
| Reaksi Penonton | `big` saat *Ringer*, `hit` saat masuk kotak pasir, `miss` saat keluar kotak |

### Prompt Aset Gemini Web
- **Cover (`public/assets/games/horseshoe-toss.jpg`, 4:3):**
  ```text
  Same art style as the attached image: hand-painted watercolor with fine ink lines, warm Wild West colors. No text, no letters, no numbers, no watermark. Angled close-up of a rustic wooden sandbox pit behind a Wild West saloon, an iron stake driven into the sand with a weathered iron horseshoe wrapped cleanly around it, another horseshoe resting nearby in the dust, warm afternoon sunlight.
  ```
- **Background Halaman Belakang Saloon (`bg.jpg`, 16:9):**
  ```text
  Same art style as the attached image: hand-painted watercolor with fine ink lines, warm Wild West colors. No text, no letters, no numbers, no watermark. Wide 16:9 angled view looking down a dusty Wild West saloon backyard yard toward a flat empty sandy horseshoe pit in the upper-middle, wooden ranch fence and desert mesas in the distance, wooden barrels on the far left and right edges. No horseshoes, no stakes, no people.
  ```
- **Sprite Tapal Kuda & Pasak (`horseshoe-p1.jpg`, `horseshoe-p2.jpg`, `stake.jpg`, sprite):**
  ```text
  Same art style as the attached image: hand-painted watercolor with fine ink lines, warm Wild West colors. No text, no letters, no numbers, no watermark. A single weathered forged-iron horseshoe seen from an angled top-down view, subtle brass tint on the rim. Isolated on a perfectly flat solid magenta #FF00FF background, no shadow, no ground, fully visible with margin around it, no white border.
  ```
- **Penonton (`crowd`):** Bisa memakai `prairie-crowd/` (`crowd-left.png` & `crowd-right.png`) atau `saloon-crowd/`!

---

## 4. Liar's Dice (`liars-dice`)

Permainan adu gertak dadu paling ikonik di bar Wild West (RDR1). Pemain harus membaca peluang sekaligus menggertak lawan.

- **Mode:** `1P vs AI` (1 Lawan atau Meja 3 Pemain) & `2P Lokal` (*Pass & Play* dengan layar tutup giliran)
- **Sudut Pandang:** Meja bar saloon *angled top-down*

### Aturan Main (Rules)
1. Setiap pemain memulai dengan **5 dadu** di balik gelas kulit masing-masing (hanya bisa melihat dadu sendiri).
2. Di awal ronde, semua pemain mengocok dadu secara bersamaan.
3. Pemain bergiliran menebak jumlah minimal suatu angka dadu di **seluruh meja** (misal: *"Ada 4 buah angka 5"*).
   - Catatan: Angka `1` (*Wild/Ace*) dapat dihitung sebagai angka apa saja (opsional sesuai aturan klasik).
4. Pemain berikutnya harus memilih:
   - **Naikkan Tawaran (*Raise*):** Jumlah lebih banyak (misal `5 buah angka 2`) atau angka lebih tinggi dengan jumlah sama (`4 buah angka 6`).
   - **Tuduh Bohong (`LIAR!`):** Semua gelas dibuka dan dadu dihitung!
     - Jika jumlah asli **kurang** dari tebakan, penebak kalah **1 dadu**.
     - Jika jumlah asli **cukup atau lebih**, penuduh kalah **1 dadu**.
5. Pemain yang dadunya habis duluan kalah.

### Mekanik & Kontrol
- Klik/Tap tombol **Kocok Gelas**, lalu pilih **Jumlah** & **Mata Dadu** dengan tombol `+ / -`, atau tekan tombol merah **`LIAR!`**.
- Gelas kulit beranimasi bergetar saat dikocok dan terangkat serempak saat pembuktian.

### Efek Suara (SFX)
| Momen | Resep / Karakter Suara |
|---|---|
| Kocok dadu dalam gelas | 5–7 ketukan kayu/tulang cepat acak (`bandpass 1600–2800 Hz`) |
| Meletakkan gelas ke meja | `tone` low `110 → 65 Hz` + `noise` pendek |
| Menaikkan tawaran | Klik koin kayu (`tone` triangle `520 Hz`) |
| Buka gelas (`LIAR!`) | Drum roll pendek + lonceng ketegangan |
| Reaksi Penonton | `big` saat tuduhan `LIAR!` berhasil, `miss` saat salah tuduh |

### Prompt Aset Gemini Web
- **Cover (`public/assets/games/liars-dice.jpg`, 4:3):**
  ```text
  Same art style as the attached image: hand-painted watercolor with fine ink lines, warm Wild West saloon colors. No text, no letters, no numbers, no watermark. Close-up of a worn wooden saloon card table lit by a warm lantern, two stitched brown leather dice cups and five ivory-colored wooden dice scattered on the table, brass coins beside them.
  ```
- **Background Meja Kartu (`bg.jpg`, 16:9):**
  ```text
  Same art style as the attached image: hand-painted watercolor with fine ink lines, warm Wild West saloon colors. No text, no letters, no numbers, no watermark. Wide 16:9 angled top-down view of a green-felt and dark oak Wild West saloon gambling table, warm lantern light from the top, empty coasters and poker chips near the edges. Keep the centre completely empty. No dice, no cups, no cards.
  ```
- **Gelas Kulit & Dadu (`cup.jpg`, `dice.jpg`, sprite):**
  ```text
  Same art style as the attached image: hand-painted watercolor with fine ink lines, warm Wild West saloon colors. No text, no letters, no numbers, no watermark. A single rustic stitched brown leather dice cup standing upside-down on its rim, angled front view. Isolated on a perfectly flat solid magenta #FF00FF background, no shadow, no ground, fully visible with margin around it, no white border.
  ```

---

## 5. Lasso Wrangler (`lasso-wrangler`)

Permainan ketangkasan peternak koboi: memutar tali laso untuk mengumpulkan momentum lalu melemparkannya untuk menjerat target bergerak di peternakan.

- **Mode:** `1P` (60 Detik / Target Gelombang)
- **Sudut Pandang:** Side-view / Diagonal range (seperti Prairie Archery)

### Aturan Main (Rules)
1. Target bergerak melintas dari kanan ke kiri atau zig-zag di arena peternakan:
   - **Anak Sapi Kayu / Target Biasa:** `+100 poin`
   - **Kuda Liar Cepat:** `+200 poin`
   - **Kaktus / Tiang Rintangan:** `-75 poin` (tali tersangkut sebentar)
2. Tahan tombol/layar untuk memutar tali laso di atas kepala (lingkaran bidik membesar lalu menyusut — lepas saat ukuran pas untuk jarak target).
3. Jika jeratan tepat mengenai target, tali mengencang dan menarik target ke arah koboi!

### Mekanik & Kontrol
- **Hold & Release:** Tahan klik/tap untuk memutar laso (semakin lama ditahan, jangkauan lemparan semakin jauh), arahkan kursor ke depan jalur target, lalu lepas untuk melempar jeratan.

### Efek Suara (SFX)
| Momen | Resep / Karakter Suara |
|---|---|
| Memutar laso | Desiran tali berulang ritmis (`bandpass 500–900 Hz` naik-turun) |
| Melempar laso | `noise` sweep cepat (`800 → 2000 Hz`, `0.18s`) |
| Jeratan kena target | Tarikan tali kencang (`tone` `240 → 420 Hz`) + sorakan |
| Tersangkut kaktus | Bunyi putus/tersangkut tumpul (`sawtooth 180 → 90 Hz`) |
| Reaksi Penonton | `big` saat menangkap kuda cepat, `hit` saat target biasa, `miss` saat meleset |

### Prompt Aset Gemini Web
- **Cover (`public/assets/games/lasso-wrangler.jpg`, 4:3):**
  ```text
  Same art style as the attached image: hand-painted watercolor with fine ink lines, warm Wild West colors. No text, no letters, no numbers, no watermark. A Wild West cowboy spinning a coiled hemp rope lasso overhead in a sunlit wooden ranch corral, aiming toward a running wooden practice steer target, desert mesas and dust clouds in the background.
  ```
- **Background Peternakan (`bg.jpg`, 16:9):**
  ```text
  Same art style as the attached image: hand-painted watercolor with fine ink lines, warm Wild West colors. No text, no letters, no numbers, no watermark. Wide 16:9 view of an empty sunlit Wild West ranch corral with wooden split-rail fence in the background, red-rock mesas under warm sky, flat dusty ground in the lower half. No people, no animals, no ropes.
  ```
- **Target Sapi Kayu & Koboi (`target-steer.jpg`, `cowboy-lasso.jpg`, sprite):**
  ```text
  Same art style as the attached image: hand-painted watercolor with fine ink lines, warm Wild West colors. No text, no letters, no numbers, no watermark. Side view of a painted wooden Wild West practice bull target mounted on small rolling wooden wheels, facing left. Isolated on a perfectly flat solid magenta #FF00FF background, no shadow, no ground, fully visible with margin around it, no white border.
  ```

---

## 6. Saloon Blackjack 21 (`saloon-blackjack`)

Permainan kartu klasik meja saloon melawan bandar AI bertopi koboi, cepat dan penuh taktik.

- **Mode:** `1P vs Bandar AI` (menggunakan saldo bintang/koin simulasi tanpa risiko uang asli)
- **Sudut Pandang:** First-person duduk di meja kartu saloon menghadap bandar

### Aturan Main (Rules)
1. Pemain memasang taruhan kecil (`10★`, `25★`, atau `50★`, atau mode gratis `Practice`).
2. Bandar membagikan 2 kartu ke pemain (terbuka) dan 2 kartu ke bandar (1 terbuka, 1 tertutup).
3. Pemain memilih:
   - **HIT:** Tambah 1 kartu.
   - **STAND:** Berhenti dan giliran bandar membuka kartu.
   - **DOUBLE:** Gandakan taruhan dan ambil tepat 1 kartu terakhir.
4. Nilai mendekati **21** tanpa melewati 21 menang (`Blackjack` 2 kartu awal dibayar `1.5x`). Bandar wajib tarik kartu sampai ≥ 17.

### Mekanik & Kontrol
- Klik/Tap tombol taktil **`HIT`**, **`STAND`**, **`DOUBLE`**, atau **`DEAL`**.
- Animasi kartu meluncur dari tumpukan (*deck*) dan berbalik 3D dengan suara gesekan kertas.

### Efek Suara (SFX)
| Momen | Resep / Karakter Suara |
|---|---|
| Membagikan kartu | Gesekan kertas cepat (`noise` highpass `2400 Hz`, `0.045s`) |
| Membalik kartu | Flip lembut (`bandpass 1800 Hz`, `0.05s`) |
| Taruhan koin/bintang | Denting koin kuningan (`tone` `1200` + `1680 Hz`) |
| Menang / `BLACKJACK!` | Fanfare saloon pendek + koin berjatuhan |
| `BUST` (> 21) | Nada turun rendah (`200 → 85 Hz`) |
| Reaksi Penonton | `big` saat `BLACKJACK!`, `hit` saat menang, `miss` saat `BUST` |

### Prompt Aset Gemini Web
- **Cover (`public/assets/games/saloon-blackjack.jpg`, 4:3):**
  ```text
  Same art style as the attached image: hand-painted watercolor with fine ink lines, warm Wild West saloon colors. No text, no letters, no numbers, no watermark. Close-up angled view of a green felt Wild West saloon poker table lit by a warm brass lamp, vintage Ace of Spades and Queen of Hearts cards fanned next to brass star tokens and a leather card deck box.
  ```
- **Background Meja Bandar (`bg.jpg`, 16:9):**
  ```text
  Same art style as the attached image: hand-painted watercolor with fine ink lines, warm Wild West saloon colors. No text, no letters, no numbers, no watermark. Wide 16:9 first-person view across a weathered green-felt and oak Wild West saloon card table, warm saloon interior softly blurred in the back with glowing lanterns. Keep the table surface completely empty. No cards, no coins, no people.
  ```
- **Karakter Bandar Saloon (`dealer.jpg`, sprite):**
  ```text
  Same art style as the attached image: hand-painted watercolor with fine ink lines, warm Wild West saloon colors. No text, no letters, no numbers, no watermark. Waist-up front view of a charismatic Wild West saloon card dealer wearing a dark gambler hat, striped vest, garter armbands on white sleeves, and neat mustache, smiling knowingly behind a card table. Isolated on a perfectly flat solid magenta #FF00FF background, no shadow, no table, fully visible with margin around it, no white border.
  ```

---

## Rekomendasi Prioritas Pengerjaan
1. **High Noon Duel** — paling ikonik, cepat dimainkan, dan mendukung **2P lokal** di satu keyboard/layar.
2. **Five Finger Fillet** — unik, intens, dan sangat memanfaatkan efek suara ritmis + reaksi penonton saloon.
3. **Liar's Dice** — menambah variasi strategi/adu gertak di antara game ketangkasan tembak/panah.

