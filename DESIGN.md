# 家庭冰箱食材管理 · HTML 立项提案设计规范

**投屏交互稿**　｜　[打开单文件投屏版](./家庭冰箱投屏版.html)　｜　[打开可编辑的 HTML 提案](./index.html)　｜　[查看备餐页静态稿](./首屏设计稿.png)

这份提案从一顿晚饭讲起。昨天买了菜，今天准备做晚饭。做饭的人打开清单，应该一眼就能说出先拿哪样菜，也能解释为什么。

## 1. 视觉方向与讲述方式

第一幕是一台四扇门合拢的冰箱，略微露出右侧柜体。左侧封面沿用讲稿的广告语“今天先吃什么”。向下滚动时，镜头开始靠近，四扇石墨色门分别绕左右铰链向外打开，门架和瓶子随门一起转动。镜头随后穿进中间搁板。88.PNG 提供内壁，87.PNG 提供食材陈列。[查看开门时的参考陈列](./assets/开门冰箱.webp)

第二幕里，橙色大字写出「上海青」，一盘撒着金黄蒜片的熟上海青摆在字前，跟随鼠标左右移动绕盘心转动。白瓷碟沿与「青」字轻微重叠。下方四天刻度解释推荐理由。开场采用 **L3 滚动驱动的三维镜头**，进入备餐页后恢复普通文档滚动。

| 备餐页位置 | 示范内容 | 观众应能读出什么 |
| --- | --- | --- |
| 后层标题 | 今晚先用 **上海青。** | 现在该做的决定 |
| 标题上方与正文 | 周四 18:00，轮到我做晚饭。家人昨天买了三样菜 | 买菜和做饭可以是家里的两个人 |
| 前景白瓷碟与下方入库记录 | 蒜片上海青，周三放入冰箱，冷藏，1 把 | 这条记录对应哪把菜 |
| 横向时间轴 | 周四准备晚饭。建议用完日依次为周五的上海青、周六的半个南瓜、周日的两根胡萝卜 | 上海青的建议日期最早，今晚先安排它 |

三个日期都是为了讲清排序而设定的样例。顶部导航依次进入痛点、竞品对比和后续迭代。封面和竞品案例依据两分钟立项演讲稿，迭代部分聚焦拍照入库。[查看演讲稿](../冰箱食材管理产品立项.docx)

## 2. 色彩与用途

| 颜色 | 色值 | 用途 |
| --- | --- | --- |
| 奶油白 / 暖米色 | `#FFF8EC` / `#F8F0E3` | 备餐页 / 开场和导航底色 |
| 深琥珀 / 琥珀棕 | `#6D320C` / `#7D501E` | 标题与正文 / 数量、日期、图注和辅助说明 |
| 焦橙 / 南瓜橙 / 赭金 | `#A44509` / `#BA5506` / `#855400` | 导航操作与章节名 / 宋体大标题 / 当前备餐时刻 |
| 蜜黄 / 深橙 / 赤棕 | `#FFE4A0` / `#973C06` / `#7E3106` | 按钮文字 / 按钮底色 / 悬停底色 |
| 栗橙 / 杏色 | `#AF410F` / `#F9E9CA` | 最早建议日 / 展开说明底色 |
| 棕金 / 浅沙色 | `#906F49` / `#D8C6AB` | 日期轴线 / 版面分隔 |

```css
:root {
  --paper-rgb: 255 248 236;    --paper: rgb(var(--paper-rgb));
  --studio-rgb: 248 240 227;   --studio: rgb(var(--studio-rgb));
  --ink-rgb: 109 50 12;        --ink: rgb(var(--ink-rgb));
  --muted-rgb: 125 80 30;      --muted: rgb(var(--muted-rgb));
  --accent-rgb: 164 69 9;      --accent: rgb(var(--accent-rgb));
  --display-rgb: 186 85 6;     --display: rgb(var(--display-rgb));
  --ochre-rgb: 133 84 0;       --ochre: rgb(var(--ochre-rgb));
  --honey-rgb: 255 228 160;    --honey: rgb(var(--honey-rgb));
  --button-rgb: 151 60 6;      --button: rgb(var(--button-rgb));
  --button-hover-rgb: 126 49 6; --button-hover: rgb(var(--button-hover-rgb));
  --wash-rgb: 249 233 202;     --wash: rgb(var(--wash-rgb));
  --earliest-rgb: 175 65 15;   --earliest: rgb(var(--earliest-rgb));
  --axis-rgb: 144 111 73;      --axis: rgb(var(--axis-rgb));
  --rule-rgb: 216 198 171;     --rule: rgb(var(--rule-rgb));
}
```

