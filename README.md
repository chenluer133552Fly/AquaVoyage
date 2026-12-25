# Lake Como · 科莫湖游船

**[在线游玩 AquaVoyage](https://chenluer133552fly.github.io/AquaVoyage/)**

坐在开放式木船中后排，从北湾码头出发。首页可选择「西线 · 贝拉焦与半岛」或「东线 · 瓦伦纳与石桥」。两条线路都可手动驾驶或开启巡航，途中不切换场景。

- **自由驾驶**　按住 W 驶出码头。跟随小地图的金色虚线和屏幕上方的转向提示，也可以随时离开航线。选西线时，靠近贝拉焦后拖动鼠标看右舷的酒店，驶过码头后右转进西湾。
- **沿湖巡航**　船会沿同一条水路调节油门和方向，并在靠近景点时转头。操作 WASD 或空格即可接手。松开按键，在航线附近按 R 可继续巡航。

## 本地运行

建议使用 Node.js 22.13 或更新版本，以及启用 WebGL 2 的 Chrome。首次安装执行 `npm ci`，之后执行 `npm run dev`。默认地址为 [http://127.0.0.1:5181/](http://127.0.0.1:5181/)。在 Windows PowerShell 中也可以用 `npm.cmd` 运行脚本。

| 操作 | 功能 |
| --- | --- |
| W / S | 前进、后退。松开后随惯性滑行 |
| A / D | 左转、右转。静止时也能缓慢调整船头 |
| Shift + W / S | 加速，前进最高 120 km/h，倒航最高约 20 km/h |
| R | 在沿湖航线附近开启巡航或接手驾驶 |
| M | 打开或关闭景点地图。直达会停船，并保留原有里程和时间 |
| T | 切换晴天和黄昏，也可点击左上角天气 |
| V | 静音或打开环境声 |
| Space | 减速至停止 |
| 按住鼠标左键或手指拖动 | 转头，松开后回正 |
| Q | 从座位回望船尾，再按一次回正 |
| Esc / P | 暂停或继续。暂停菜单可重新开始或返回首页 |

屏幕左下角的控制键也支持按住操作。失焦时清空按键，切换到后台自动暂停。右上角显示累计航程和航行时长，倒航也计入总航程。碰到岸线、系泊帆船或外湖边界会停船，可调整航向或倒车离开。

## 游览线路

**西线**　从北湾码头驶至贝拉焦，绕过科马奇纳岛西侧，再沿巴尔比亚内洛别墅的花园和半岛东岸驶向内索瀑布。全程约 1.83 公里，巡航约 2 分 48 秒。

**东线**　先靠近卡洛塔别墅的花园，再横渡湖区远眺韦齐奥城堡。沿瓦伦纳的渔港南行，穿过莱科十一孔桥的中央拱门，转入桥后水湾。全程约 1.86 公里，巡航约 2 分 55 秒。两条航线到达终点后都可以继续自由驾驶。

按 **M** 查看全湖地图。白色箭头代表船和航向，青色线标出巡航路线。选择一个景点可查看金色虚线标出的建议水路。列表显示直线距离，建议航程包含绕行距离。选择「开始导航」可从当前位置手动驾驶前往，选择「直达观景位」可跳过航程。靠近景点会显示介绍，点击地名可收起或重看。分享下表中的链接可直接从该景点出发。浏览器可能需要一次点击或按键才能开启声音。

| 船上观景位 | 设计与参考 |
| --- | --- |
| [贝拉焦](https://chenluer133552fly.github.io/AquaVoyage/#bellagio) | [Bellagio](https://www.lakecomo.is/en/destination/bellagio/) 的湖滨酒店、拱廊和阶梯街 |
| [瓦伦纳](https://chenluer133552fly.github.io/AquaVoyage/#varenna) | [Varenna](https://www.lakecomo.is/en/destination/varenna/) 的彩色渔屋、红栏杆步道和带三道木拱的 [Lucia 渔船](https://mylakecomo.co/it/storie-e-memorie/lucia-lago-di-como/) |
| [韦齐奥城堡](https://chenluer133552fly.github.io/AquaVoyage/#vezio) | [瓦伦纳山坡](https://www.lakecomo.is/en/destination/varenna/)上的方塔、垛墙与旗帜 |
| [卡洛塔别墅](https://chenluer133552fly.github.io/AquaVoyage/#carlotta) | 参考[园区地图](https://www.villacarlotta.it/site/assets/files/1850/mappa_giardino_2025_eng.pdf)布置花坛、双侧台阶与喷泉 |
| [科马奇纳岛](https://chenluer133552fly.github.io/AquaVoyage/#comacina) | [Isola Comacina](https://www.lakecomo.is/en/destination/isola-comacina/) 的林地、圣若望教堂与遗迹 |
| [巴尔比亚内洛别墅](https://chenluer133552fly.github.io/AquaVoyage/#balbianello) | [FAI 别墅介绍](https://fondoambiente.it/luoghi/villa-del-balbianello)中的半岛、藤蔓拱廊和花园 |
| [内索峡谷](https://chenluer133552fly.github.io/AquaVoyage/#nesso) | [Orrido di Nesso](https://www.lakecomo.is/en/experience/orrido-di-nesso/) 的瀑布与石桥 |
| [莱科十一孔桥](https://chenluer133552fly.github.io/AquaVoyage/#lecco) | 参考[伦巴第文物档案](https://www.lombardiabeniculturali.it/architetture/schede/RL560-00146/)建模，可驾驶穿越开放桥洞 |

## 场景与实现

- React、TypeScript、Vite、React Three Fiber、Three.js 与 Zustand。模型、纹理和字体均从本地加载。
- 航区按游玩尺度压缩，岸线、地形、建筑和航速均做了艺术化调整。景点按参考资料手工编排，由原创 GLB 建筑组件和程序化地形、花园、桥梁构成，未使用实地摄影测量。水深渐变依据离岸距离估算。场景不用于实际导航。
- `node models/build-lakefront.mjs` 生成 `public/como/lakefront.glb`。六组建筑各有远景墙面、带窗洞的近景立面、屋顶和装饰网格。保留同目录的 `facciate.jpg` 供 GLB 引用。立面、林地和花园树木的纹理由内置图像工具生成，经压缩后随游戏分发。
- 石砌墙面和岩壁纹理取自 Poly Haven 的 [Medieval Wall 02](https://polyhaven.com/a/medieval_wall_02) 和 [Cliff Side](https://polyhaven.com/a/cliff_side)，使用 [CC0 许可](https://polyhaven.com/license)。材质着色器提取表面纹理并叠加湖岸水痕。
- `src/scene/Architecture.tsx` 按街区合并建筑，并仅在近处显示村落的阳台和装饰。植被按山体三角网格放置，重复树木与岸石使用实例渲染。远景和反射通道省略部分细节。静态岸景阴影按区域缓存，船体阴影单独更新。帧率持续偏低时降低倒影刷新率和分辨率。
- `src/game/navigation.ts` 在选定目标或偏航时使用 A* 查找水路。导航按静态障碍计算，遇到巡游中的观光船要自行避让。导航不会自动控制船舵。
- 湖水、发动机和鸟鸣由 Sound 生成，交叉淡化后作为本地循环音效播放。船速改变发动机音量和转速，靠岸时鸟声更清晰。暂停和切换到后台会停止播放。
- 船长约 5.76 米。座位相机在水面上方约 1.62 米，位于船体原点后方 0.86 米。相机挂在船上，只能转头。水面反射使用独立离屏渲染，不会切换玩家视角。
- `src/game/simulation.ts` 使用每秒 120 次的固定步长。输入事件和渲染帧按经过的真实时间同步，`src/game/world.ts` 同时提供渲染与碰撞所需的位置。
- `src/scene/AlpineBasin.tsx` 以湖区边缘为山脚，在世界坐标中构建三层山脊。山体按扇区裁剪，湖水反射同一片地形。云层在程序化天空中移动。
- `src/game/itinerary.ts` 定义沿湖巡航的航点、限速和观景方向。巡航与手动驾驶共用船体运动与碰撞计算，航行过程中不切换观景位。
- `src/ui/GameHUD.tsx` 显示操作提示与仪表。HUD 以每秒 10 次的频率读取航行数据。暂停时停止连续绘制。

## 验证

| 命令 | 内容 |
| --- | --- |
| `npm test` | 驾驶、加速、制动、碰撞、观景位、双向导航、桥洞、观光船净空、手动离港、东西线巡航与接管、地形采样、GLB 和纹理完整性 |
| `npm run check` | TypeScript 类型检查 |
| `npm run build` | 类型检查并生成静态站点到 `dist/` |
| `npm run preview` | 用本地服务器查看生产构建 |
| `npm run format` | 统一源代码和测试的排版 |

## 发布更新

推送到 `main` 后，[GitHub Actions](https://github.com/chenluer133552Fly/AquaVoyage/actions/workflows/pages.yml) 会先运行测试和生产构建。检查通过后，GitHub Pages 会发布 `dist/` 中的文件，游戏链接保持不变。

## 旧版远景

[归档的全景图](docs/alps.png) 由内置图像生成工具制作，仅保留为旧版设计记录。游戏运行与生产构建均不再加载这张图。
