# Project Context

## Spelling Bee 决赛冲刺（2026-12-27 至 2027-01-16）

- 仅在 Spelling Bee 且原新词目标为19，或至少100词且80%已学的大型词库启用；1月17日自动恢复常规模式，其他词库不变。每天默认总量67，今日可单独调为0–67（次日恢复67），不改旧新词设置。
- 本轮覆盖以12月27日起实际完成的新词或复习去重计算，目标为决赛前每个当前词库词至少接触一次；实际完成复习历史（阶段作为兼容下限）决定低频优先级。未覆盖词优先；无/一次/两次且到期、薄弱及其他到期词依次排，未到期的未覆盖词也纳入。保留原到期日期、完成记录与独立词库。
- 每日未覆盖配额至少约2/3，并根据剩余天数动态提高；其余优先最新标记薄弱且到期的词，不足用未覆盖及其他到期词补齐。跨频次混排，普通词和长词（7字母起）各以25%为目标，尽量保持20%–30%。未覆盖词按各组剩余数量动态分摊，计算时计入今日已完成和薄弱复习词。普通词目前均为短词。各组内按低频、逾期顺序选取，候选不足时由其余组补足。mixVersion=2 首次重排保留今日已完成词和预算。已完成不重复占用新名额；中断、调量、跨设备合并不提前推进记忆。
- 今日预算随日记录 sprintPlan 同步，以最近修改时间合并；旧客户端缺字段不会覆盖。今日在途列表保持稳定，只在剩余容量变化、首次升级或冲突时重新计算。风险展示独立词覆盖、剩余容量、缓冲/缺口、理论最早覆盖日期；分别预估次日恢复67与维持所选数量的容量，不代表实际掌握或保证完成。
- 冲刺不自动额外加练，考试日保留为休息/比赛日。


## 新词优先与词库统计（覆盖下面旧排程规则）

- 每日新词设定是目标，不是由复习挤占的上限。词库新词足够时先保证目标，再用建议总量（公式不变）的余额安排复习。所有已到期的首次复习优先（包括以前未排上的词），其余再排，每组按原到期日期从早到晚；排不下的保留原到期日，后续继续排队。
- 不移除任何已完成项目；若已完成复习挤占新词名额，补足新词可使当天超过建议总量。主动加练仍可在当日完成后开启。
- 完整词库显示当前查看词库的全部、已学习、待学习数量，不随搜索过滤改变。复习次数从每日完成的复习记录推导，同一词同一天计一次；首次学会不计，标记不熟练的复习计入。早期历史不完整时，现有复习阶段作为次数下限。

## Spelling Bee mixed intake

Bonus difficulty mix overrides the previous global shortest-first policy: within the existing Bonus quota, split unseen words at 7 spelling letters and aim for half short (≤6), half long (≥7). Pick shortest first within each group and interleave the picks. Odd extra slots alternate by local calendar day; count today's completed Bonus words when re-planning. If one length group runs out, fill from the other. Standard/Bonus slider and review rules are unchanged.

Latest UI override: use a native Bonus-percentage range slider (10–100, step 10, default 50), not a binary switch. Store settings.beeBonusPercent and synchronize it; legacy beeRatio standard/equal migrate to 30/50. Preview on input and commit on change. Honor 100% Bonus when available, removing the earlier forced-both-groups constraint. Keep completed new words and all memory. Display both percentages, round for small batches, and fall back to the available group when one is exhausted. Preserve numeric choices when older clients without this field synchronize.

Latest override: default standard:Bonus ratio is 1:1. A switch in Progress/Settings (visible only for Spelling Bee) selects 1:1 on / 7:3 off, immediately saves and syncs settings.beeRatio ('equal' / 'standard'). Legacy states migrate to equal without touching memory. Counts use today's completed new learning plus remaining new slots, not historical imbalance; odd totals round in alternating calendar days. Preserve completed items, order standard randomly and Bonus shortest-first. Older clients lacking the field must not clear a saved ratio. This supersedes the earlier fixed 7:3/cumulative-history rule.

Updated ordering: standard new words use a deterministic daily shuffle seeded by local date, bank ID, and word ID. Bonus new words remain shortest-first. Reopening or syncing the same day must not reshuffle the standard set; another date can produce a different order. This supersedes the earlier rule that both groups are shortest-first.

The custom bank named Spelling Bee uses the supplied photo's Parts 1–4 as standard words; other words in that bank are Bonus. Cross-section duplicates count as standard. Only new-word generation changes: target cumulative 70% standard and 30% Bonus using actual learned words in this bank, never reviews or other banks. Ten fresh words yield 7+3; five alternate 3+2 and 4+1. Groups are interleaved, and each group is shortest-first. Batches of at least two contain both groups when available; one-word batches balance over time. Exhaustion falls back to remaining unseen words. Completed words and memory are never changed; uncompleted current new items are rebalanced. This rule currently matches the bank name Spelling Bee, case-insensitively.

## 项目目标

为 Cambridge English Pre A1 Starters 学习者提供一个简单、适合手机使用的每日英语听写工具。学习者每天完成一组新词和一组按记忆曲线到期的复习词。

## 已确认的产品规则

### 词库

