# Lake Como · 科莫湖游船

**[在线游玩 AquaVoyage](https://chenluer133552fly.github.io/AquaVoyage/)**

在开放式木船的中后排起航，左边是贝拉焦，右边是瓦伦纳。按 **M** 选择景点，沿箭头手动驾驶，或直接到达观景位。地图中的白色箭头表示船的位置与船头方向，金色虚线通往水上的观景位。列表显示直线距离，建议航程会算入绕行距离。

## 本地运行

建议使用 Node.js 22.13 或更新版本，以及启用 WebGL 2 的 Chrome。首次安装执行 `npm ci`，之后执行 `npm run dev`。默认地址为 [http://127.0.0.1:5181/](http://127.0.0.1:5181/)。在 Windows PowerShell 中也可以用 `npm.cmd` 运行脚本。

| 操作 | 功能 |
| --- | --- |
| W / S | 前进、后退。松开后随惯性滑行 |
| A / D | 左转、右转。静止时也能缓慢调整船头 |
| Shift + W / S | 加速，前进最高 120 km/h，倒航最高约 20 km/h |
| M | 打开或关闭景点地图。直达会停船，并保留原有里程和时间 |
| T | 切换晴天和黄昏，也可点击左上角天气 |
| V | 静音或打开环境声 |
| Space | 减速至停止 |
| 按住鼠标左键或手指拖动 | 转头，松开后回正 |
| Q | 从座位回望船尾，再按一次回正 |
| Esc / P | 暂停或继续。暂停菜单可重新开始或返回首页 |

屏幕左下角的控制键也支持按住操作。失焦时清空按键，切换到后台自动暂停。右上角显示累计航程和航行时长，倒航也计入总航程。碰到岸线、系泊帆船或外湖边界会停船，可调整航向或倒车离开。

## 游览线路

初次游览可以从贝拉焦出发，驶向对岸渔港和山顶城堡，再沿西岸花园向南，绕到半岛的观景位。接近景点时会显示介绍，点击地名可收起或重看。分享下表中的链接可直接从该景点的船上开始。浏览器可能需要一次点击或按键才能开启声音。

| 船上观景位 | 设计与参考 |
| --- | --- |
| [贝拉焦](https://chenluer133552fly.github.io/AquaVoyage/#bellagio) | [Bellagio](https://www.lakecomo.is/en/destination/bellagio/) 的湖滨酒店、拱廊和阶梯街 |
| [瓦伦纳](https://chenluer133552fly.github.io/AquaVoyage/#varenna) | [Varenna](https://www.lakecomo.is/en/destination/varenna/) 的彩色渔屋和红栏杆步道 |
| [韦齐奥城堡](https://chenluer133552fly.github.io/AquaVoyage/#vezio) | [瓦伦纳山坡](https://www.lakecomo.is/en/destination/varenna/)上的方塔、垛墙与旗帜 |
| [卡洛塔别墅](https://chenluer133552fly.github.io/AquaVoyage/#carlotta) | 参考[园区地图](https://www.villacarlotta.it/site/assets/files/1850/mappa_giardino_2025_eng.pdf)布置花坛、双侧台阶与喷泉 |
| [科马奇纳岛](https://chenluer133552fly.github.io/AquaVoyage/#comacina) | [Isola Comacina](https://www.lakecomo.is/en/destination/isola-comacina/) 的林地、圣若望教堂与遗迹 |
| [巴尔比亚内洛别墅](https://chenluer133552fly.github.io/AquaVoyage/#balbianello) | [FAI 别墅介绍](https://fondoambiente.it/luoghi/villa-del-balbianello)中的半岛、藤蔓拱廊和花园 |
| [内索峡谷](https://chenluer133552fly.github.io/AquaVoyage/#nesso) | [Orrido di Nesso](https://www.lakecomo.is/en/experience/orrido-di-nesso/) 的瀑布与石桥 |
| [莱科十一孔桥](https://chenluer133552fly.github.io/AquaVoyage/#lecco) | 参考[伦巴第文物档案](https://www.lombardiabeniculturali.it/architetture/schede/RL560-00146/)建模，可驾驶穿越开放桥洞 |

## 场景与实现

- React、TypeScript、Vite、React Three Fiber、Three.js 与 Zustand。模型、纹理和字体均从本地加载。
- 航区按游玩尺度压缩，岸线、地形、建筑和航速均做了艺术化调整。景点按参考资料手工编排，以程序化几何构建，未复制外部模型或实景照片。水深渐变依据离岸距离估算。场景不用于实际导航。
- `src/scene/landmarks` 将各地标合并为主体和近景细节两组网格，远处和反射通道省略细节。静态岸景阴影按区域缓存，船体阴影单独更新。帧率持续偏低时降低倒影刷新率和分辨率。
- `src/game/navigation.ts` 在选定目标或偏航时使用 A* 查找水路。导航按静态障碍计算，遇到巡游中的观光船要自行避让。导航不会自动控制船舵。
- 湖水、发动机和鸟鸣由 Sound 生成，交叉淡化后作为本地循环音效播放。船速改变发动机音量和转速，靠岸时鸟声更清晰。暂停和切换到后台会停止播放。
- 船长约 5.76 米。座位相机在水面上方约 1.62 米，位于船体原点后方 0.86 米。相机挂在船上，只能转头。水面反射使用独立离屏渲染，不会切换玩家视角。
- `src/game/simulation.ts` 使用每秒 120 次的固定步长。输入事件和渲染帧按经过的真实时间同步，`src/game/world.ts` 同时提供渲染与碰撞所需的位置。
- `src/scene` 中的近景包含三维山体、实例化植被和建筑、帆船及程序化材质。极远处山景与天空使用[生成的全景纹理](public/alps.png)，通过着色器环绕映射，云层缓慢移动。远景有重复，无法驶近其中的建筑。
- `src/ui/GameHUD.tsx` 显示操作提示与仪表。HUD 以每秒 10 次的频率读取航行数据。暂停时停止连续绘制。

## 验证

| 命令 | 内容 |
| --- | --- |
| `npm test` | 驾驶、加速、制动、碰撞、观景位、双向航线、桥洞和观光船净空测试 |
| `npm run check` | TypeScript 类型检查 |
| `npm run build` | 类型检查并生成静态站点到 `dist/` |
| `npm run preview` | 用本地服务器查看生产构建 |
| `npm run format` | 统一源代码和测试的排版 |

## 发布更新

推送到 `main` 后，[GitHub Actions](https://github.com/chenluer133552Fly/AquaVoyage/actions/workflows/pages.yml) 会先运行测试和生产构建。检查通过后，GitHub Pages 会发布 `dist/` 中的文件，游戏链接保持不变。

## 远景素材记录

[public/alps.png](public/alps.png) 使用内置图像生成工具制作，原始提示词如下。

> Use case: photorealistic-natural. Asset for original sailing simulator sky and distant terrain cylindrical texture. Create a beautiful high resolution ULTRAWIDE PANORAMIC PHOTOGRAPH, 3840x1280 (3:1). A majestic Italian Lake Como summer mountain skyline photographed from water level in the center of the lake on a clear luminous day. IMMACULATE EXPANSIVE BLUE SKY fills the upper half, deep saturated azure blue at very top graduating to light blue near the horizon. A few small airy white cumulus and wisps of cirrus framing the sides; lots of blue open space at upper center. Below that, dramatic tall craggy, rugged alpine peaks with patches of snow in the distant middle, behind successive layers of hazy blue mountains descending into a deep and expansive valley at center. On both flanks are beautiful steep, lush dark green forested mountains, sunlit rocky outcroppings and a sprinkling of tiny terracotta rooftops and ochre and peach stucco villas in small clusters near their base several kilometers distant. Warm summer sunshine from upper right, clear visibility with atmospheric perspective, realistic high detail, crisp, contrast, immersive cinematic travel photography, rich vibrant natural colors. Absolutely level waterline extremely close to BOTTOM edge, only a sliver of water at very bottom 4 percent. No nearby objects, no people, no sun disc, no boats, no foreground, no frames, no text, no watermark.
