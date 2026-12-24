# Wild West Game Art Prompts — Asset Replacement Guide

> Daftar prompt siap pakai untuk mengganti **seluruh 11 ilustrasi cover game** di **Wild West Arcade** agar 100% seragam dengan nuansa **Red Dead Redemption / Frontier Saloon** (menggantikan tema kafe lama).

---

## 1. Aturan Teknis & Lokasi File

- **Rasio Gambar:** `4:3` (landscape) — direkomendasikan `1200×900` atau `1024×768`.
- **Format:** `.jpg` (disarankan dikompres ~80–85% agar loading cepat).
- **Tanpa Perubahan Kode:** Cukup simpan hasil gambar ke folder **`public/assets/games/`** dengan nama file persis di bawah ini — web app otomatis langsung memuatnya!

| # | Game | Path File Tujuan | Status Saat Ini |
|---|---|---|---|
| 1 | Cafe Billiard 8-Ball | `public/assets/games/cafe-billiard.jpg` | Perlu revisi ke tema Saloon |
| 2 | Hexa Territory | `public/assets/games/hexa-territory.jpg` | Perlu revisi ke tema Frontier |
| 3 | Bounce Pinball | `public/assets/games/bounce-pinball.jpg` | Perlu revisi ke tema Saloon |
| 4 | Saloon Quick Draw | `public/assets/games/saloon-quick-draw.jpg` | Baru (masih SVG fallback) |
| 5 | Saloon Dart Throw | `public/assets/games/saloon-dart-throw.jpg` | Baru (masih SVG fallback) |
| 6 | Prairie Archery | `public/assets/games/prairie-archery.jpg` | Baru (masih SVG fallback) |
| 7 | Connect 4 | `public/assets/games/connect-4.jpg` | Perlu revisi ke tema Saloon |
| 8 | Rhythm Barista | `public/assets/games/rhythm-barista.jpg` | Perlu revisi ke tema Saloon Piano/Gramophone |
| 9 | Drift Meja Mini | `public/assets/games/drift-meja-mini.jpg` | Perlu revisi ke tema Stagecoach / Handcar |
| 10 | Laser Mirror | `public/assets/games/laser-mirror.jpg` | Perlu revisi ke tema Tambang Emas & Lentera |
| 11 | Memory Flip Duel | `public/assets/games/memory-flip-duel.jpg` | Perlu revisi ke tema Kartu Bounty / Sheriff |

---

## 2. Master Style Prefix (Wajib Dipakai di Semua Prompt)

Tempelkan blok ini di depan setiap prompt agar **semua 11 gambar terlihat dibuat oleh 1 ilustrator yang sama**:

```text
Cohesive 4:3 hand-painted gouache and ink editorial illustration, Red Dead Redemption 2 inspired Wild West frontier saloon atmosphere, boutique vintage tabletop game box art style, warm golden-hour lantern lighting, rich aged walnut wood grain and weathered parchment tones, palette of charred oak brown, canyon terracotta crimson, desert sage green, dusty sand cream, and antique brass gold, painterly textured brushwork, NO text, NO letters, NO numbers, NO logos, NO UI elements, NO watermark.
```

---

## 3. Prompt per Game (11 Game)

### 1. `cafe-billiard.jpg` — Saloon Billiard 8-Ball
```text
[MASTER STYLE PREFIX]
Scene: An angled three-quarter view of an ornate antique walnut-wood billiard pool table inside a warm sunlit 1890s Wild West saloon, deep weathered green baize felt cloth, hammered brass corner pockets with leather drop nets, gleaming solid and striped billiard balls racked with a black center ball, a white cue ball and carved maple cue stick lined up for a shot, a glowing brass oil lantern and tin whiskey mug resting on the wooden side ledge, dusty golden sunbeams through saloon shutters.
```

### 2. `hexa-territory.jpg` — Hexa Territory (Frontier Gold Claim)
```text
[MASTER STYLE PREFIX]
Scene: An angled close-up of a handcrafted 1890s Wild West wooden hexagonal strategy board resting on a rugged saloon table, interlocking glazed terracotta-crimson and desert-sage ceramic hexagonal tiles, a tiny antique brass sheriff star crown piece resting on the center tile, scattered gold nuggets and a leather pouch beside the board, warm amber kerosene lantern light.
```

### 3. `bounce-pinball.jpg` — Bounce Pinball (Saloon Mechanical Pinball)
```text
[MASTER STYLE PREFIX]
Scene: A charming 19th-century antique brass and walnut wood mechanical tabletop bagatelle pinball cabinet inside a cozy Wild West saloon, gleaming steel ball ricocheting off copper horseshoe bumpers and terracotta pins with tiny golden sparks, carved wooden flippers at the base, warm incandescent lantern glow across the weathered glass cover.
```

