# 发布与回退

## 两个远端的职责

GitHub `Ge0rgeChu/boardgame-hub` 是维护入口，main 保存审阅后的源码。线上网站仍托管在 Sites，项目配置在 `.openai/hosting.json`，D1 的逻辑绑定是 DB。GitHub Actions 只检查代码，不发布网站。

首次迁移时本地保留 Sites 的 origin，另加 github 远端。新克隆通常把 GitHub 命名为 origin，因此操作前运行 `git remote -v`，不要只凭远端名字判断目的地。

## 发布流程

1. 在功能分支开发并提交 PR；检查通过、审阅并合并后记下完整 commit SHA。
2. 从该提交构建，在本地通过 [验收](TESTING.md)。涉及 SQL 时先验证旧数据库升级并准备数据备份。
3. 使用有权限的 Sites 发布流程发布到现有项目；在 Codex 中使用 Sites hosting 技能。不要重新建站替代原站，也不要用占位 D1 ID 直接执行 wrangler deploy。
4. 检查发布成功状态，再检查线上静态资源、三款游戏入口和独立浏览器开房/入房。不能仅凭构建成功声称上线。
5. 在本文件的发布记录新增日期、源码 SHA、Sites 版本、验证范围；同步 CHANGELOG 和 STATUS。

本仓库不含发布凭证。更换主机或全自动发布属于后续基础设施工作，需要另行配置真实数据库、迁移和授权。

## 回退

保留上一可用源码 SHA 和 Sites 版本。优先用托管平台支持的上一版本恢复；若不可用，从已知良好 SHA 重新构建发布。数据库独立于代码，回退前检查新版写入的数据是否可被旧引擎读取。不可为回退删除 rooms 表或覆盖玩家存档。破坏性迁移必须单独备份和验证恢复流程。

## 已确认发布基线

| 日期 | 源码 | 版本 | 内容 |
| --- | --- | --- | --- |
| 2026-10-02 | f36b7e1916a2c8540f20bfe8575efcd444551082 | Sites v29 | 阿瓦隆八角色面部差异插画 |

本次 GitHub 整理只增加维护设施和文档，没有发布新的网站版本。具体 Site version ID：`appgprj_6ab34b72a1548191ac91622a58183484~appgver_d80c2dcb9f0c81919c63573447c39a7b`。

## 2026-10-03 发布：随机座次与阿瓦隆发言

- 发布时间：2026-10-03 21:00 EDT（2026-10-04 01:00 UTC）。
- GitHub PR #1 合并源码 SHA：`4ee4098065f8c0192fae1d1875e9797ad41694d2`。
- Sites 推送源码 SHA：`16eb0cf8f42fdd9970b2e01c53c1d3e9777d6416`；因私有 GitHub 无直接 Git 凭证，经授权接口恢复源码，完整 Git tree 与合并提交一致：`203ad1b6c1b26dca450d0dcfde9a65f18f24ceb2`。
- Sites v30：`appgprj_6ab34b72a1548191ac91622a58183484~appgver_2ef72f4948c48191abe09a194813daed`。
- Deployment：`appgdep_6ac1a52069b88191b5446e134c1b4396`，平台状态 `succeeded`，原网址与 public audience 保持不变。
- 当前环境重新通过 TypeScript、七组规则套件（167 项）及 production build；无数据库结构变更。
- 线上 17 个 JS/CSS/图片/字体资源逐字节匹配构建；三游戏独立 cookie HTTP 开房、入房、房主同步与重连通过。真实浏览器三游戏入口与开房通过。
- 仅剩验收：当前浏览器工具的多个标签共享同一 isle_guest cookie，无法执行两个隔离的真实浏览器开房/入房检查。独立 cookie HTTP 会话验证已通过，不能替代这项浏览器验收。
- 回退基线仍为 Sites v29 / `f36b7e1916a2c8540f20bfe8575efcd444551082`，保留房间数据库。

## 2026-10-03 发布：阿瓦隆导航与视觉一致性

- 平台完成时间：2026-10-03 23:15 EDT（2026-10-04 03:15 UTC）。
- GitHub PR #4，merge commit：`ccb679e4fd16de35aaf3e9112fa8b7ab30007b84`；修复提交 `f34796fb0651f78cb42b5708b1031ed06fd735ca`，PR CI 通过。
- Sites 源码：`4cb7959be067232945c6ded1ad64bd745c26f266`。独立发布副本保留 Sites 历史，与 GitHub 合并提交的完整 tree 均为 `f51854e2d7b1c7e0c1f6cd9918f5bf7fd9b82e72`。
- Sites v31：`appgprj_6ab34b72a1548191ac91622a58183484~appgver_ce2eaab5dc408191a0454b2b09850cce`。
- Deployment：`appgdep_6ac1c4c0d4f0819192cd5ce5b664a8d3`，原生平台确认 `succeeded`。原网址、public audience、项目 ID 和 DB 绑定保留。
- 未修改 SQL、服务端规则或 rooms 数据格式，未迁移、重建或清空线上数据库；未逐间读取真实玩家房间。
- 本地类型检查、167 项规则测试、生产构建和 5／10 人 API 完整流程通过；真实浏览器验证对局中离开／恢复同座位同身份、大厅返回首页及手机投票。详见 TESTING。
- 上线后：真实浏览器创建独立测试房、复制带房间码的邀请及可见提示、确认离开返回首页通过；三款游戏六人独立 cookie HTTP 随机座次和身份映射通过，阿瓦隆完整发言交接、越权／提前投票拒绝、重复交接去重、重连和全员表决通过。
- 多个隔离真实浏览器的联机验收仍未执行；不把 HTTP 会话检查等同于多浏览器检查。
- 回退目标：Sites v30 / `16eb0cf8f42fdd9970b2e01c53c1d3e9777d6416`，继续保留同一 DB。
- Windows 打包使用 Git Bash 和 `TAR_OPTIONS=--force-local`，避免把盘符解释成远端主机；成功使用官方 workflow 打包并上传。
