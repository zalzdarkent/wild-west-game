# Penilaian Gameplay, UI/UX, Aset, dan Efek: Wild West Arcade

Tanggal: 24 Desember 2026

## Cara penilaian

- Dimainkan di browser pada ukuran HP (390×844), dicek sebagian di desktop (1440×900), dan dilengkapi dengan membaca kode.
- Sesinya singkat. Hanya Quick Draw yang dimainkan sampai rondenya habis.
- Suara tidak dinilai karena tidak bisa didengar saat pengujian.
- Nilai 1–10 adalah penilaian subjektif, bukan hasil uji dengan pemain.

## Kesimpulan

**Gameplay secara keseluruhan biasa saja, sebagian membosankan.** Fondasinya ada (fisika billiard, AI Hexa, tema yang konsisten), tetapi game belum punya alasan kuat untuk dimainkan berulang.

**5 game berbayar belum layak dijual** karena gamenya belum dibuat.

| Game | Akses | Nilai | Status |
|---|---|---|---|
| Cafe Billiard 8-Ball | Gratis | 7/10 | Bagus |
| Prairie Archery | Gratis | 6/10 | Lumayan |
| Hexa Territory | Gratis | 6/10 | Lumayan |
| Saloon Quick Draw | Gratis | 5/10 | Biasa |
| Bounce Pinball | Gratis | 4/10 | Membosankan |
| Saloon Dart Throw | Gratis | 4/10 | Membosankan |
| Connect 4 | 5★ | 1/10 | Placeholder |
| Rhythm Barista | 5★ | 1/10 | Placeholder |
| Drift Meja Mini | 5★ | 1/10 | Placeholder |
| Laser Mirror | 5★ | 1/10 | Placeholder |
| Memory Flip Duel | 5★ | 1/10 | Placeholder |

---

## Game gratis

### 1. Cafe Billiard 8-Ball (7/10)

**Yang bagus**
- Bidik dengan tarik stik terasa natural, ada garis bidik dan bola bayangan.
- Break menyebar dengan wajar, dan AI bisa memasukkan bola.
- Ada aturan solid/stripe, mode lawan AI, dan 2 pemain lokal.
- Visual mejanya paling rapi di antara semua game.

**Kurangnya**
- Meja kecil di HP (sekitar 362×200 piksel), sehingga bola sulit dilihat.
- Saat label pemain memanjang, baris atas turun dan meja ikut bergeser.
- Teks "Pukulan Break! Tarik stik untuk membidik" masih tampil setelah break dimulai.

**Saran:** putar meja menjadi vertikal di HP, dan beri tinggi tetap pada baris skor.

### 2. Prairie Archery (6/10)

**Yang bagus**
- Kontrol tarik lalu lepas mudah dipahami.
- Ada angin, lintasan bantu, 8 anak panah, dan target bergerak di tingkat Sedang dan Sulit.

**Kurangnya**
- Area main dan target sangat kecil di HP.
- Setiap tembakan terasa sama. Tidak ada jenis target, jarak, atau rintangan baru.
- Latar di dalam game sangat polos dibanding gambar sampulnya.

**Saran:** tambah jarak target yang berubah, balon bonus, dan kamera yang mengikuti panah.

### 3. Hexa Territory (6/10)

**Yang bagus**
- Aturan gandakan atau lompat sederhana tetapi butuh berpikir.
- Petak tujuan diberi warna berbeda, jadi langkah yang sah jelas.
- AI berbeda per tingkat: Mudah sering acak, Sedang mengambil langkah terbaik saat itu, Sulit memperhitungkan balasan lawan.

**Kurangnya**
- Tampilan datar dan polos, tidak terasa bertema Wild West.
- Perebutan petak minim efek, padahal itu momen terpentingnya.
- Hanya satu bentuk papan.
- Teks petunjuk di bawah papan nyaris tidak terbaca karena latar gelap.

**Saran:** animasi petak berbalik satu per satu, beberapa variasi papan, dan penanda langkah terakhir AI.

### 4. Saloon Quick Draw (5/10)

**Yang bagus**
- Konsepnya cepat dipahami: tembak bandit (100) dan botol (180), hindari bintang sheriff (-150).
- Ada peluru 6 butir, isi ulang, kombo, dan batas waktu 45 detik.
- Layar "Waktu Habis" jelas, dengan tombol main lagi.

**Kurangnya**
- Hanya 3 jenis target di posisi yang sudah ditentukan.
- Lama target muncul ditetapkan per tingkat kesulitan, sehingga ronde tidak terasa memuncak.
- Area main pendek di HP dan banyak ruang layar terbuang.
- Targetnya bentuk sederhana, bukan karakter koboi seperti yang dijanjikan tema.

**Saran:** gelombang yang makin cepat, target bergerak, target bonus langka, dan area main yang lebih tinggi.

### 5. Bounce Pinball (4/10)

**Yang bagus**
- Pelontar, dua flipper, 3 bola, kombo sampai x5.
- Ada jejak bola, partikel, dan angka skor melayang di bumper.

**Kurangnya**
- Satu meja statis: 5 bumper dan 2 pelontul samping.
- Tidak ada ramp, target jatuh, lampu misi, multiball, atau jackpot, sehingga pemain tidak punya tujuan selain skor.
- Banyak area meja kosong.
- Visualnya lingkaran dan garis polos.

**Saran:** tambah minimal satu misi (misalnya nyalakan 3 lampu untuk multiball) dan satu ramp.

### 6. Saloon Dart Throw (4/10)

**Yang bagus**
- Papan 20 sektor digambar rapi, dengan skor Double, Triple, dan Bullseye.
- Ada mode 2 pemain lokal.

