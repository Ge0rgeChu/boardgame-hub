# 素材维护

运行所需素材全部保存在 public，不依赖本机输出目录或图片生成服务。完整文件、字节数和 SHA-256 见 [manifest.json](assets/manifest.json)。生成服务本身无需在部署时配置。

| 素材 | 用途/约束 |
| --- | --- |
| isle-print.webp、world-print.webp、avalon-print.webp | 大厅和游戏入口的原创印刷插画 |
| artwork/*-print-{320,640,960}.webp | 从三张原图等比例缩小的显示副本；PrintArt按宽度与DPR选择，1200px原图仍保留 |
| terrain-print.webp、development-print.webp | 地形/发展卡图集；替换时保持格子顺序和裁切比例 |
| 海面与棋子 WebP | 原创海面、透明 3×2 六棋子图集；保留透明边距 |
| avalon-roles/*-v2.webp | 八角色独立 2:3 肖像；姓名、阵营与规则仍用 HTML 显示 |
| fonts/*.woff2 | 本地 Noto Sans/Serif SC 子集，保留 OFL 与来源 |

准确文件名以 manifest 和引用组件为准；旧素材可能为兼容保留，删除前先搜索所有引用。角色插画沿用铜版雕刻/淡彩风格，但脸型、年龄、肤色和发型要有明显差异。不要将图片强行拉伸填满容器，保持比例并调整裁切。

## 生成与修改

已保存的实际提示词在 [prompts](assets/prompts/)，包括印刷素材、海面、棋子、航海家、阿瓦隆场景及两轮角色插画。提示词是生成记录，不保证再次生成会得到完全一致的图片。面部差异提示词属于编辑操作，需要参考前一版肖像。

替换素材后转换为合适尺寸的 WebP；透明棋子保留 alpha。检查桌面/手机比例、图集定位、加载体积以及手册与实际牌面的一致性。更新 manifest 的大小和 SHA-256。原始高分辨率生成输出与过程截图未纳入应用仓库；当前可运行的成品素材完整保留。

显示副本可在现有锁定依赖安装完成后运行`node scripts/build-responsive-art.mjs`重建，使用工具链已有的sharp，质量82、不放大、不改构图。脚本核对1200×800输入及源文件未变；三张原图SHA256继续与原清单一致。新增九文件合计792,042B，逐项大小/哈希见manifest。浏览器实际选择与下载范围见[舒适度](PLAY_COMFORT.md)，不要把单图缩小比例当作整页提速比例。

字体新增`*-critical.woff2`和`*-rest.woff2`，按unicode-range选择同一原字体的字符；旧四文件与OFL字节不变。`public/fonts/manifest.json`记录八文件真实哈希、覆盖和源TTF哈希。原生成命令保留，分片与无源码只读校验见[字体说明](../public/fonts/README.md)；字体契约CI不下载上游TTF，常规开发/发布无需Python。

## 来源与许可

现有三款游戏的插画由本项目使用内置 image_gen 生成。开发中的三国杀预览例外：`public/sanguosha` 保存原版数字肖像、卡牌与身份图集，来源/字节数/SHA-256 见 [独立清单](assets/sanguosha-manifest.json)；网页显示同名 `.webp`（由原 PNG 以 WebP 质量 82 无缩放转换，25 张合计约 1.4MB，原图约 6.9MB），原 PNG 继续作为来源记录保留，规则版本和素材边界见 [三国杀开发记录](sanguosha/README.md)。未将官方规则 PDF 放入运行素材。原版美术的公开再分发许可尚未核实，不能标为本项目原创或自动套用代码许可。

功能图标使用 lucide-react；依赖许可证跟随各包。Noto 字体来源、OFL 与重建方法见 [字体说明](../public/fonts/README.md)。vendored 构建插件和样式的 MIT 许可证分别随 build/ 和 vendor/ 保存。

本项目是非官方改编，不代表 CATAN、Monopoly 或 Avalon 发行方。仓库未额外授予整体开源许可证；私有源码、第三方商标与依赖许可应分别处理。