### 4. `saloon-quick-draw.jpg` — Saloon Quick Draw (Tembak Target)
```text
[MASTER STYLE PREFIX]
Scene: An angled view of a vintage Wild West wooden saloon shooting gallery booth on a rustic oak bar counter, painted wooden bandit hat target cutouts and amber glass bottles lined up along the back shelf, a small brass star badge target tucked to one side, classic brass-accented cowboy cap revolver resting in the foreground with gentle wisps of smoke and warm golden lantern light.
```

### 5. `saloon-dart-throw.jpg` — Saloon Dart Throw (Lempar Arrow)
```text
[MASTER STYLE PREFIX]
Scene: An angled close-up of a weathered classic bristle dartboard mounted on a dark aged oak wall inside a sunlit Wild West saloon, crimson, sage-green, and cream woven sectors framed by tarnished brass wire dividers, two feathered brass-tipped dart arrows stuck near the golden bullseye center, warm dusty light and soft shadow across the wood planks.
```

### 6. `prairie-archery.jpg` — Prairie Archery (Memanah Padang Rumput)
```text
[MASTER STYLE PREFIX]
Scene: A golden-hour Wild West desert prairie archery range with warm red-rock mesas and saguaro cacti glowing in the distant sunset haze, a handcrafted curved wooden longbow with a feathered arrow resting on a weathered wooden ranch fence post in the foreground, aimed toward a round woven straw archery target painted in cream, sage-green, terracotta, and gold rings with two arrows stuck near the bullseye.
```

### 7. `connect-4.jpg` — Connect 4 (Rak Koin Saloon)
```text
[MASTER STYLE PREFIX]
Scene: A handcrafted dark walnut vertical 4-in-a-row tabletop frame resting on a scarred Wild West saloon bar table, filled with antique terracotta-crimson and aged bone-ivory wooden poker tokens slotted in neat rows, one gleaming brass-rimmed token hovering mid-drop above the top rail, cozy warm oil-lamp saloon interior softly blurred behind.
```

### 8. `rhythm-barista.jpg` — Rhythm Barista (Saloon Gramophone & Brew)
```text
[MASTER STYLE PREFIX]
Scene: A vintage brass-horn gramophone phonograph spinning a black record beside a steaming tin camp mug of dark cowboy coffee on a weathered oak saloon counter, scattered roasted coffee beans and faint golden musical wave arcs drifting through dusty amber sunbeams from the saloon window.
```

### 9. `drift-meja-mini.jpg` — Drift Meja Mini (Frontier Miniature Race)
```text
[MASTER STYLE PREFIX]
Scene: A dynamic angled top-down view of a miniature vintage wooden stagecoach racer and brass-trimmed frontier buggy drifting with tiny dust puffs around a chalk-drawn oval canyon track on an aged oak saloon tabletop, dodging a tin coffee mug, a coiled rope, and a brass horseshoe obstacle under warm lantern light.
```

### 10. `laser-mirror.jpg` — Laser Mirror (Tambang Emas & Lentera)
```text
[MASTER STYLE PREFIX]
Scene: A handcrafted dark-walnut mechanical puzzle board resting on a prospector's wooden camp table in a cozy Wild West cabin, ornate antique brass angled mirrors carefully reflecting a warm golden-amber beam of lantern light into a glowing emerald-green glass miner's lantern target, dusty light motes hanging in the air.
```

### 11. `memory-flip-duel.jpg` — Memory Flip Duel (Kartu Coaster Bounty)
```text
[MASTER STYLE PREFIX]
Scene: Thick weathered vintage cardboard saloon cards and engraved poker chips spread across a dark oak card table in warm lantern light, two cards flipped mid-air displaying matching hand-painted illustrations of a brass sheriff star and a cowboy boot, antique gold coins stacked neatly beside them.
```

---

## 4. Checklist Setelah Gambar Selesai

1. Simpan seluruh 11 file `.jpg` ke `public/assets/games/`.
2. Jalankan `npm run build` di root proyek untuk memastikan seluruh asset ikut masuk ke `dist/assets/games/`.
3. Refresh browser (`Ctrl + Shift + R`) dan cek keseragaman warna/lighting di **Light Mode** maupun **Dark Mode**.
4. *(Opsional)* Setelah seluruh gambar baru siap, hapus fungsi fallback SVG lama di `src/assets/svg/GameArtwork.tsx` jika sudah tidak diperlukan lagi.
