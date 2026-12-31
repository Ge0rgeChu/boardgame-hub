[English](CONTRIBUTING.md) · 简体中文

# 维护与贡献

先读 [README](../README.zh-CN.md)、[架构](../docs/ARCHITECTURE.md) 和受影响游戏的[规则边界](../docs/GAME_RULES.md)。使用 Issue 描述复现步骤或目标，再开小范围分支。

```sh
git switch main
git pull --ff-only
git switch -c george/short-description
# 修改源码、测试及相关文档
npm run format:check
npm run typecheck
npm test
npm run build
git diff --check
git add <具体文件>
git commit -m "Fix ..."
git push -u origin george/short-description
```

以上 origin 指从 GitHub 克隆的仓库；旧开发目录的 GitHub 远端叫 github。先用 `git remote -v` 确认。创建 PR 到 main，说明用户可见问题、变化、测试和兼容影响。合并后再按[发布说明](../docs/DEPLOYMENT.md)上线。

不要把规则修复与大规模格式化混在一个 PR。修改保存状态时必须考虑进行中的旧房间；修改私密字段时检查每位玩家的响应。修改教程时通过真实动作校验，不能只替换静态文字。新中文文案可触发字体子集更新，方法见 [public/fonts/README.md](../public/fonts/README.md)。

文档分工：README 管入口，STATUS 管当前范围和待办，CHANGELOG 管变化，DEPLOYMENT 管实际发布。不要向 README 连续追加重复的验收历史。必要的规则取舍写入 GAME_RULES，精确实现仍以代码和测试为准。

勿提交数据库、cookie、凭证、截图中的私人信息、node_modules、dist 或本机绝对路径。保留第三方许可证；未授权的官方插画和规则 PDF 不加入仓库。