- 词库来自用户提供的 Cambridge Starters A–Z Word List 图片。
- 当前程序内置 495 个词条。
- 自定义词库的管理（增加和删除）与单词录入分开。录入可手动输入，也可从图片库、文件选择或调用摄像机拍摄图片做浏览器内英文 OCR；识别文本必须人工核对后保存。
- 管理列表的每个词库都能打开词条详情；查看只改变当前展示，不改变每日听写词库或学习进度。
- 切换词库后，今日新词、到期复习和积压统计只取当前词库的词；其他词库的记忆和到期日期保留，切回时继续安排。跨库重复英文词各自拥有独立进度；旧版共用的编号会迁移为各词库独立编号，Starter 记忆保留。
- 删除自定义词库保留已学习的单词、复习记录和同步所需的删除状态；Reset 清除学习记录但保留词库目录。
- 英美表达、斜杠变体和括号说明保留在显示文本中。
- 发音时去掉括号说明，并优先读取斜杠前的表达。

### 每日学习

- 默认每天最多新学 5 个词，建议总量 15 个。
- 到期复习全部显示，按到期日期从早到晚排列，不设硬上限。
- 尚未开启的新词按实际拼写字母数从少到多安排；空格、标点、括号说明和斜杠后的变体不计入首个拼写长度，同长度词沿用词库顺序。
- 升级时重新评估当天计划，保留已完成项目和记忆记录。未完成的新词仍可再次安排，不会因显示过而永久跳过。
- 用户只输入每日新词上限（1–20），查看建议、可下调、确认后才保存。建议总量=max(10, 新词上限×3)。
- 修改数量后，当天已经完成的词必须保留。
- 复习词不足时，只显示实际到期的词。
- 新词数量=min(新词上限, max(0, 建议总量−当天复习数))；已完成新词始终保留。复习超量时暂停新词，显示全部复习并提示分批完成。

### 记忆曲线

- 新词首次完成后，下一次复习安排在 1 天后。
- 此后的间隔依次为 2、4、7、15、30、60 天。
- 完成 60 天阶段后，每次继续按 60 天安排巩固。
- 只有用户完成某个词时，才推进该词的复习阶段。

### 完成状态

- 用户可以输入听到的内容并检查，也可以点击“我会了”。
- 完成的词在当天列表和完整词库中划线。
- 每日全部完成后显示完成提示。

### Reset

- Reset 必须有确认提示。
- Reset 会清除学习记录、单词划线状态、复习阶段和自定义数量。
- Reset 后恢复新词上限 5、建议总量 15；兼容字段 reviewCount 仍为 5，但不再用于限制复习。

## 技术现状

- 单页静态应用，全部 HTML、CSS、JavaScript 和词库位于 `index.html`。
- 不依赖服务器数据库或登录系统。
- 使用 Web Speech API `speechSynthesis`，语言为 `en-GB`。
- 使用设备本地日期生成每日计划，不能改成 UTC 日期。
- 使用 `localStorage` 键 `starter-dictation-v2` 保存数据。
- 当前数据结构版本为 `4`，包含 `days`、`memory`、`settings`、`startedAt` 和同步世代信息。
- 旧版学习记录会在首次打开新版时迁移到记忆曲线结构。
- 正式网站部署在 Cloudflare Pages：<https://starter-daily-dictation.pages.dev>。
- 家庭同步使用 Cloudflare Pages Functions 与 D1；本机缓存仍是离线保护层。
- 旧客户端升级后第一次同步必须先在 D1 保存完整备份，再做并集合并与完整性校验。
- 普通同步不得用云端快照直接覆盖本机状态；Reset 使用递增世代隔离旧离线记录。
- 家庭同步启用后，前台页面每 5 秒拉取一次云端状态，并提供手动立即同步和云端版本/时间提示。
- 同步请求进行期间发生的本机操作必须排队再次上传，不能被较早返回的云端响应覆盖。
- 云端合并后必须重新评估当天到期复习词，并保留当天已完成项目。
- 时间模拟控件只能在 Cloudflare 预览域名或本地开发环境显示；测试日期随家庭同步码共享。正式域名必须隐藏且使用真实本地日期。

## 当前限制

- 未启用家庭同步时，学习记录不会跨设备同步。
- 浏览器可用的英语语音由设备系统决定。
- 网站当前没有账户、服务端数据库或家长管理界面。

## Work 与 Codex 协作约定

- ChatGPT Work 用于讨论需求、确认规则和验收界面。
- GitHub 是源代码和长期项目上下文的唯一版本来源。
- Codex 开始任务前应阅读本文件和 `AGENTS.md`。
- 每项功能使用独立分支；测试通过后再合并到 `main`。
- 未经明确要求，不直接部署正式环境。


## Daily review batches (supersedes prior unlimited daily-list rule)

Today is limited to the suggested total. All due first reviews come before repeat reviews, oldest due first within each group. Preserve completed items even after lowering the target. Excess reviews remain in memory at their original dates and appear as a separate backlog count. Completing today succeeds even with backlog. Continue review explicitly adds up to five words; the per-day extraReview allowance defaults to zero and synchronizes by maximum, never sum. No automatic refill on completion or sync. Memory and existing dates are never reset.

