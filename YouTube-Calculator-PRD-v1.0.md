# 海外工具网站矩阵 001｜YouTube 收益计算器 MVP

2026-12-16 · v1.0 · 已立项，待 Antigravity 开发

首版为免费英文工具，先验证英语自然搜索流量。广告留到流量验证后再评估。暂缓 PriceCheck 和 CueDesk。本文件取代 v0.1 作为开发依据。

## 筛选记录

KwsTrends 美国 Google Web Search 近 12 个月月均估算，KD 为该平台难度分。最后两列只统计本轮读取到的有数值的相关词表行，排除完全相同的主词。近义词、拼写变体可能重复，且包括较宽泛意图。行和只用于筛选，不能当成独立搜索人数或预期访问量。

| 英文关键词及来源 | 数据更新 | 月均 | KD /100 | 相关行 | 行和 |
|---|---|---:|---:|---:|---:|
| [youtube money calculator](https://www.kwstrends.com/keywords/us/youtube-money-calculator) | 2026-11-14 | 8,100 | 4 | 32 | 32327 |
| [3d printing cost calculator](https://www.kwstrends.com/keywords/us/3d-printing-cost-calculator) | 2026-10-31 | 1,900 | 22 | 44 | 6538 |
| [etsy fee calculator](https://www.kwstrends.com/keywords/us/etsy-fee-calculator) | 2026-11-10 | 2,600 | 25 | 40 | 4174 |
| [hourly to salary calculator](https://www.kwstrends.com/keywords/us/hourly-to-salary-calculator) | 2026-11-22 | 41,000 | 56 | 33 | 80040 |

YouTube 主词达到预设的月均千次、难度低于 25 和相关词行和过万条件。但 youtube views to money calculator 月均约 6000、KD 48，接近的长尾词竞争差异大。不可用主词 KD 预测排名。时薪换算难度高，Etsy 费用与 3D 打印成本的已取相关词未达到建议门槛。其余四组未取得同口径数据，均为未知。EPUB Converter 已有本地转换同类方案，Laser Engraving Calculator 同时涉及加工参数和报价，Crochet Calculator 包含不同针法任务，Video Storage Calculator 与视频文件大小估算重合。暂不以此给四组排序。PriceCheck 暂缓。

[yt.tools](https://yt.tools/youtube-money-calculator) 已支持正反算，[PostWithProof](https://www.postwithproof.com/tools/views-needed-calculator) 也能按目标估算播放量。待验证的价值是把创作者本月已有表现、剩余目标和计划发布数量放在一页。尚无独立流量和付费证明。只做一次低成本自然搜索实验。

## Antigravity 开发说明

在 MyCodex/overseas-tools/youtube-calculator/ 独立实现英文静态单页，预计首轮约 2–3 小时，超时优先保留计算与测试。不得修改其他项目、部署、接广告、收款、申请 API 或付费。交付源码、README 和测试结果。

- 页面标题 YouTube Money Calculator – Shorts & Long Videos。首屏两行分别输入当月长视频播放量、Shorts engaged views 及各自 USD RPM。可只启用一行。给出各自估算收入和总额。Try example 载入虚构示例，标注非行业平均。默认不填 RPM，不索取频道链接。
- 目标区可选输入月收入目标、剩余计划发布的同类视频数、未来视频类型。显示剩余收入缺口、所需新增播放量及每条平均所需播放量。明确假设旧视频后续新增收入为零，新增播放均发生在本月。允许切换两种类型对比，分别按全靠该类型补足计算，不能把两个结果相加。
- 依照 [YouTube 官方定义](https://support.google.com/youtube/answer/9314357?hl=en)，RPM 是分成后每千次的收入，可能包括非广告收入，Shorts 使用 engaged views。不能直接拿 CPM 或公开播放量代替，不重复扣分成。所有金额仅为情景估算，实际收入会随受众和变现情况变化。
- 算法为各行播放量 × 对应 RPM ÷ 1000，原始值合计后再展示两位小数。缺口取目标减合计与零中较大者。补足所需播放量为缺口 × 1000 ÷ 未来类型 RPM 向上取整，再除以剩余条数向上取整。用十进制定点或有理数避免浮点误差。负值、缺失必填项、非整数播放量及非正整数条数均明确报错。缺口为零时显示已达标。缺口大于零但对应 RPM 为零时提示无法补足。
- 验收示例为长视频 10,000 次、RPM 4，Shorts 100,000 次有效观看、RPM 0.05。合计 45 美元，目标 100 美元，剩余 3 条。全做长视频需 13,750 次，平均每条至少 4,584 次。全做 Shorts 需 1,100,000 次有效观看，平均每条至少 366,667 次。另测空输入、零 RPM、超额达标、单类型和重置。
- 手机 375px 无横向溢出，键盘可操作。所有计算在本地完成。无登录、无外部脚本、不保存用户收入数据。页面下方用英文展示示例、公式、RPM 解释及官方链接。

## 交互与交付验收

- 首屏先展示计算表单和估算收入，下方为可选目标区。英文按钮 Try example、Reset。未启用类型的数值不参与当月计算，未来类型独立选择，缺少对应 RPM 时只提示补填，无需开启当月该类型。
- 输入以美元为单位，RPM 支持最多 6 位小数，目标金额最多两位小数。观看量为非负整数，剩余条数为正整数。空目标仅隐藏规划结果，不应阻断基础计算。输入无效时清除受影响的旧结果，提示放在字段旁。重置后清除示例、错误及结果。
- 补充验收：当月 0 次，目标 1 美元，RPM 3 美元，剩余 2 条，应给出总计 334 次、每条至少 167 次。目标已完成时即使未来 RPM 为零也显示还需 0 次。未达标且 RPM 为零时禁止输出 Infinity 或 NaN。
- 网页无需后端即可本地预览。标题、用途、公式与示例使用可读取的 HTML 文本。提供启动命令、测试命令和结果，列明实际检查的设备或浏览器，未测项如实标记。交付后先本地验收，发布另行决定。

## 获客和止损

用户授权上线后只发一页。主词 youtube money calculator，正文回答 How many views per video do I need to reach my monthly goal?。以 Google Search Console 确认收录日为起点，记录美国网页搜索非品牌词的曝光、点击、查询和平均排名。第 14 天查收录与相关性，第 28 天复盘。若曝光不足 100，先诊断收录、排名和搜索意图，不开发第二页。若至少 100 次曝光且至少 5 次点击，继续观察并收集自愿反馈。若曝光足但点击少，改一次标题再观察 14 天。以上为自定实验阈值，不能证明盈利。没有真实使用证据前，不接支付或扩站。
