# 海外工具网站矩阵 01｜批量改价核对器

2026-12-15 · 调研与 Antigravity 开发规格 v1.0 · PriceCheck 为内部代号，未定品牌

**决策：建议仅批准两天以内的本地验证版。** 目标客户是每次用电子表格给一批商品统一调价的英文 Shopify 商家或代运营。让用户回答“本来要全部涨 10%，哪几行没按这个比例改？”不承诺导入安全。尚未得到用户立项确认，亦未验证付费需求。旧 CueDesk 保留为独立备选，不继承其需求。

## 1　为什么选这个任务

示例：100 个 SKU 中，97 个按计划调价，2 个漏填公式，1 个小数点错位。普通差异列表可能突出 98 个变化，却把最想找的两个未变化项隐藏掉。用目标规则直接生成三项待查清单。此为构造场景，不是实测案例。

| 方向与本轮检索词 | 公开证据 | 取舍 |
| --- | --- | --- |
| 字幕 · YouTube VTT duplicate cleaner | [Instacap](https://getinstacap.com/tools/vtt-cue-cleaner) 已提供免费滚动字幕去重，[Gen Feeds](https://genfeeds.com/en/tools/subtitle-converter/) 支持批量转换 | 逐处撤销是否足以吸引迁移未知，暂缓 |
| 图片 · batch compress images to target KB | [OneTap Save](https://onetapsave.com/compress-images-locally) 已有本地批量目标大小压缩 | 首页承诺相近，缺乏明确切入点 |
| Markdown · paste Markdown Google Docs | [Google 帮助](https://support.google.com/docs/answer/12014036?hl=en) 已说明粘贴转换 | 基础需求有原生路径 |
| PDF · split PDF by bookmarks | [PDFsam Basic](https://pdfsam.org/pdf-split/) 免费按书签拆分 | 仅免安装不足以支持收费假设 |
| CSV · Shopify bulk price increase percentage | [商家社区讨论](https://community.shopify.com/t/price-increase-by-percentage-on-all-products/134881/2) 提到导出后在表格内批量改价；[另一讨论](https://community.shopify.com/t/how-to-update-product-prices-without-deleting-images-in-bulk-editing/25814/1) 记录改价时担心图片丢失 | 工作流程可复现，核对准确率可验收。图片问题不在本工具能力内 |

以上每类只查一个细分任务。公开检索与官网信息未经过逐站上传实测。社区历史问题只能证明工作流程曾存在。没有可靠的月搜索量、关键词难度、用户访谈、成交或收入数据。选择依据是能否用低成本实验判断价值，不能据此宣称流量最大或竞争最低。

### 直接替代品与反证

- [ImportProof](https://importproof.pages.dev/) 已比较原始与编辑后的商品文件，识别空值、变体与条码风险。通用导入检查已有直接竞品。
- [SaleGuard](https://getsaleguard.com/tools/price-change-checker) 面向促销价格变更与恢复检查。不能把“前后对比”当成独家功能。
- [Backstep](https://apps.shopify.com/backstep) 提供供应商更新、预览与撤销，页面列有免费方案及每月 19 美元档。其付费范围包含执行更新，不能类推只读工具的付费率。
- 最强替代方案可能是 Excel 中查找 SKU 后用 ROUND 计算预期价并筛选。若目标用户已有可靠模板，且使用本工具没有节省时间，就终止。
- [Shopify CSV 官方说明](https://help.shopify.com/en/manual/products/import-export/using-csv) 区分空值、缺列及关联列。工具只核对所选价格列，无法模拟导入、检测全部字段或断言变体会怎样变化。

**待证假设**：用户有同一批次、相同范围且含唯一 SKU 的两份表，并希望独立检查统一百分比调价。尚未证明竞品缺少等效规则，也未证明商家愿意多做一步。

## 2　交给 Antigravity 的执行指令

> 仅在用户确认开工后执行。请在 MyCodex/overseas-tools/price-check/ 新建独立英文静态应用。按本文第 2 至 5 节实现 P0，先建立测试夹具和失败用例，再写纯计算模块，最后接界面。建议 Vite + TypeScript、Papa Parse、Vitest，锁定依赖版本。所有依赖本地打包。不要修改同级 CueDesk 文件和人类观察站资料。不要部署、注册账号、接支付或调用收费 API。交付源码、锁文件、README、示例 CSV、测试结果及已知限制。运行测试与生产构建，列出实际验证的浏览器；未执行项目标明未验证。若预计超过两个开发日，先交计算模块与可用单页，延后装饰和附加功能，不得静默缩减校验。

### 页面与流程

1. H1 “Did every SKU get the right price?” 副标题 “Compare two CSVs against your planned percentage change. Files stay in your browser.” 首屏提供 Try sample 和两栏 Original CSV / Edited CSV。样例无需注册，载入后自动演示 +10%，标明 Sample data。
2. 明示两份表应仅含同一批待调整商品，且每个变体有唯一 SKU。用户分别确认 SKU、Price 列，展示前三条记录，支持替换和交换文件。切换样例前提示会清空已有输入。
3. Planned change (%) 必填，正数涨价、负数降价；实际文件不默认套用样例值。示例显示 10.00 → 11.00，避免假设美元。按钮 Check prices。
4. 显示检查覆盖度、符合、漏改、改错、无法核对五项，默认看异常。筛选状态、精确搜索 SKU、定位原始记录。结果列为 SKU、Original、Expected、Edited、Difference、Status、两侧记录号。未核对项显示原因及处理建议。按绝对差额降序，同差按原顺序，无法计算项单列优先展示。
5. Download issues CSV 导出所有异常，不受搜索分页影响。无异常时禁用。Reset 清空所有数据。修改输入立即作废旧结果和下载。常驻提示 “Price check only. Other fields and import behavior are not verified.” 禁用 Safe to import 等承诺。

## 3　P0 数据契约

| 项目 | 必须实现 |
| --- | --- |
| 文件 | 每份最多 10 MiB、50,000 条数据记录，UTF-8 可带 BOM，逗号分隔，支持 CRLF/LF、引号内逗号、双引号转义及跨行字段。忽略完全空行。按逻辑记录编号，表头为 1。非法编码、列数不齐、未闭合引号、空表、空或重名表头、超限均阻断并说明文件和原因 |
| 列映射 | 只在唯一命中时预选 SKU / Variant SKU 和 Price / Variant Price，表头去边空白且不分大小写。绝不自动选 Compare At Price、Cost 或地区价格。多候选须手选；两列不能相同 |
| 身份 | SKU 始终按字符串精确匹配，保留前导零、大小写、内部空格。空白或带首尾空格的键不自动修复，逐条列为无效。禁止按行号、标题或近似文本回退。商品图片附加行无 SKU 也标为无法核对 |
| 范围 | 两份表内所有行均视为目标范围。按两侧有效键并集检查。任一侧同键多行则整组标 Duplicate，展示所有记录号，不配对。其次单侧出现标 Only in original / Only in edited，不推断实际增删。再检查价格是否合法 |
| 价格 | 同一币种，两位小数体系。去边空白后仅接受 1–10 位非负整数及可选 1–2 位小数，点作小数点。0 合法，空值、负值、货币符号、科学记数、千分位或更多小数均为 Invalid price。不得将空值转 0 |
| 规则 | 调幅 −100.00% 到 +999.99%，最多两位小数，允许 0。以整数基点 b 表示，10% 为 1000。用 BigInt 计算预期分值 floor((原价分 × (10000 + b) + 5000) / 10000)，只在最终四舍五入一次。差额 = 实际分 − 预期分。禁止浮点容差 |
| 分类 | 实际等于预期为 Correct，含舍入后不变；否则实际等于原价为 Missed，其余为 Wrong。不能配对或价格异常均归 Unchecked。禁止通过误差阈值隐藏异常 |
| 统计 | 每个有效键一项，每个无效键记录独立一项。总项 = 四类之和；覆盖度 = (Correct + Missed + Wrong) / 总项。另报两侧输入记录数。零可比项时显示 No comparable SKUs，不显示全部通过 |
| 导出 | UTF-8 BOM CSV，含 sku、original、expected、edited、delta、status、reason、original_records、edited_records，金额固定两位，缺失留空。使用规范 CSV 转义，将可能被表格解释为公式的外部文本转为安全文本，界面原样显示。仅导出报告，不生成回写文件 |

## 4　测试夹具及验收

原始表 original.csv：

~~~csv
Variant SKU,Variant Price
001,10.00
B,20
C,30
D,0.05
E,9
F,8
F,9
G,10
~~~

编辑表 edited.csv：

~~~csv
SKU,Price
D,0.06
C,3
B,20
001,11
F,8.80
G,
H,12
~~~

+10% 时，原始 8 行、编辑 7 行、共 8 项，覆盖 4/8。001 与 D 正确，B 漏改（预期 22.00，差 −2.00），C 改错（预期 33.00，差 −30.00）。E 仅原表，H 仅新表，F 重复，G 价格为空。异常报告共 6 项。交换行序不改变分类。

追加自动化测试：

- 001 和 1、abc 和 ABC 分别为不同键。空键不得互相匹配。重复键两侧均有多条也只计一组。含逗号或跨行描述不影响匹配。
- 0.05 降 10% 得 0.05，标正确。0 降 100% 得 0。10.00 涨 12.34% 得 11.23。调幅越界、空调幅、重复表头必须阻断。
- 价格为 1.005 或 1e3 必须标无效。只要存在未核对项就显著提示覆盖不足。替换文件后旧报告不可下载。
- 样例和用户文件切换、搜索后导出全部异常、无匹配键、键盘操作、移动端 375px 宽度均需检查。表格可局部横向滚动。
- 处理两份各 50,000 行的合成文件，使用 Worker 或等效方式保持界面可交互，分页 100 条。记录设备、浏览器与三次耗时，中位数目标 3 秒内。检查 Chrome 和 Safari，文件解析及导出期间无外发请求、无持久化、无第三方分析脚本。

## 5　范围与交付边界

不做 XLSX、供应商自动匹配、混合调幅、尾数 .99 规则、跨币种、批量写入、店铺授权、自动修复、账号、支付、云存储及其他工具页。README 写清安装、启动、测试、构建、样例预期、隐私与限制。若程序只能核对部分商品，明确列出无法核对项，不给全表保证。

## 6　验证与停止条件（项目负责人执行）

1. 开发前用上述脱敏样例对照 ImportProof、SaleGuard 和表格公式，记录能否直接指出 B 漏改与 C 改错、操作步骤和耗时。若免费替代品同样直观地完成任务，先暂停。本轮未实际上传样例。
2. 优先找最近 90 天用过 CSV 调价的 5 位商家或代运营。问上次怎么选择商品范围、如何核验、SKU 是否唯一、是否保留原表以及如何处理尾数。若少于 3 人具备双表和统一调幅条件，停止当前设计。不要索取原始商业文件。
3. 试用者在自己设备上操作。至少 3/5 独立找齐预埋错误、耗时中位数比现有方法减少 30%，且至少 2 人愿意下次调价再用，才考虑公开测试。任何静默漏报先修复。门槛是决策建议，不是已取得的结果。
4. 获客实验优先做英文实操教程 “How to check a bulk price increase in Shopify CSV files”，重点演示漏改案例。候选词 check Shopify CSV price changes、verify bulk price increase by SKU。经授权上线后分别观察搜索展现、点击和自愿反馈，不把示例点击当成真实使用。不未经许可发帖或联系商家。
5. 单次核对先免费。仅在代运营反复需要客户交付报告时，展示按品牌导出报告的 9 美元一次性试购概念。区分口头兴趣和真实订单。未确认需求前不接收款、不购域名、不扩矩阵。
