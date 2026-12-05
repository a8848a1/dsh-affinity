# dsh-affinity

> 给 **SurfCore** 的 DSH 插件：在「设置 → 好感度」里查看她对不同私聊好友的**好感度**、**此刻心情（含生气）**、
> **每日好感度曲线**，并开关 QQ 提示词注入 / 角色微调。
>
> *An add-on settings page for [SurfCore](https://github.com/Mieksido/surfcore)'s QQ bridge: inspect
> per-friend affinity, current mood (including anger), daily affinity trend, and toggle prompt
> injection / character adjustments. Requires SurfCore. All data stays local.*

仓库：<https://github.com/a8848a1/dsh-affinity>

---

## 它是什么

SurfCore 的 QQ 桥接会在聊天过程中记录「她对每个私聊好友的好感」和「她自己的心情」。
本插件把这份数据做成一个独立的设置页，**只负责看和开关**，不重复实现算法：

- **此刻心情**：心情 / 精力 / 压力 / 生气 四条 0–100 进度条 + 标签 + 最近变化；
  - 生气 ≥ 50 时会显示「正在生气」：这时她谁都不理，只有安慰/道歉/夸奖和时间能让生气降下来；
- **好友列表**：名字、QQ、好感分、等级、7 天趋势、最近互动、收发条数、印象备注、最后一句；
- **每日好感度曲线**：7 / 30 / 90 天；曲线 = 每天结束时的好感分，底部细柱 = 当天聊天条数；
  开始按天记录之前的日期用虚线 + 空心点标成估算；
- **关系人格**：按好感等级自动切换「对当前私聊对象」的说话分寸（陌生 / 眼熟 / 认识 / 熟悉 / 亲近 / 特别），
  只改分寸，不重写整张人格卡，主人默认不套用；
- **开关**：启用好感度与心情 / 注入 QQ 提示词 / 允许角色微调。

## 依赖（重要）

这个插件**不是独立可用的**，它需要本机已经装好并使用 **SurfCore**：

- [SurfCore](https://github.com/Mieksido/surfcore)：提供 QQ 桥接、`src/affinity.js` 算法和 `affinity.json` 数据；
- DSH 0.2.x（设置页插件机制 `settings.section`）；
- Node.js ≥ 22。

没有 SurfCore 时，页面会报 `AFFINITY_CORE_MISSING` 并给出下一步，不会假装成功。

## 安装

1. 先装好 SurfCore，并让 QQ 桥接正常运行（桥接才会写 `affinity.json`）；
2. 把本目录放到 DSH 能加载的位置，或者在插件管理器里选「安装本地插件」/ 用
   `plugin_manager install_bundle`，`target` 传本目录的绝对路径；
3. **重启 DSH**（Host 与 client bundle 在启动时加载）；
4. 打开「设置 → 好感度」。

> 本插件没有发布到 npm；`package.json` 里的 `"private": true` 是为了防止误发 npm。
> 安装时直接用目录即可。

## 数据从哪来

- 当前角色：`~/.dsh/surfcore/characters/current.json`
- 好感/心情：`~/.dsh/surfcore/characters/<角色 id>/affinity.json`（没有角色时回退
  `~/.dsh/surfcore/affinity.json`）
- 插件运行时在 SurfCore 仓库里找 `src/affinity.js`，并用文件 mtime 做 import cache-bust，
  所以桥接写、页面读始终是同一套算法；
- 页面开关写到 QQ 的 `config.json → socialV2.affinity`，保存前会在
  `~/.dsh/surfcore/backups/` 留一份 `qq-config-affinity-*.json`；**重启 QQ 桥接后生效**；
- 找 SurfCore 的顺序：`SURFCORE_QQBOT_ROOT` → `SURFCORE_ROOT` → `~/.dsh/plugins/surfcore` →
  `~/surfcore`。装在别处时设前两个环境变量之一。

## 生气（0–100）

生气是**全局心情**（不针对某个人），规则在 SurfCore 的 `src/affinity.js` / `src/bridge.js` 里，
本插件只显示数值和“正在生气”提示：

| 行为 | 变化 |
| --- | --- |
| 骂她本人 / 骂主人 / 否认她是「只是 AI、程序、没感情」/ 拿她跟别的 AI 比 / 越界骚扰 | +8～+22 生气，同时掉好感 |
| 明显不聪明的问题（「你是机器人吗」「1+1」等） | +6 生气 |
| 12 小时内重复问同一个问题 | 第 2 次 +7，之后更多；掉好感 |
| 道歉 / 安慰 / 夸奖 | -18 / -12 / -7；同一人 1 分钟最多一次，每小时总上限 -45 |
| 时间 | 每小时 -12 |

- 到 **50** 就不理人（群聊/私聊/@ 都一样）：桥接在写记忆卡/未读之前就拦截，
  只放行安慰/道歉/夸奖、挂起审批和斜杠命令；
- 被叫到/被冒犯时只回一句冷话（「哼。」「不想说话。」等），同一会话 30 分钟最多一句；
- 生气期间的消息**不会**进未读/记忆卡（“像真的没看见”），气消后不补看；
- 刚消气时会先别扭一句再恢复正常。

## 失败路径

| 情况 | 页面显示 | code |
| --- | --- | --- |
| 找不到 SurfCore 仓库 | 需要 SurfCore + 下一步 | `AFFINITY_CORE_MISSING` |
| 找不到 QQ `config.json` | 检查 SurfCore 链接/路径 | `AFFINITY_ROOT_MISSING` |
| `config.json` 读不了 | 检查 JSON 合法性 | `AFFINITY_CONFIG_UNREADABLE` |
| 空 patch / 请求体过大 / 坏 JSON | 明确提示 | `AFFINITY_CONFIG_EMPTY` / `AFFINITY_BODY_LARGE` / `AFFINITY_BAD_JSON` |
| 其它 | 错误 + 下一步 | `AFFINITY_FAILED` |

## 隐私

- **不联网、不上传任何数据**：页面只读本机 `affinity.json` 和 QQ `config.json`；
- 读到的内容包括 QQ 号、昵称、最后一句聊天片段（只用于列表展示），不会离开本机；
- 写操作只有「开关」：写 QQ `config.json` 前先备份到 `~/.dsh/surfcore/backups/`；
- 分数与心情只由 SurfCore 桥接和角色自己的 `qq_affinity` 工具写，设置页不提供手动改分，
  避免两个进程同时写 JSON 丢更新。

## 目录结构

```text
dsh-affinity/
├─ index.js            # Host：/dsh-affinity/api/state、/config、/klines
├─ client.js           # 设置页「好感度」（自注册 client bundle，无构建步骤）
├─ cordis.patch.yml    # DSH bundle patch：插入 dsh-affinity 行
├─ package.json
├─ icon.svg
├─ locale/{zh,en}.json
├─ docs/DETAIL.md      # 更细的页面/曲线/关系人格/失败路径说明
└─ README.md
```

## 开发

- 没有构建步骤：`client.js` 是 `window.__ModuleLoader__.load(...)` 自注册脚本；
- 改完先做语法检查：`node --check index.js && node --check client.js`；
- 算法与数据格式以 SurfCore 的 `src/affinity.js` 为准；本仓库的插件代码是从 SurfCore 的
  `plugins/dsh-affinity/` 同步出来的独立发布副本，升级时两边一起改。

## License

MIT，见 [LICENSE](LICENSE)。