按 sRGB 相对亮度计算，正文、辅助说明、焦橙操作文字在奶油白上的对比度分别约为 9.4∶1、6.6∶1、5.8∶1。按钮的蜜黄文字和深橙底约为 5.7∶1。

## 3. 中文字体与字号

开场标题中的“先吃什么”和备餐页的菜名用宋体，保留笔画粗细的变化。其余信息用黑体。数量跟随菜名，星期和时间写在同一行。连续正文行高为 1.7。标题用实色，菜叶保留参考图中的叶脉、光泽和深浅。

| 层级 | 1600 像素宽投屏画布 | 窄屏 | 字重 |
| --- | --- | --- | --- |
| “今晚先用” / 推荐菜名 | 约 50 / 198 px | 22 / 66 px 起 | 黑体 600 / 宋体 900 |
| 章节标题 / 时间轴标题 | 48 / 33 px | 32 / 26 px | 600 |
| 正文 / 时间轴菜名 | 24 / 28 px | 18 / 22 px | 400 / 600 |
| 按钮 / 导航 / 图注 | 21 / 19 / 18 px | 18 / 16 / 16 px | 500 |
| “最早”小标签 | 16 px | 16 px | 500 |

静态稿使用苹方和宋体。网页优先使用本机中文字体。以下地址供联网版本补充思源字体，投屏机器离线时仍可使用系统字族。

```css
@import url("https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500;600&family=Noto+Serif+SC:wght@900&display=swap");

:root {
  --sans: "PingFang SC", "Microsoft YaHei", "Noto Sans SC", "Noto Sans CJK SC", "Inter", sans-serif;
  --serif: "Songti SC", "Noto Serif SC", "Noto Serif CJK SC", "SimSun", serif;
}
body { font-family: var(--sans); color: var(--ink); background: var(--paper); }
p { line-height: 1.7; letter-spacing: .02em; }
.hero-ingredient { font-family: var(--serif); font-weight: 900; color: var(--display); }
time, .quantity { font-variant-numeric: tabular-nums; }
```

## 4. 组件与操作状态

- **章节导航**使用三个文本锚点。滚到正文时，当前章节加下划线并写入 `aria-current="location"`。回到封面时，三项均按普通链接显示。
- **进入冰箱**可用鼠标或键盘播放一次镜头。鼠标滚轮、触摸或按键会把控制权交回讲者。“跳过转场”直接定位到备餐页标题。顶部“家庭冰箱”和页尾链接均可返回开场。
- **查看排序依据**使用深橙底、蜜黄字的链接。激活后定位到时间轴下方，展开“这次怎么排”，将键盘焦点移到其摘要。用户可用同一摘要收起。直接打开该锚点也应看得到说明。
- **解释内容**分两行呈现。第一行读作“上海青周五，南瓜周六，胡萝卜周日”。第二行写“上海青的建议用完日最早，所以今晚先安排它”。展开与收起都保留三样菜的顺序。
- **餐盘、刻度和标签**用于阅读。白瓷圆碟、上海青和蒜片共用盘心转轴。鼠标在菜名和餐盘区左右移动即可转动，指针停下便保持当前角度。触屏可以横向拖动，键盘聚焦餐盘后用左右方向键转动。入库日、储存状态与数量排在正文下方。周四用竖线，最早日用双圆和“最早”标签，后续日期用单圆。素材允许替换成以后的实拍或获准使用的产品画面。
- **资料链接**仅在某项对照已经有来源时出现。演示稿里尚未取得的证据用“待验证”普通文字表示。禁用的操作渲染为带 `aria-disabled="true"` 的非可操作元素，退出 Tab 顺序。

