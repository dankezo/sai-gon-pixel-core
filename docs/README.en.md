[Tiếng Việt](../README.md) · **English** · [简体中文](README.zh.md) · [Français](README.fr.md) · [Русский](README.ru.md)

# Sài Gòn Pixel Core · A Day in Saigon

Ride past the red-brick cathedral, stop for a bowl of phở, then catch the last light with your friends by the lake. *Sài Gòn Pixel Core* is a free browser game by Danny Phan, told in Vietnamese through twenty walkable places.

**[Play in your browser](https://dankezo.github.io/sai-gon-pixel-core/)** · [Watch the gameplay trailer · 0:32](https://dankezo.github.io/sai-gon-pixel-core/media/mot-vong-sai-gon.mp4)

![Opening scene over Sài Gòn](mo-dau.webp)

## Art direction and rendering

The twenty streets are built around recognisable silhouettes: the sun breakers of Independence Palace, the cathedral's towers and the balconies of 42 Nguyễn Huệ. Street foliage and vendors establish a second scale closer to the player. The palette shifts from warm daylight to purple dusk and cool river light.

- **Asset preparation.** Python, Pillow and OpenCV produce transparent WebP planes, façade atlases and material masks. [Scene planes](../tools/scene-layers.py) · [Façade preparation](../tools/cut-facades.py)
- **Runtime composition.** TypeScript and Canvas 2D composite the sky, buildings, street and sprites. WebGL 2 handles material lighting when available. Touch devices use Canvas lighting. [Scene renderer](../src/art.ts) · [Lighting pass](../src/light-pass.ts)
- **Animation and framing.** Lakeside guitar, fishing and card gestures have separate sprite cycles. The lakeside sky and water have separate masks for the evening-to-night transition. The viewfinder composites a portrait with a rendered street. [Gesture preparation](../tools/bake-lake-gestures.py) · [Viewfinder](../src/selfie.ts)

[Art pipeline notes in Vietnamese](art-direction.md)

## Run locally

Use Node.js 24 and npm. Run the following from the project directory.

```sh
npm ci
npm run dev
```

`npm test` checks gameplay rules. `npm run build` checks TypeScript and outputs the web build and portable HTML in `dist/`.

## Credits and press

The MIT license covers the project’s own code. Photos, fonts, music, recordings and the portrait model have separate licenses. [MIT](../LICENSE) · [Photo credits](../src/place-photos.json) · [Music](../public/music/credits.txt) · [Sound](../public/sfx/CREDITS.txt) · [Further credits](../README.md#tác-giả-và-giấy-phép).

[Press kit](press.md) · [Author · Danny Phan](https://dannyphan.me/) · [Nếp Giấy](https://dankezo.github.io/nep-giay/)
