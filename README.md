# 鹈鹕骑车测试Claude · 《鹈鹕骑车六千年》

> 一只送外卖的鹈鹕，骑着自行车穿越 **28 个艺术史时代**，把一条鱼送了六千年。
> **画面 100% 由代码绘制**（HTML Canvas 2D，零图片、零素材），**音乐和音效 100% 由代码合成**（Python，零采样），逐帧渲染成 1080p 视频。

🎬 **成片**：[`video/pelican-6000-years_720p.mp4`](video/pelican-6000-years_720p.mp4)（720p，4:59，约 94 MB，点开后选 "View raw" 或下载观看）。1080p 原画质版本可以放在本仓库的 [Releases](../../releases) 里。

---

## 故事

公元前 4000 年，撒哈拉岩画里的原始人在岩壁上画了一条鱼，这就是**下单**。送达地址写着"撒哈拉 · 某块岩壁（具体位置不详）"。
一只鹈鹕接了单，一路骑过苏美尔、埃及、希腊、庞贝、敦煌、贝叶挂毯、北宋白描、千里江山图、南宋水墨、哥特手抄本、青花瓷、达·芬奇手稿、波斯细密画、荷兰静物、皮影戏、浮世绘、点彩、星空、新艺术、立体主义、默片、达利、齐白石、波普、登月直播、8-bit 游戏和外卖 App。每个时代都有当地的人和事把它耽误一下，鱼也越来越不新鲜。
2026 年，那块岩画进了博物馆，终于有了精确地址。画中人走过来接过那条已经变成**化石**的鱼，在岩壁上画下四颗星："鱼有点不新鲜"。
片尾，火星的新订单到了。

每个时代里，鹈鹕都是**用那个时代的画法重新画出来的**：镶嵌、黑绘刻线、刺绣、白描、水墨、木版套印、点彩、厚涂、像素等等，不是一张贴图贴在古画上。转场用"长卷相邻画板 + 缓慢漂移的接缝"，鹈鹕在两种画风之间骑过去。

## 快速开始

```bash
npm i                       # 字体（@fontsource）与 Playwright
pip install numpy scipy     # 音乐合成
npm run serve               # 本地静态服务 http://127.0.0.1:8123 （字体需要 http 加载）
```
浏览器打开 `http://127.0.0.1:8123/index.html` 可以实时播放画面（没有声音）。

```bash
node tools/preview.js --scene egypt --times 0.8,2.4,4.8,7.2 --scale 0.35 --sheet   # 场景联系表
node tools/preview.js --abs --times 24.0 --scale 0.5                               # 全片绝对时间的单帧
npm run music               # 导出音效时间点 → 合成配乐 music/score.wav
npm run render              # 4 进程并行逐帧渲染 + 混音 → out/film.mp4（4 核机器约 20 分钟）
```
需要 ffmpeg。如果使用代理，Playwright 要在 `chromium.launch({ proxy })` 里显式传入代理。

## 目录结构

```
index.html            页面入口（加载字体与脚本）
src/core.js           数学、缓动、随机、噪声、几何、画布、文字工具
src/pelican.js        鹈鹕+自行车骨架（所有画风共用的一只鸟）
src/main.js           时间轴、长卷漂移转场、HUD（年代卡 / 新鲜度 / 进度条）、renderAt(t)
src/scenes/*.js       30 个场景（每个时代一个文件）
music/synth.py        乐器与音效合成器（Karplus-Strong、FM、加法合成、芯片音……）
music/compose.py      编曲：同一主题在每个时代换乐器、换调式；分场景响度归一、混响、母带
tools/                本地服务、预览、导出音效 cue、并行渲染
docs/制作说明_MAKING_OF.md   完整制作说明（创意、架构、风格融合、转场、配乐、多 Agent 协作、踩坑）
docs/SCENE_GUIDE.md          场景作者（Agent）的技术与创意契约
```

## 给 AI / 开发者

想复现或扩展这个项目，请先读 **[docs/制作说明_MAKING_OF.md](docs/制作说明_MAKING_OF.md)**，第 14 节"踩过的坑"最重要。新增一个时代需要：
1. 按 `docs/SCENE_GUIDE.md` 的契约写 `src/scenes/<id>.js`，遵守纯函数渲染、锚点规则和安全时间范围；
2. 在 `src/main.js` 的 `PEL.TIMELINE` 和 `music/compose.py` 的 `TIMELINE` 里同时插入该时代；
3. 在 `compose.py` 里加一个 `arr_<id>` 编曲函数。

## 说明

- 本片由 Claude 编剧、绘制（代码）、作曲（代码）。场景通过多 Agent 并行制作，再统一整合和质检。
- 网上流传的同类"鹈鹕六千年"纯代码作品只用来参考**转场形式**（长卷相邻画板）。本片的故事、画面、笑点和音乐都是原创。
- 字体来自 [Fontsource](https://fontsource.org/)（SIL OFL），通过 npm 安装，不随仓库分发。
