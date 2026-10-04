# 测试与验收

## 自动检查

`npm run typecheck && npm test && npm run build` 是 PR 基线。`npm test` 顺序运行下列脚本，任何一组失败都会返回非零退出码。

| 脚本 | 范围 |
| --- | --- |
| test-rules.mjs | 三游戏随机座次、ISLE 基础、配对回合、随机、计时、教学、完整模拟 |
| test-seafarers.mjs | 前四场景、航线、金币、迷雾、银行和教学 |
| test-seafarers-advanced.mjs | 其余五场景的特殊动作、教学与结束条件 |
| test-world.mjs | 历史经典大富翁兼容 |
| test-jail.mjs | 历史 v1 道具模式兼容 |
| test-balanced.mjs | 当前 v2 事件、道具、经济不变量、完整模拟 |
| test-avalon.mjs | 人数配置、身份可见性、逐人发言、旧房间兼容、投票、任务、刺杀、教学 |

这些检查覆盖规则正确性，不能代替人类平衡测试或网络压力测试。ESLint 目前作为补充检查，尚未作为 CI 门禁；请不要大范围忽略规则或把未清理的历史问题说成通过。

## 本地 HTTP 集成

先构建、首次初始化 D1、启动本地预览。测试会创建房间，部分测试直接准备本地 SQLite 夹具；只使用专门的本地测试数据。不要把 origin 指向线上站点。

PowerShell：

```powershell
$env:ISLE_TEST_ORIGIN = 'http://localhost:4317'
$env:TEST_ORIGIN = 'http://localhost:4317'
node scripts/test-api.mjs
node scripts/test-session-api.mjs
node scripts/test-paired-api.mjs
node scripts/test-seafarers-api.mjs
node scripts/test-world-api.mjs
node scripts/test-jail-api.mjs
node scripts/test-avalon-api.mjs
```

POSIX shell 用 `export ISLE_TEST_ORIGIN=http://localhost:4317` 和 `export TEST_ORIGIN=http://localhost:4317`。运行前读对应脚本的配置；使用独立 cookie 检查容量、并发、隐私、重复动作、设置同步和重连。部分 World 测试等待自然出现的道具响应，耗时较长，不列入当前 CI。

## UI 发布验收

- 桌面和约 390px 手机宽度：大厅、开房、入房、准备与设置同步。
- ISLE：初始放置、骰子两面、逐岛资源、交易、弃牌、强盗/海盗、航海场景特殊动作。
- World：移动、买地、建设、事件选择、道具响应、欠款、拍卖和结算。
- Avalon：身份、组队、秘密投票、任务、刺杀；确认其他座位无法看到秘密。
- 教程：完整操作选项、当前动作红圈、完成后的下一步提示、保存退出。
- 音效开启/关闭、减少动画设置、刷新恢复、临时断网后的状态收敛。

PR 记录实际跑过的命令与结果；未跑项目写明原因。纯文档修改无需为了凑覆盖率增加测试；规则修复应增加能够在旧代码上失败的回归用例。

阿瓦隆 HTTP 检查还覆盖 5/10 人逐人发言、越权交接拒绝、发言结束前禁止投票、并发重复结束只交接一次与重连恢复发言位置。

## 阿瓦隆导航验收（2026-10-03）

- Node 24：typecheck、167 项规则测试、生产构建通过；本地 test-avalon-api.mjs 的 5 人与 10 人完整流程通过（发言、隐私、重复请求、重连、三次任务及刺杀）。
- 真实浏览器：创建等待房间、复制带房间码的链接和可见通知、等待房间确认离开、对局中离开后恢复同一座位和身份、大厅再进入显示首页。
- 390×844：教学投票确认通过，操作区在座位前；手册用章节下拉选择，角色卡按需加载，无页面横向溢出。桌面教学按钮不挤压，手册使用章节侧栏。
- 使用本地测试房间；未使用真实玩家房间。独立 cookie API 流程不等同于多个隔离浏览器的在线验收。

## 2026-10-04 文字边界与随机场景检查

- 本地 typecheck、167 项既有规则测试、build 通过。
- 1280px／390px 检查航海家选择卡片，修复前高约 88px、内容最高约 148px；修复后九卡片内容均不超出卡片高度。
- 手机检查卡坦开房及等待房间、基础教学五章、航海家十章、扩展教学入口；阿瓦隆 23 个教学场景和八章手册；大富翁七个教学章节、手册四分类。未发现额外的按钮／正文文字裁切或页面横向溢出。大富翁牌堆数量是有意放在牌面外的说明，不算裁切。
- 浏览器随机抽到卡坦奇迹，提交后等待房间显示相同场景和奇迹竞赛条件；离开测试房间成功。随机使用现有无模偏差的 uniformIndex，从九场景键中选择。
- 这是页面文字边界和章节入口检查，没有穷举每个教学步骤的所有弹窗；不等同于所有设备或所有游戏状态的视觉保证。