```css
.action, .chapter-link, .source-link, .reason summary {
  display: inline-flex; align-items: center; gap: .6em;
  min-height: 44px; min-width: 44px; box-sizing: border-box;
}
.action {
  padding: 0 20px; border-radius: 5px; background: var(--button);
  color: var(--honey); font-weight: 500; text-decoration: none;
}
.chapter-link { color: var(--ink); text-decoration: none; }
.source-link, .reason summary { color: var(--accent); text-underline-offset: .22em; }
.source-link { text-decoration: underline; }
.reason summary { cursor: pointer; padding-inline: 12px; font-weight: 600; }
.chapter-link[aria-current="location"], .reason[open] summary { text-decoration: underline; text-underline-offset: .3em; }
.reason { border-block: 1px solid var(--rule); }
.reason[open] { background: var(--wash); }
.earliest { color: var(--earliest); font-weight: 600; }
.earliest-tag { padding: 1px 8px; border: 1px solid currentColor; border-radius: 999px; }
@media (hover: hover) {
  .action:hover { background: var(--button-hover); }
  :is(.chapter-link, .source-link, .reason summary):hover {
    color: var(--button-hover); text-decoration: underline; text-underline-offset: .3em;
  }
}
.action:active { background: var(--button-hover); transform: translateY(1px); }
:is(.chapter-link, .source-link, .reason summary):active { color: var(--button-hover); background: var(--wash); }
:is(.action, .chapter-link, .source-link, .reason summary):focus-visible {
  outline: 3px solid var(--accent); outline-offset: 4px;
}
:is(.action, .chapter-link, .source-link)[aria-disabled="true"] {
  color: var(--muted); background: var(--paper); outline: 1px solid var(--rule);
  transform: none; text-decoration: none; cursor: default;
}
```

## 5. 布局与提案内容位置

宽屏以 1600 × 900 为设计基准。合门冰箱从画面中线向右偏移视口宽度的 4.5%，最多 64 px，给左侧标题留出间距。冰箱和文字分层显示，左门打开时，其轮廓逐步遮住文字，上滚时文字随门合拢重新露出。正文容器采用约 5.5vw 的左右边距，最宽 1500 px。备餐页中央的菜名和圆碟前后交叠。正文与入库记录在左下，排序按钮在右下，时间轴横跨整页。

| 导航章名 | 这一章回答的问题 | 版式与待填材料 | 讲到哪里算讲清楚 |
| --- | --- | --- | --- |
| 痛点 | 买菜太多时，做饭的人怎样判断哪样会先坏？ | 左侧讲顺手拿胡萝卜，几天后才发现抽屉里的苹果已经坏了。右侧半颗红苹果随下滚起皱、干瘪。灰粒越过章节边缘，落入下一页后消散 | 观众能说出为什么会错过该先吃的菜 |
| 竞品对比 | 临期食材，每天中午一条提醒 | 左侧 iPhone 内嵌鲜有数的冰箱首页，点右上角铃铛查看合并提醒。右侧对照有菜的桌面卡片和鲜存的分次提醒。窄屏依次展示标题、手机和正文 | 观众能将一批食材标记为“吃完了”，再回冰箱核对余下的食材 |
| 后续迭代 | 拍张照，整袋食材一起记 | 标题下方居中展示缩小的开门冰箱和依次穿过的食材。下方三栏分别说明合照识别、纠错和提醒 | 观众能说出拍照后需要核对哪些字段、怎样检验日期识别是否更省事 |

后续收文案时，先替换章名下的判断句，再放证据、图或表。竞品对比的资料链接放在正文下方。

