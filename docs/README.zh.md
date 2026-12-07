[Tiếng Việt](../README.md) · [English](README.en.md) · **简体中文** · [Français](README.fr.md) · [Русский](README.ru.md)

# Sài Gòn Pixel Core · 西贡漫游

骑车经过红砖教堂，停下来吃一碗河粉，傍晚再去湖边和朋友合影。《Sài Gòn Pixel Core》是 Danny Phan 制作的免费像素风浏览器游戏，全程越南语，共有二十处街景。

**[在线游玩](https://dankezo.github.io/sai-gon-pixel-core/)** · [观看实机预告片 · 0:25](https://dankezo.github.io/sai-gon-pixel-core/media/mot-vong-sai-gon.mp4)

[![观看实机预告片](trailer.webp)](https://dankezo.github.io/sai-gon-pixel-core/media/mot-vong-sai-gon.mp4)

## 选择玩法

机场序章结束后，**Khám phá（探索）**可以自由选街区。**Phiêu lưu（冒险）**需要完成本街区的清单才能前往下一站。在书街帮六婆找猫，去裴援街跟 Vy 跳舞，再和湖边的朋友弹琴、钓鱼，解锁拍合照用的金色相机。

## 拍照与隐私

在独立宫前的长椅上拿起相机，里面有两张底片。走到自拍点按 **C**，手机上点 **Chụp**。底片可在盖章处补充。可以换姿势、从设备选择照片，或自行开启前置摄像头。原始人像在本机处理，合成照片保存在当前浏览器相册中，可导出为 PNG。

## 操作

**← → / A D** 移动，**Shift** 跑步，**空格** 跳跃，**E** 互动，**C** 拍照，**R / Q** 骑车或下车。**B** 打开集章册，**M** 打开地图，**T** 看提示，**P** 暂停。触屏设备在开局时可选择方向键或摇杆。

## 本地运行

使用 Node.js 24 和 npm，在项目目录中依次运行以下命令。

```sh
npm ci
npm run dev
```

`npm test` 用于检查游戏规则。 `npm run build` 检查 TypeScript 并将网页版及独立 HTML 输出至 `dist/`.

## 署名与媒体资料

项目原创代码采用 MIT 许可证。照片、字体、音乐、录音与人像模型分别遵循各自的许可证。 [MIT](../LICENSE) · [照片来源](../src/place-photos.json) · [音乐](../public/music/credits.txt) · [音效](../public/sfx/CREDITS.txt) · [完整署名](../README.md#tác-giả-và-giấy-phép).

[媒体资料](press.md) · [作者 · Danny Phan](https://dannyphan.me/) · [Nếp Giấy](https://dankezo.github.io/nep-giay/)
