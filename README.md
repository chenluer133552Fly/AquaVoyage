# Lake Como · 科莫湖游船

**[在线游玩 AquaVoyage](https://chenluer133552fly.github.io/AquaVoyage/)**

在开放式木船的中后排起航。船头朝向湖心，左手一侧是贝拉焦风格的小镇。向前穿过帆船之间的水道，可以驶向北部湖区。

## 本地运行

建议使用 Node.js 22.13 或更新版本，以及启用 WebGL 2 的 Chrome。首次安装执行 `npm ci`，之后执行 `npm run dev`。默认地址为 [http://127.0.0.1:5181/](http://127.0.0.1:5181/)。在 Windows PowerShell 中也可以用 `npm.cmd` 运行脚本。

| 操作 | 功能 |
| --- | --- |
| W / S | 前进、后退。松开后随惯性滑行 |
| A / D | 左转、右转。静止时也能缓慢调整船头 |
| Shift + W / S | 加速 |
| Space | 减速至停止 |
| 按住鼠标左键或手指拖动 | 转头，松开后回正 |
| Q | 从座位回望船尾，再按一次回正 |
| Esc / P | 暂停或继续。暂停菜单可重新开始或返回首页 |

屏幕左下角的控制键也支持按住操作。失焦时清空按键，切换到后台自动暂停。右上角显示累计航程和航行时长，倒航也计入总航程。碰到岸线、系泊帆船或外湖边界会停船，可调整航向或倒车离开。

## 场景与实现

- React、TypeScript、Vite、React Three Fiber、Three.js 与 Zustand。模型、纹理和字体均从本地加载。
- 这是以科莫湖为灵感的虚构航区。岸线、地名分区和建筑位置按游览体验设计，天气固定为晴朗 24°C。场景不用于实际导航。
- 船长约 5.76 米。座位相机在水面上方约 1.62 米，位于船体原点后方 0.86 米。相机挂在船上，只能转头。水面反射使用独立离屏渲染，不会切换玩家视角。
- `src/game/simulation.ts` 使用每秒 120 次的固定步长。输入事件和渲染帧按经过的真实时间同步，`src/game/world.ts` 同时提供渲染与碰撞所需的位置。
- `src/scene` 中的近景包含三维山体、实例化植被和建筑、帆船及程序化材质。极远处山景与天空使用[生成的全景纹理](public/alps.png)，通过着色器环绕映射，云层缓慢移动。远景有重复，无法驶近其中的建筑。
- `src/ui/GameHUD.tsx` 显示操作提示与仪表。HUD 以每秒 10 次的频率读取航行数据。暂停时停止连续绘制。

## 验证

| 命令 | 内容 |
| --- | --- |
| `npm test` | 运动一致性、惯性、制动、倒航、转向、岸线、帆船和边界测试 |
| `npm run check` | TypeScript 类型检查 |
| `npm run build` | 类型检查并生成静态站点到 `dist/` |
| `npm run preview` | 用本地服务器查看生产构建 |
| `npm run format` | 统一源代码和测试的排版 |

## 发布更新

推送到 `main` 后，[GitHub Actions](https://github.com/chenluer133552Fly/AquaVoyage/actions/workflows/pages.yml) 会先运行测试和生产构建。检查通过后，GitHub Pages 会发布 `dist/` 中的文件，游戏链接保持不变。

## 远景素材记录

[public/alps.png](public/alps.png) 使用内置图像生成工具制作，原始提示词如下。

> Use case: photorealistic-natural. Asset for original sailing simulator sky and distant terrain cylindrical texture. Create a beautiful high resolution ULTRAWIDE PANORAMIC PHOTOGRAPH, 3840x1280 (3:1). A majestic Italian Lake Como summer mountain skyline photographed from water level in the center of the lake on a clear luminous day. IMMACULATE EXPANSIVE BLUE SKY fills the upper half, deep saturated azure blue at very top graduating to light blue near the horizon. A few small airy white cumulus and wisps of cirrus framing the sides; lots of blue open space at upper center. Below that, dramatic tall craggy, rugged alpine peaks with patches of snow in the distant middle, behind successive layers of hazy blue mountains descending into a deep and expansive valley at center. On both flanks are beautiful steep, lush dark green forested mountains, sunlit rocky outcroppings and a sprinkling of tiny terracotta rooftops and ochre and peach stucco villas in small clusters near their base several kilometers distant. Warm summer sunshine from upper right, clear visibility with atmospheric perspective, realistic high detail, crisp, contrast, immersive cinematic travel photography, rich vibrant natural colors. Absolutely level waterline extremely close to BOTTOM edge, only a sliver of water at very bottom 4 percent. No nearby objects, no people, no sun disc, no boats, no foreground, no frames, no text, no watermark.
