# 好感度 & 心情（dsh-affinity）

在「设置 → 好感度」里查看：她对不同**私聊好友**的好感度、此刻的心情，以及开关 QQ 提示词注入 / 角色微调。

## 它和 SurfCore 的关系

- **数据由 SurfCore 桥接写入**：`~/.dsh/surfcore/characters/<当前角色>/affinity.json`。
  本插件不重复实现算法，运行时从 SurfCore 仓库动态加载 `src/affinity.js`，读同一份状态、同一套等级/心情口径。
- 因此需要本机装有 SurfCore（并有 `src/affinity.js` 与 `config.json`）；找不到时页面会给出
  `AFFINITY_CORE_MISSING` 和下一步。
- 插件只负责「看」和「开关」。真正让好感涨落、把心情注入提示词、提供 `qq_affinity` 工具的，
  仍然是 SurfCore 的 QQ 桥接进程。

## 页面内容

- **此刻心情**：心情 / 精力 / 压力 / 生气四条 0–100 的进度条 + 标签 + 最近变化；
  生气 ≥50 会显示「正在生气」提示：这时她不理人，只有安慰/道歉/夸奖和时间能降；
- **每日好感度曲线**：每个好友一条平滑曲线（每天结束时的好感分），可切 7/30/90 天；
  曲线下方细柱 = 当天聊天条数；虚线 + 空心点 = 开始按天记录之前，按私聊 inbox 回放的估算；
- **关系人格**：按好友的好感等级自动切换「对 TA 的说话分寸」（陌生/眼熟/认识/熟悉/亲近/特别），
  只改对当前私聊对象的分寸，不重写整张人格卡；主人默认不套用；
- **开关**：启用好感度与心情 / 注入 QQ 提示词 / 允许角色微调；
- **好友列表**：名字、QQ、好感分、等级、7 天趋势、最近互动、收发条数、印象备注与最后一句。

## 开关写到哪

写 QQ 的 `config.json → socialV2.affinity`（不是 `~/.dsh/surfcore/config.json`）。
保存时会在 `~/.dsh/surfcore/backups/` 留一份 `qq-config-affinity-*.json`。
**重启 QQ 桥接后生效**；页面上的分数会立即随桥接写入更新，不需要重启 DSH。

## 每日曲线怎么来

- 桥接每次改分（私聊 +/-、她自己的 `qq_affinity`、每日衰减）都会落到 `affinity.json` 的
  `person.daily[YYYY-MM-DD] = {open, high, low, close, volume, estimated}`，保留最近 180 天；
- 页面取每天收盘分（`close`）连线；开始按天记录之前的日期，由本插件请求 Host 时从
  `memory-inbox.jsonl` **回放同一套加减分规则**估算，再把整段平移，让最后收盘 = 当前精确分数；
  这些点标 `estimated: true`，图上画成虚线段 + 空心点；
- 没有聊天的日期用前收补成平盘；曲线下方细柱 = 当天私聊条数（衰减记 0）。
- 历史估算只影响图表，不写回 `affinity.json` 的精确分数；`affinity.json` 里桥接写入的当日蜡烛
  会覆盖同一天的估算。

## 关系人格怎么切

- 默认 6 档：陌生（<20）/ 眼熟（20–39）/ 认识（40–59）/ 熟悉（60–74）/ 亲近（75–89）/ 特别（90+）；
- 桥接在私聊唤醒提示词里追加一行：
  `【关系设定 · 亲近】把对方当亲近的人：...（只调你对 TA 的关系分寸，不换核心人格；对方越界或你不想时仍然可以拒绝。）`
- 只对**当前私聊对象**生效，不会带到群聊或别的私聊；主人默认不套用（`persona.applyToOwner` 可开）。
- 文案在 QQ `config.json → socialV2.affinity.persona.tiers` 覆盖（每档 ≤300 字）；
  `persona.enabled=false` 关闭；`persona.applyToOwner=true` 让主人也按等级切换。
- 页面「关系人格」卡会读取 SurfCore 的 config，显示当前好友所处档位和 6 档文案；
  修改文案后重启 QQ 桥接生效。

## 失败路径

| 情况 | 页面显示 | code |
| --- | --- | --- |
| 找不到 SurfCore 仓库 | 需要 SurfCore + 下一步 | `AFFINITY_CORE_MISSING` |
| 找不到 QQ `config.json` | 需要检查 SurfCore 链接/路径 | `AFFINITY_ROOT_MISSING` |
| `config.json` 读不了 | 检查 JSON 合法性 | `AFFINITY_CONFIG_UNREADABLE` |
| 空 patch / 请求体过大 / 坏 JSON | 明确提示 | `AFFINITY_CONFIG_EMPTY` / `AFFINITY_BODY_LARGE` / `AFFINITY_BAD_JSON` |
| 其它 | 错误 + 下一步 | `AFFINITY_FAILED` |

## 安装 / 卸载

- 安装：插件管理器「安装本地插件」选择本目录，或在会话里用
  `plugin_manager install_bundle`，`target` 传本目录绝对路径。
- 卸载：插件管理器移除 `dsh-affinity`；不会删除 `affinity.json` 数据。
- 修改 `index.js` / `client.js` 后需要重载插件或重启 DSH。

## 限制

- 只展示**私聊好友**（用户选择）；群聊只影响心情，不建好友档案。
- 生气是全局心情（谁都一样）：≥50 时桥接在入站处直接不理人，生气期间的消息不进未读/记忆卡；
  说话难听、否认她是 AI、骂主人、拿她跟别人比、越界骚扰、笨问题和 12 小时内重复提问都会涨。
- 心情是启发式的，标签需要真实聊天校准；分数上限、日上限、衰减都在 SurfCore 的
  `src/affinity.js` 里，本插件不另调参数。
