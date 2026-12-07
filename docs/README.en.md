[Tiếng Việt](../README.md) · **English** · [简体中文](README.zh.md) · [Français](README.fr.md) · [Русский](README.ru.md)

# Sài Gòn Pixel Core

A Vietnamese-language side-scrolling game by **Danny Phan**, following *Hanoi Nếp Giấy*. Dũng or Trang visits twenty places across five chapters on the way to an afternoon by the lake. Each street has a stamp that reduces a landmark to a few marks. A photograph preserves the player’s choice of where to stand.

**[Play in your browser](https://dankezo.github.io/sai-gon-pixel-core/)** · [Gameplay trailer](https://dankezo.github.io/sai-gon-pixel-core/media/mot-vong-sai-gon.mp4) · [Art notes in Vietnamese](art-direction.md) · [Press kit](press.md)

![Trang on the pavement outside 42 Nguyễn Huệ, with lit balconies behind her and traffic in the foreground](nguyen-hue-scene.webp)

*42 Nguyễn Huệ, 18:25 on the in-game clock. Captured from the game canvas. The balconies, pedestrians and traffic occupy three distinct depths.*

## Building a cathedral from four pieces

The space between the two spires is as important to the cathedral’s silhouette as the brickwork. The cut follows the outline of the building and divides it along architectural seams into the west tower, east tower, gable and central masonry. Each part carries a source rectangle and a destination offset. [Extraction tool](../tools/cut-facades.py) · [Assembly coordinates](../src/facades.json)

![The four cathedral pieces packed in an atlas, the assembled façade, and its RGB material mask](duc-ba-facade.webp)

The **364 × 383 px atlas** packs the gable at the right. On load, the renderer puts it back between the towers in a **282 × 383 px façade**. The material mask on the right uses the assembled coordinates. Red and blue encode opposing luminance gradients for lit and shaded edges. Green selects window regions, so an evening light can pick out an opening without brightening the surrounding brick. [Façade assembly](../src/facades.ts) · [Lighting shader](../src/light-pass.ts)

## What moves when the camera travels 100 pixels?

Camera motion contributes roughly **8 and 18 px** to the two cloud layers, **29 and 45 px** to the skyline layers and **86 px** to atlas-based façades. Wind adds its own cloud drift. Rounding projected positions to pixels keeps the architecture legible as nearer objects travel across it. [Scene projection](../src/art.ts)

Interactions are placed in street coordinates. The composition tests reserve at least 88 world units between each selfie position and the nearest map edge. They also check room for photo guests, tree trunks, food stalls and exits across all twenty locations. This catches a layout that looks right in a still but leaves nowhere to stand or walk. [World layout](../src/world.ts) · [Clearance tests](../tests/world.test.ts) · [Browser framing tests](../tests/composition.py)

## Rendering decisions

- **Lighting.** On devices with a coarse primary pointer, Canvas 2D composites cached sunlight and glass layers. The optional WebGL 2 pass samples the colour image and material mask directly. Both paths share the same façade geometry. [Façades](../src/facades.ts) · [Lighting pass](../src/light-pass.ts)
- **Street transitions.** The first frame of the destination is drawn before the transition reveals it. The game then prefetches scene and cast assets for up to two streets ahead. A generation check discards late arrivals from an earlier navigation. [Scene entry](../src/main.ts) · [Slow-network test](../tests/trial_transition.py)
- **Fishing animation.** Trích’s poses occupy 112 × 112 px cells. Each pose has its own rod-tip coordinate. A curve connects that point to the float and loses slack on a successful pull. The lakeside scene and minigame share the drawing function. [Fishing line](../src/fishing-line.ts) · [Activities](../src/activities.ts) · [Lakeside](../src/lake.ts)
- **Portraits.** A Web Worker segments a personal photo on the device. The portrait is scaled to at most 160 px on its longer side and quantized to at most 40 colours drawn from the subject. IndexedDB holds the finished composite. [Portrait processing](../src/personal-portrait.ts) · [Viewfinder](../src/selfie.ts) · [Storage](../src/save.ts)

## Local build and checks

Run these commands from the project root with Node.js 24.

```sh
npm ci
npm run dev
```

`npm test` checks game rules and spatial constraints. `npm run build` type-checks the project and produces the web build in `dist/` and a portable `dist/choi-ngay.html`. For rendering changes, the frame-pacing test samples 125 frame intervals per route and reports the 95th percentile. Compare runs with the same route, viewport and browser. [Frame-pacing test](../tests/frame_pacing.py) · [Portable build](../tools/portable.mjs)

## Credits and press

The MIT license covers the project’s own code. Photos, fonts, music, recordings and the portrait model have separate licenses. [MIT](../LICENSE) · [Photo credits](../src/place-photos.json) · [Music](../public/music/credits.txt) · [Sound](../public/sfx/CREDITS.txt) · [Further credits](../README.md#tác-giả-và-giấy-phép).

[Press kit](press.md) · [Author · Danny Phan](https://dannyphan.me/) · [Nếp Giấy](https://dankezo.github.io/nep-giay/)
