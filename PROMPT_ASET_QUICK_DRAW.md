# Aset In-Game: Saloon Quick Draw

Buat 3 gambar, **lampirkan `public/assets/games/saloon-quick-draw.jpg` sebagai contoh gaya** di setiap prompt.
Simpan ke folder `assets-raw/quick-draw/` dengan nama persis seperti judulnya.

Awali setiap prompt dengan:

```text
Same art style as the attached image: hand-painted watercolor with fine ink lines, warm saloon colors. No text, no letters, no numbers, no watermark.
```

## 1. `bg.jpg` (landscape 3:2)

```text
Front view, straight on, inside a Wild West saloon: a shooting gallery wall made of aged wooden planks. Exactly two long EMPTY horizontal wooden ledges spanning the full width, the first at about 45% of the image height, the second (a thick bar counter) at about 73%. Oil lanterns and a few decorations only near the far left, far right and top edges; the middle stays clear. No bottles, no targets, no people, no gun. Full bleed, no white border or vignette.
```

## 2. `revolver.png` (portrait)

```text
First-person view of a cowboy's right hand holding an antique revolver, seen from behind, barrel pointing up and slightly left, sleeve cut off by the bottom edge. Isolated on a perfectly flat solid magenta #FF00FF background, no shadow, no other objects.
```

## 3. `targets.png` (landscape)

```text
Three separate shooting-gallery targets in one row with wide gaps between them, all front view and fully visible: (1) a painted wooden cutout of a masked cowboy bandit with a hat, waist up, holding a pistol; (2) an amber whiskey bottle with a blank label; (3) a brass five-point sheriff star badge. Isolated on a perfectly flat solid magenta #FF00FF background, no shadows, no ground.
```

Setelah ketiganya ada, latar magenta akan dipotong, `targets.png` dipecah menjadi `bandit.png`, `bottle.png`, `sheriff.png`,
dan hasilnya disimpan ke `public/assets/ingame/quick-draw/`. Posisi papan disetel mengikuti gambar latarmu.