网页版和投屏版都直接加载[鲜有数汇报专用页面](https://xianyoushu-fridge.vercel.app/embed.html)，演示时需要联网。正式投屏优先使用 [HTTPS 汇报页](https://m350102473-del.github.io/family-fridge-proposal/#comparison)，首次拍摄或听写时允许浏览器使用摄像头和麦克风。切换章节时保留同一个 iframe。更新汇报后，在仓库根目录运行 `python3 build_projection.py` 重新生成投屏版。

## 6. 层次与分隔

导航与封面之间用 1 px 浅线。进入时间轴时用 2 px 深琥珀色线，提示观众从结论转向依据。普通章节直接排在奶油白底上。展开项用杏色底和一条边线归组。餐盘保留盘脚、弧形碟沿和接触阴影。菜名在圆碟后方，正文、导航和表格使用平面排版。

## 7. 三维开场与推进转场

桌面开场使用一个 Three.js 场景。柜体和搁板固定，四扇门各有独立的铰链，外门、把手、内衬和门架属于同一门扇。两张参考图提供内部材质，外门用石墨色拉丝金属。门上的温度显示使用琥珀色。

| 触发或进度 | 屏幕表现 |
| --- | --- |
| 首次打开 | 上下四扇门均为 0°，把手和中缝对齐。食材被外门完全遮住 |
| 下滚约 0–25% | 门和镜头同时起步。由门缝看到第一层食材，左侧标题保持原位 |
| 约 25–49% | 视角转正，上门打开到 102°，下门打开到 103°。左门经过标题时，门沿盖住与它重叠的笔画 |
| 约 49–83% | 门停在全开位置，镜头继续前移，经过冷藏格里的食材和搁板 |
| 约 83–99% | 柜内光线与奶油白背景衔接，备餐页出现，继续滚动可读三个提案章节 |
| 停住或上滚 | 画面停在当前进度，上滚沿原路退回，回到顶部时四门重新合拢 |
| 点“进入冰箱” | 从首帧播放全程约 2.2 秒。滚轮、触摸或按键可在途中接管 |
| 窄屏或 WebGL 不可用 | 用同一个 3D 模型渲染的 36 帧镜头随滚动播放，保留开门和倒放 |
| 减少动态效果 | 显示合门静帧，按钮直接到达同一备餐页 |

冰箱与餐盘共用一个 Three.js 渲染器。镜头到达备餐页后，画布进入菜名上方的透明图层。白瓷碟是旋转成形的曲面，菜梗、叶片和蒜片的纹理取自给定的摆盘参考图，食材几何依据这张图片估算起伏。餐盘按输入、尺寸变化和入场重绘。指针静止、餐盘离开视野或切到后台时不播放动画。上滚返回冰箱时，画布交还给开场镜头。

关门静帧、开门镜头、餐盘模型纹理、餐盘静帧和备用转角画面均内嵌在投屏版 HTML 中。启用减少动态效果时可按住拖动或使用方向键转盘。没有 WebGL 的设备用同一模型按 5° 间隔渲染的画面响应相同的输入。

痛点一节把整颗苹果的中线对齐视口右缘，露出朝向正文的半颗果实和叶片。随滚动先完成四阶段枯萎，干瘪状态短暂停留，再从叶片和果皮上散出灰粒。固定在右缘的透明画布把灰粒带过竞品对比的上缘，进入下一节后淡出。轨迹由滚动位置决定，向上滚动可以复原。偏好减少动态效果时展示干瘪的苹果静帧。

末章从开场的 Three.js 模型以定机位采样 25 帧开门姿态。西兰花、草莓和牛排从左侧缩入搁板，经过门框遮挡，从右侧挤出后淡去。画面进入视口时播放一轮，可暂停、继续和重播。减少动态效果时呈现已打开的小冰箱和静止食材。

<details>
<summary>苹果素材与生成提示词</summary>

使用内置 imagegen，以提供的 `Яблоко.jpeg` 为参考制作同一颗苹果的四态摄影图。网页取朝内的半颗果实，对齐轮廓和叶脉后生成 49 帧，两帧之间按滚动位置混合。素材包括[新鲜静帧](./assets/苹果新鲜.webp)、[干瘪静帧](./assets/苹果干瘪.webp)和[滚动帧图](./assets/苹果渐变.webp)。

```text
Use case: precise-object-edit, photoreal product photography. Create ONE production sprite sheet of the apple in the provided photograph aging, for a scroll-controlled time lapse on a website. A square transparent PNG arranged as a rigorously regular 2 by 2 grid, four separate whole apples, one complete specimen in each equal square cell. Aim for 2048 square or higher. Do not add text, labels, numbers, lines, shadows outside the apple, scenery, props, a white background, or a checkerboard. The apple is the same deep red apple in all 4 exposures, from a locked front view, no rotation, same lens, lighting from upper left, dark red speckled skin, same lower lobes, the short woody stem and ONE attached leaf originally extending upward to the RIGHT exactly as in the reference. The stem base stays registered at the same horizontal center and the apple's foot stays registered on the same baseline (88 percent down each cell). Keep clear transparent margins around each figure. The healthy apple should fill around 76 percent of each cell's width and 83 percent of its height including leaf. TOP LEFT: match the supplied photograph, fresh, taut glossy crimson, abundant tiny lenticels and crisp luminous green leaf. TOP RIGHT: same shape and placement, just losing its shine, deep scarlet with modest shallow fine wrinkles on the visible peel and a still recognizably green but duller, slightly drooping leaf. BOTTOM LEFT: same silhouette now slightly smaller, visibly wrinkled russet-red skin, subtly collapsed shoulders, many soft organic lengthwise folds, leaf olive-gold and curling where it attaches. BOTTOM RIGHT: the SAME recognisable apple quite dehydrated and shrivelled, surprisingly tactile small dense longitudinal wrinkles and sunken folds, rich chestnut and muted burgundy, about 85 percent of original body width and 83 percent of original body height, leaf remains attached and curls down and brown. Each state should look genuinely photographed, with stable anatomy and the surface visibly progressing from smooth to wrinkled. Full intact apple throughout; present as an appetizing-to-withered editorial still life without rot fuzz, decay fluids, mold, insects or cut faces.
```

</details>

## 8. 内容与视觉取舍

| 应保留 | 应避免的做法 |
| --- | --- |
| 开场提出备餐问题，下一幕直接写菜名与建议日期 | 只写“智能管理”“减少浪费”等抽象承诺 |
| 用日期顺序解释推荐 | 把示例日期写成保质期或安全承诺 |
| 将周四标为今晚、周五标为最早建议用完日 | 把建议日期画成菜只能在那一天吃的预约格 |
| 在颜色之外写“最早”、标双圆 | 只用红绿分辨优先级 |
| 每条竞品判断紧邻来源，每个开发阶段留验收位 | 用未经核实的勾叉、提升百分比或发布日期撑满版面 |
| 始终保证静止时读得出完整意思 | 强制连续滚动、自动翻页或循环闪烁 |
| 将对应菜名与呈盘的上海青放在同一屏 | 用通用冰箱图库替代正在解释的食材 |
| 把新交付的产品界面原比例嵌入正文 | 为统一外观裁掉关键字段，或把文字压在复杂叶脉上 |

## 9. 响应式、无障碍与验收

| 视口 | 如何重排 |
| --- | --- |
| 桌面 ≥ 1100 px | 菜名在后，旋转圆碟在前，时间轴横排。投屏高度在 720–800 px 时收紧封面上下间距，优先保留标题、建议理由及四个日期 |
| 平板 701–1099 px | 高度至少 500 px 且设备支持 WebGL 时使用推进镜头。备餐页以菜名末笔与碟沿交叠 |
| 手机 ≤ 700 px | 开场以合门画面起步，可滑动开门或点“进入冰箱”播放，餐盘在菜名下方轻叠，四天重排为纵向列表。三个导航锚点常驻顶部 |

**交付 HTML 时的验收方法**

1. 打开时四扇门完全合拢。缓慢下滚、停住、上滚，检查门架随门移动，镜头与开门同步，回到顶部与首帧一致。抵达备餐页能读出“上海青、周五、因为比另外两样早”。
2. 仅用键盘按 Tab 到“查看排序依据”，回车后能读到解释，再用空格收起。焦点始终可见，粘性导航与定位目标之间预留滚动边距。
3. 在 390 px 和 320 px 宽度，以及 200% 页面缩放下检查长菜名、日期与三个章节的导航。各列按内容换行，触控目标至少 44 × 44 px。
4. 用有序列表和文本标出各天的含义，装饰的点线对读屏隐藏。主图替代文字为“白瓷圆碟盛着炒好的上海青，浅绿菜梗和深绿叶片间点缀着金黄蒜片”。关闭动效后复查锚点、状态和日期顺序。
5. 逐章换入较长的标题、竞品来源和迭代案例，验证页面可以在产品形态确定后直接套入真实材料。

替换正式提案文案时，可直接编辑 `index.html` 的三个章节。调整冰箱的几何或镜头路径使用 `fridge-scene.js`，餐盘、食材曲面与鼠标转动灵敏度在 `plate-scene.js`，滚动与场景交接在 `presentation.js`，苹果落灰在 `apple-scene.js`，末章的食材轨迹和播放控制在 `iteration-scene.js`。

