[Tiếng Việt](../README.md) · [English](README.en.md) · **简体中文** · [Français](README.fr.md) · [Русский](README.ru.md)

# Sài Gòn Pixel Core · 西贡漫游

骑车经过红砖教堂，停下来吃一碗河粉，傍晚再去湖边和朋友合影。《Sài Gòn Pixel Core》是 Danny Phan 制作的免费像素风浏览器游戏，全程越南语，共有二十处街景。

**[在线游玩](https://dankezo.github.io/sai-gon-pixel-core/)** · [观看实机预告片 · 0:32](https://dankezo.github.io/sai-gon-pixel-core/media/mot-vong-sai-gon.mp4)

![西贡上空的开场画面](mo-dau.webp)

## 美术设计与渲染

二十处街景各有鲜明的轮廓，例如独立宫的遮阳格栅、主教座堂的双塔和阮惠街 42 号的阳台。行道树和摊位为角色提供参照。色调从清晨的暖色逐渐转为黄昏的紫红，再到江边夜色的冷蓝。

- **素材处理。** 使用 Python、Pillow 和 OpenCV 导出透明 WebP 图层、建筑图集以及材质遮罩。[街景分层](../tools/scene-layers.py) · [建筑处理](../tools/cut-facades.py)
- **实时合成。** TypeScript 和 Canvas 2D 合成天空、建筑、街道与角色。支持时使用 WebGL 2 计算材质光照，触屏设备使用 Canvas 光照。[场景渲染](../src/art.ts) · [光照](../src/light-pass.ts)
- **动画与取景。** 弹琴、收线和发牌各有独立的动作循环。湖边的天空和水面使用不同的遮罩，便于从傍晚过渡到夜晚。取景框将人像与街景合成。[动作图集](../tools/bake-lake-gestures.py) · [取景框](../src/selfie.ts)

[美术技术详解（越南语）](art-direction.md)

## 在本地运行

使用 Node.js 24 和 npm，在项目目录中依次运行以下命令。

```sh
npm ci
npm run dev
```

`npm test` 用于检查游戏规则。 `npm run build` 检查 TypeScript 并将网页版及独立 HTML 输出至 `dist/`.

## 署名与媒体资料

项目原创代码采用 MIT 许可证。照片、字体、音乐、录音与人像模型分别遵循各自的许可证。 [MIT](../LICENSE) · [照片来源](../src/place-photos.json) · [音乐](../public/music/credits.txt) · [音效](../public/sfx/CREDITS.txt) · [完整署名](../README.md#tác-giả-và-giấy-phép).

[媒体资料](press.md) · [作者 · Danny Phan](https://dannyphan.me/) · [Nếp Giấy](https://dankezo.github.io/nep-giay/)