**Kurangnya**
- Permainannya hanya dua kali tap mengikuti garis yang bergerak. Tingkat kesulitan hanya mengubah kecepatan garis.
- Hanya 6 lemparan.
- **Tombol "Main (1P vs AI)" menyesatkan: tidak ada AI.** Pemain bermain sendirian.

**Saran:** tambah AI atau ganti labelnya, lalu tambah mode 301 agar ada target dan strategi.

---

## Game berbayar (dibuka dengan bintang)

Connect 4, Rhythm Barista, Drift Meja Mini, Laser Mirror, dan Memory Flip Duel **memakai satu komponen yang sama** (`src/games/preview-mini/PreviewMiniGame.tsx`):

- Grid 4×3, ketuk kotak bertanda ★, 10 ronde.
- Salah ketuk mengurangi 15 poin.
- Bedanya hanya judul, teks, dan warna skin.
- Pilihan 2 pemain tidak berpengaruh: tidak ada giliran atau pemain kedua.

Rhythm Barista dibuka dan dicoba di browser setelah membayar 5★ di gacha. Empat lainnya dipastikan dari kode.

### Apakah layak dibayar? Tidak.

- Lobi menjanjikan balapan drift, puzzle cermin, game irama, dan seterusnya. Tidak satu pun ada.
- Label "Mini-Preview (Tahap 1)" baru terlihat setelah bintang terpakai.
- Game gratis jauh lebih bagus daripada game berbayar.
- Gacha acak, jadi pemain juga tidak bisa memilih game yang diinginkan.

### Harga

| Kebutuhan | Bintang | Perkiraan harga |
|---|---|---|
| Paket minimal (cukup 1 game, sisa 1★) | 6★ | Rp10.000 |
| Membuka semua 5 game | 25★ | Rp41.700 |
| 1 kali gacha skin | 3★ | Rp5.000 (harga proporsional) |

Jika dijual dalam keadaan sekarang, risikonya keluhan, permintaan uang kembali, dan hilangnya kepercayaan.

### Sistem pembayaran

Top up belum memakai pembayaran sungguhan. Tombol konfirmasi langsung menambah bintang tanpa ada uang yang diproses. Data bintang juga disimpan di `localStorage`, sehingga bisa diubah pemain. Keduanya harus dibereskan di sisi server sebelum berjualan.

---

## UI dan UX

**Yang bagus**
- Tema Wild West konsisten: huruf, warna, latar kota, dan bingkai kartu.
- Hub mudah dipakai, ada filter 1P/2P dan pencarian.
- Alur pilih game, lobi, lalu main cukup jelas.
- Tersedia dua bahasa dan mode terang/gelap (mode gelap tidak diuji).

**Kurangnya**
- **Bug paling serius:** tombol Lobi, Restart, skor, timer, dan giliran tidak terlihat di layar permainan, di HP maupun desktop. Tombolnya masih bisa diklik tetapi tertutup lapisan dekorasi latar.
  - Perbaikan yang sudah dicoba di browser: `.main-content { position: relative; z-index: 1; }`. HUD layar permainan muncul kembali.
- Tombol kembali di halaman gacha serta tab Level/Mode/Toko di lobi tertutup atau pudar.
- Di HP, header memakan dua baris, sementara area main kecil.
- Ikon situs (`favicon.ico`) tidak ada, menghasilkan error 404.

## Aset

- Gambar sampul berupa ilustrasi hangat dan menarik.
- Di dalam game hanya bentuk vektor datar. Selisih kualitasnya besar, sehingga ekspektasi pemain tidak terpenuhi.
- Sebaiknya latar, meja, target, dan karakter di dalam game memakai gaya ilustrasi yang sama dengan sampul.
- Skin hanya mengganti warna, sehingga kurang menarik untuk dibeli.

## Efek dan suara

- Sudah ada partikel, angka skor melayang, jejak bola pinball, serta guncangan dan kilatan tembakan di Quick Draw (dari kode).
- Efek masih tipis untuk momen penting: menang, kombo besar, bullseye, dan perebutan petak.
- Efek suara dibuat prosedural dengan Web Audio. Tidak ditemukan musik latar di kode.

## Daya tarik jangka panjang

- "Level 1/20" hanya angka dari skor dan jumlah main. Tidak membuka apa pun.
- Tidak ada misi harian, pencapaian, papan peringkat, atau hadiah bintang dari bermain (tidak ditemukan saat pengujian).
- Pemain tidak punya cara mendapat bintang selain top up (dan refund 1★ dari skin duplikat).

---

## Urutan perbaikan yang disarankan

| Prioritas | Pekerjaan | Perkiraan beban |
|---|---|---|
| 1 | Perbaiki HUD yang tertutup dekorasi | Sangat kecil |
| 2 | Tandai 5 game placeholder "Segera Hadir" dan hentikan penjualannya | Kecil |
| 3 | Tambah AI di Dart atau ganti labelnya | Kecil–sedang |
| 4 | Perbaiki ukuran area main di HP | Sedang |
| 5 | Buat Connect 4 sungguhan sebagai game berbayar pertama | Sedang |
| 6 | Perkaya Pinball, Quick Draw, dan Dart | Sedang–besar |
| 7 | Samakan kualitas aset dalam game dengan sampul, tambah efek dan musik | Besar |
| 8 | Progres yang membuka hadiah dan bintang gratis dari bermain | Sedang |
| 9 | Pembayaran sungguhan dengan saldo di server | Besar |

**Syarat minimal sebelum berjualan:** nomor 1, 2, dan 9, serta setiap game yang dijual harus benar-benar jadi dan lebih menarik daripada game gratis.
