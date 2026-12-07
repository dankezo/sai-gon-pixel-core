[Tiếng Việt](../README.md) · [English](README.en.md) · [简体中文](README.zh.md) · **Français** · [Русский](README.ru.md)

# Sài Gòn Pixel Core

Après *Hanoi Nếp Giấy*, **Danny Phan** signe un jeu de promenade à défilement horizontal, en vietnamien. Au fil de cinq chapitres, Dũng ou Trang traverse vingt lieux de Saïgon avant de retrouver ses amis au bord du lac. Le tampon retient la silhouette d’un monument. La photo garde la trace de l’endroit précis où le joueur a choisi de s’arrêter.

**[Jouer dans le navigateur](https://dankezo.github.io/sai-gon-pixel-core/)** · [Bande-annonce](https://dankezo.github.io/sai-gon-pixel-core/media/mot-vong-sai-gon.mp4) · [Carnet de fabrication en vietnamien](art-direction.md) · [Kit de presse](press.md)

![Trang devant les balcons éclairés du 42 Nguyễn Huệ, avec des véhicules au premier plan](nguyen-hue-scene.webp)

*42 Nguyễn Huệ, 18 h 25 à l’horloge du jeu. Cette capture du canevas montre trois plans distincts, des balcons aux véhicules en passant par les piétons.*

## Une cathédrale en quatre morceaux

À l’échelle d’un sprite, le jour entre les deux flèches permet de reconnaître la cathédrale. Le découpage suit son contour, puis les lignes de l’architecture pour isoler la tour ouest, la tour est, le pignon et la maçonnerie centrale. Chaque pièce conserve son rectangle source et sa position dans la façade assemblée. [Outil de découpe](../tools/cut-facades.py) · [Coordonnées des pièces](../src/facades.json)

![Atlas des quatre pièces, façade reconstituée et masque de matériaux RVB de la cathédrale](duc-ba-facade.webp)

Le pignon occupe le bord droit de l’**atlas de 364 × 383 px**. Au chargement, il reprend sa place entre les tours dans une **façade de 282 × 383 px**. Le masque de matériaux reprend ces coordonnées. Le rouge et le bleu codent les variations de luminance qui font ressortir les arêtes éclairées ou ombrées. Le vert isole les fenêtres. Au crépuscule, les vitres peuvent ainsi s’allumer sans éclaircir la brique voisine. [Assemblage](../src/facades.ts) · [Éclairage](../src/light-pass.ts)

## Que se passe-t-il quand la caméra avance de 100 pixels ?

La caméra fait défiler les deux plans de nuages d’environ **8 et 18 px**, les silhouettes urbaines de **29 et 45 px**, et les façades issues d’un atlas de **86 px**. Le vent ajoute une dérive propre aux nuages. Les positions projetées sont arrondies au pixel. [Projection de la rue](../src/art.ts)

Les interactions restent ancrées dans les coordonnées de la rue. Sur chacun des vingt sites, les tests imposent au moins 88 unités de recul entre le point de selfie et le bord de la carte. Ils vérifient aussi les dégagements autour des arbres, des passants qui posent, des étals et des sorties. Un cadrage peut ainsi être vérifié à la fois comme image et comme espace praticable. [Placement](../src/world.ts) · [Tests de distance](../tests/world.test.ts) · [Cadrages dans le navigateur](../tests/composition.py)

## Quatre décisions de rendu

- **Lumière.** Sur un appareil dont le pointeur principal est peu précis, Canvas 2D compose deux calques précalculés pour la lumière et les vitres. Le rendu WebGL 2, lorsqu’il est actif, échantillonne directement l’image et le masque. Les deux chemins partagent la géométrie. [Façades](../src/facades.ts) · [Passe de lumière](../src/light-pass.ts)
- **Changement de rue.** Le jeu dessine la première image de la destination avant de la révéler, puis précharge décors et personnages pour les deux rues suivantes au maximum. Un identifiant de chargement permet d’écarter les réponses d’un trajet déjà abandonné. [Entrée dans une rue](../src/main.ts) · [Test sur réseau lent](../tests/trial_transition.py)
- **Pêche.** Chaque pose de Trích occupe une case de 112 × 112 px, avec un point d’attache au bout de la canne. Une courbe relie ce point au flotteur et se tend quand le joueur tire au bon moment. La scène du lac et le mini-jeu utilisent le même tracé. [Fil de pêche](../src/fishing-line.ts) · [Mini-jeu](../src/activities.ts) · [Lac](../src/lake.ts)
- **Portraits.** Un Web Worker détoure la photo sur l’appareil. Le portrait mesure au plus 160 px sur son grand côté et utilise jusqu’à 40 couleurs prélevées sur le sujet. L’album conserve le montage dans IndexedDB. [Traitement du portrait](../src/personal-portrait.ts) · [Viseur](../src/selfie.ts) · [Stockage](../src/save.ts)

## Compilation et vérifications

Avec Node.js 24, exécutez ces commandes à la racine du projet.

```sh
npm ci
npm run dev
```

`npm test` vérifie les règles et les contraintes de placement. `npm run build` vérifie les types et produit la version web dans `dist/` ainsi que le fichier autonome `dist/choi-ngay.html`. Le test de fluidité relève 125 intervalles entre images par trajet et en donne le 95ᵉ centile. Pour comparer deux rendus, conservez le même trajet, le même navigateur et les mêmes dimensions de fenêtre. [Mesure de fluidité](../tests/frame_pacing.py) · [Version autonome](../tools/portable.mjs)

## Crédits et presse

Le code original du projet est sous licence MIT. Les photos, polices, musiques, enregistrements et le modèle de détourage ont leurs propres licences. [MIT](../LICENSE) · [Photos](../src/place-photos.json) · [Musiques](../public/music/credits.txt) · [Sons](../public/sfx/CREDITS.txt) · [Crédits détaillés](../README.md#tác-giả-và-giấy-phép).

[Kit de presse](press.md) · [Auteur · Danny Phan](https://dannyphan.me/) · [Nếp Giấy](https://dankezo.github.io/nep-giay/)
