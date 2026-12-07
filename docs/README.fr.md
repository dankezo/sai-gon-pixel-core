[Tiếng Việt](../README.md) · [English](README.en.md) · [简体中文](README.zh.md) · **Français** · [Русский](README.ru.md)

# Sài Gòn Pixel Core · Une journée à Saïgon

Passez devant la cathédrale de briques rouges à moto, arrêtez-vous pour un bol de phở, puis retrouvez vos amis au bord du lac avant la nuit. Signé Danny Phan, *Sài Gòn Pixel Core* est un jeu gratuit sur navigateur, en vietnamien, qui traverse vingt lieux de la ville.

**[Jouer sur navigateur](https://dankezo.github.io/sai-gon-pixel-core/)** · [Voir la bande-annonce · 0:48](https://dankezo.github.io/sai-gon-pixel-core/media/mot-vong-sai-gon.mp4)

![Scène d’ouverture au-dessus de Saïgon](mo-dau.webp)

## Direction artistique et rendu

Les vingt rues s’organisent autour de silhouettes reconnaissables, comme les brise-soleil du Palais de l’Indépendance et les balcons du 42 Nguyễn Huệ. Les arbres et les étals donnent une échelle à hauteur de personnage. La palette passe de la lumière chaude du matin aux bleus du bord du fleuve.

- **Préparation des images.** Python, Pillow et OpenCV produisent des calques WebP transparents, des atlas de façades et des masques de matériaux. [Découpage des calques](../tools/scene-layers.py) · [Façades](../tools/cut-facades.py)
- **Composition en temps réel.** TypeScript et Canvas 2D assemblent le décor et les sprites. WebGL 2 calcule l’éclairage des matériaux lorsqu’il est disponible. Sur écran tactile, l’éclairage passe par Canvas. [Rendu](../src/art.ts) · [Éclairage](../src/light-pass.ts)
- **Animation et cadrage.** Les gestes de guitare, de pêche et de jeu de cartes ont leurs propres cycles. Le ciel et l’eau du lac ont chacun leur masque pour le passage à la nuit. Le viseur assemble un portrait et le décor. [Gestes](../tools/bake-lake-gestures.py) · [Viseur](../src/selfie.ts)

[Présentation technique en vietnamien](art-direction.md)

## Lancer en local

Avec Node.js 24 et npm, exécutez ces commandes depuis le dossier du projet.

```sh
npm ci
npm run dev
```

`npm test` vérifie les règles de jeu. `npm run build` vérifie le code TypeScript et produit la version web ainsi qu’un fichier HTML autonome dans `dist/`.

## Crédits et presse

Le code original du projet est sous licence MIT. Les photos, polices, musiques, enregistrements et le modèle de détourage ont leurs propres licences. [MIT](../LICENSE) · [Photos](../src/place-photos.json) · [Musiques](../public/music/credits.txt) · [Sons](../public/sfx/CREDITS.txt) · [Crédits détaillés](../README.md#tác-giả-và-giấy-phép).

[Kit de presse](press.md) · [Auteur · Danny Phan](https://dannyphan.me/) · [Nếp Giấy](https://dankezo.github.io/nep-giay/)
