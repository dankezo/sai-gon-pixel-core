[Tiếng Việt](../README.md) · [English](README.en.md) · **简体中文** · [Français](README.fr.md) · [Русский](README.ru.md)

# Sài Gòn Pixel Core

继《Hanoi Nếp Giấy》之后，**Danny Phan** 把镜头转向西贡。这是一款越南语横版漫游游戏。玩家跟随 Dũng 或 Trang 穿过五章、二十处街景，最后在湖边与朋友相会。一枚印章用几笔线条记下地标，一张照片则留下玩家驻足时亲自选择的角度。

**[在浏览器中游玩](https://dankezo.github.io/sai-gon-pixel-core/)** · [实机预告片](https://dankezo.github.io/sai-gon-pixel-core/media/mot-vong-sai-gon.mp4) · [美术制作笔记（越南语）](art-direction.md) · [媒体资料](press.md)

![Trang 走在阮惠街 42 号楼前的人行道上，身后是亮灯的阳台，前景有车辆经过](nguyen-hue-scene.webp)

*游戏内时间 18:25，阮惠街 42 号。画面直接取自游戏画布，阳台、行人和车流各占一个景深层次。*

## 用四块图像拼出一座教堂

在像素画里，双塔之间露出的那一小片天空，让人远远就能认出西贡圣母大教堂。工具先沿建筑轮廓裁切，再顺着建筑结构分出西塔、东塔、山墙和中央墙体。每块图像都记录了在图集中的矩形区域和拼回立面时的偏移量。[裁切工具](../tools/cut-facades.py) · [拼装坐标](../src/facades.json)

![从左到右依次为教堂的四块图集、拼装后的立面，以及与立面对齐的 RGB 材质遮罩](duc-ba-facade.webp)

山墙在 **364 × 383 像素的图集**中靠右存放，加载时才回到双塔之间，组成 **282 × 383 像素的立面**。右侧的材质遮罩与拼好的立面对齐。红、蓝通道记录方向相反的亮度梯度，用来区分受光边缘和暗部。绿色通道标出窗区，黄昏时可以单独点亮窗户，保留周围的砖色。[立面拼装](../src/facades.ts) · [光照着色器](../src/light-pass.ts)

## 镜头移动 100 像素，街景会移动多少？

仅看镜头运动，两层云分别移动约 **8 和 18 像素**，两层城市天际线移动 **29 和 45 像素**，由图集拼装的建筑立面移动约 **86 像素**。风还会单独推动云层。投影坐标取整到像素，因此近处的物体掠过时，远处建筑的轮廓依然清楚。[街景投影](../src/art.ts)

交互点按街道的世界坐标布置。二十个地点都要通过同一项检查，自拍点中心距地图边缘至少留出 88 个世界单位。测试还会检查树干、合影路人、摊位和出口的间距，让取景好看的位置也容得下角色站立和通行。[街道布局](../src/world.ts) · [间距测试](../tests/world.test.ts) · [浏览器构图测试](../tests/composition.py)

## 四个影响画面的实现选择

- **建筑光照。** 主指针精度较低的设备使用 Canvas 2D，合成预先缓存的光照层和玻璃层。可选的 WebGL 2 渲染路径直接采样原图与材质遮罩。两者共用立面几何形状。[立面渲染](../src/facades.ts) · [光照处理](../src/light-pass.ts)
- **切换街景。** 游戏先绘制目的地的第一帧，再揭开转场，随后预取最多两个后续地点的场景和人物素材。每次切换都有独立标识，迟到的旧资源不会覆盖当前地点。[场景入口](../src/main.ts) · [慢速网络测试](../tests/trial_transition.py)
- **钓鱼动作。** Trích 的每个姿势占一格 112 × 112 像素的图像，竿尖坐标随姿势而变。鱼线从竿尖连到浮标，玩家拉竿时机正确，线就会绷紧。湖边场景和钓鱼小游戏共用这段绘制逻辑。[鱼线](../src/fishing-line.ts) · [小游戏](../src/activities.ts) · [湖边场景](../src/lake.ts)
- **个人肖像。** Web Worker 在设备上完成人像分割。肖像长边最多 160 像素，调色板从主体取样，最多 40 色。合成后的照片存入浏览器的 IndexedDB。[人像处理](../src/personal-portrait.ts) · [取景框](../src/selfie.ts) · [相册存储](../src/save.ts)

## 本地构建与验证

安装 Node.js 24 后，在项目根目录运行以下命令。

```sh
npm ci
npm run dev
```

`npm test` 检查游戏规则和布局约束。`npm run build` 检查 TypeScript 类型，并在 `dist/` 中生成网页版和独立文件 `choi-ngay.html`。帧间隔测试在每条路线采集 125 个间隔并报告第 95 百分位数。比较两个版本时，应保持路线、浏览器和视口大小一致。[帧间隔测试](../tests/frame_pacing.py) · [独立版本打包](../tools/portable.mjs)

## 署名与媒体资料

项目原创代码采用 MIT 许可证。照片、字体、音乐、录音与人像模型分别遵循各自的许可证。 [MIT](../LICENSE) · [照片来源](../src/place-photos.json) · [音乐](../public/music/credits.txt) · [音效](../public/sfx/CREDITS.txt) · [完整署名](../README.md#tác-giả-và-giấy-phép).

[媒体资料](press.md) · [作者 · Danny Phan](https://dannyphan.me/) · [Nếp Giấy](https://dankezo.github.io/nep-giay/)
