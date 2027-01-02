<div align="center">
  <img src="docs/images/hero-banner.jpg" alt="GradHub 保研推免信息平台：把散落在官网的招生信息，汇成一张清晰的升学地图" width="100%" />
</div>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-6-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 6" />
  <img src="https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite 8" />
  <img src="https://img.shields.io/badge/Node.js-24-5FA04E?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js 24" />
  <img src="https://img.shields.io/badge/License-CC%20BY--NC%204.0-f0a020?style=flat-square&logo=creativecommons&logoColor=white" alt="CC BY-NC 4.0" />
  <img src="https://img.shields.io/badge/Planned%20Domain-gradhub.devnest.top-2563EB?style=flat-square&logo=googlechrome&logoColor=white" alt="Planned domain: gradhub.devnest.top" />
</p>

<p align="center">
  <b>把分散的官网信息，整理成清晰的升学路线。</b><br/>
  面向保研学生的高校、研究所、实验室与推免信息一站式平台
</p>

<p align="center">
  <a href="#核心功能">核心功能</a> ·
  <a href="#界面一览">界面一览</a> ·
  <a href="#快速开始">快速开始</a> ·
  <a href="#自动采集与更新">自动采集</a> ·
  <a href="#人工维护与纠错">人工更新</a> ·
  <a href="#写在最后">写在最后</a>
</p>

## 项目简介

保研季的信息散落在高校研究生院、学院官网、中科院研究所和实验室的各个栏目中。通知更新快，截止日期各不相同，同一条公告还可能出现多个版本。

**GradHub** 把「自动发现数据源 → 增量采集 → 校验与整合 → 检索对比 → 人工纠错」做成一条可持续运行的链路。前端使用 **React + TypeScript + Vite** 构建为静态站点，采集器使用 **Node.js** 独立运行。源码随附经过核对的本地快照，打开页面即可检索，无需等待目标官网响应。

| 230 | 245 | 2,958 | 147 | 116 |
| :---: | :---: | :---: | :---: | :---: |
| 自动采集入口 | 整合后公告 | 师资记录 | 双一流高校 | 中科院单位及下属记录 |

<sub>数据为当前源码与所附数据的展示口径。收录数量会随官网变更和同步范围变化，不代表全国所有院系的完整覆盖。</sub>

## 核心功能

| 模块 | 你可以做什么 | 设计亮点 |
| --- | --- | --- |
| **推免资讯** | 按夏令营、预推免、冬令营、推免招生、科研训练筛选；按地区、院校和报名状态定位机会；查看发布日、截止日期与官方原文 | 发布时间按北京时间计算，区分未开始、报名中、已截止和待核实；可按「截止优先」排序，不错过近期节点 |
| **院校机构** | 检索高校、中科院研究所与下属单位；按 985、211、双一流、中科院筛选；查看院系、研究所、重点实验室与机构简介 | 院校与单位采用分层模型，公告、教师都归属于明确单位；历史名称与官网新发现实验室分别标注来源 |
| **导师库** | 按院校、院系筛选；用姓名、职称或研究方向组合搜索；回到教师官方主页核实 | 每条师资记录保留公开出处；区分研究部门与个人研究方向；不采集联系方式，不把名录收录等同于招生资格 |
| **对比排名** | 在「公告数量」与「教师数量」间切换，按并列名次查看收录情况；选择 2–3 所高校逐项对比 | 对比表覆盖城市、建设项目、建设学科、收录机构、师资与公告数量、活动类型、最近发布等信息 |
| **我的收藏** | 星标感兴趣的通知，在「我的收藏」中集中回看 | 收藏仅保存在当前浏览器，不需要注册账号，不上传个人数据 |
| **数据来源** | 查看每个入口的最近成功日期、条目数、同步失败状态；浏览官网发现链接与停用入口 | 自动发现与人工维护相互独立，来源可追溯，异常不会被静默忽略 |

## 界面一览

<p align="center">
  <img src="docs/images/showcase-grid.jpg" alt="GradHub 界面与使用方法四格图" width="100%" />
</p>

- **01 掌握动态**：在「推免资讯」中切换活动类型，组合地区、院校与报名状态，快速找到仍可报名的项目。
- **02 浏览机构**：在「院校机构」中查看高校、院系团队、重点实验室和数据来源，点开机构卡片查看官网栏目。
- **03 搜索导师**：在「导师库」输入研究方向，例如「机器学习」，再按院校或院系缩小范围，通过官方链接核对详情。
- **04 对比目标**：在「对比排名」中点击「加入对比」，选择 2–3 所高校后，对比表会显示在榜单上方。

## 项目特色

### 自动发现，让数据源持续生长

采集不只依赖预先写死的列表。发现任务会从已登记机构的官网和研招入口出发，识别招生、师资、科研平台、院系与重点实验室栏目，并把可稳定解析的入口接入后续同步。中科院研究员名录中具有独立档案链接的师资，也会在姓名可核实后自动收录。

### 兼顾时效与准确

- 通用列表要求存在唯一且有效的发布日期，并回到原文核对标题。
- 专用解析覆盖不同站点结构，包括分列年月与日期、同源翻页、Nuxt 内嵌数据和直接链接的 PDF。
- 同一公告的多个官方出处自动合并，不同院系独立发布的同名公告分别保留。
- 自动解析的截止时间距发布超过 180 天、不同来源时间冲突、正文长期未复核或来源同步失败时，暂停相应倒计时并提示查看原文。
- 教师目录记录量骤降超过 30% 时保留旧快照，等待复查。

### 自动采集与人工维护协同

自动快照、人工核对资料与人工修订分层保存。维护者可以补充公告、教师、简介与采集入口，也可以覆盖错误日期或撤回指定公告。重新同步不会冲掉人工修订。

### 结构化、模块化、面向对象

领域模型、平台服务、HTTP 客户端、解析器、发现任务和同步任务各司其职。前端构建不依赖采集站点在线，本地快照与静态产物均可复现。

## 快速开始

需要 **Node.js 24** 与 npm。

```bash
# 在项目根目录安装依赖
npm ci

# 启动本地开发站点
npm run dev
```

默认访问 `http://localhost:5173`。首次启动直接读取随源码提供的快照，不需要先运行爬虫。

```bash
# 离线运行测试
npm test

# 类型检查并构建静态站点
npm run build

# 预览生产构建
npm run preview
```

| 命令 | 作用 |
| --- | --- |
| `npm run dev` | 启动 Vite 开发服务器 |
| `npm run discover` | 自动发现官网栏目并更新网络目录 |
| `npm run discover -- pku thu` | 只检查指定机构的官网栏目，标识省略 `org_` 前缀 |
| `npm run sync` | 增量采集公告、教师与机构简介，更新快照 |
| `npm run sync -- pku thu` | 手动刷新指定机构的数据 |
| `npm run sync -- --full` | 重新读取配置范围内的列表、正文与教师详情，仍保留翻页上限 |
| `npm run update -- update.json --check` | 校验人工更新文件，不写入正式数据 |
| `npm run update -- update.json` | 正式导入人工更新 |
| `npm run add -- notice --url <原文> --unit <单位> --check` | 从原始页面提取公告草稿并预览，不写入 |
| `npm run add -- notice --url <原文> --unit <单位>` | 从原始页面提取并写入人工公告；可用参数覆盖识别结果 |
| `npm run add -- teacher --url <主页> --unit <单位> --name <姓名> --role <职称>` | 从公开师资主页补录教师资料 |
| `npm run import:issue` | 在 Actions 中解析已审核的 GitHub Issue 表单并写入人工资料 |
| `npm test` | 运行解析、归属、合并、日期、人工修订与排名测试 |
| `npm run build` | 执行 TypeScript 检查并生成 `dist/` |
| `npm run report` | 根据当前快照生成 Markdown、JSON 与 CSV 报表，写入 `reports/` |
| `npm run preview` | 本地预览最近一次构建 |

## 使用方法

1. **查通知**：进入「推免资讯」，先按活动类型筛选，再选择省份，在弹出的城市面板中选择具体城市，也可选择「全省」，然后按院校或报名状态继续筛选。列表中的「报名中」「未开始」「已截止」「查看原文」是时间窗口提示，资格、名额与材料要求以官方原文为准。点击条目可查看详情、收藏、分享或前往原文。详情中的「分享资讯」会调用系统分享面板，不支持时自动复制可直达该公告的链接；打开分享链接会直接弹出对应资讯。
2. **选机构**：进入「院校机构」，按建设项目、省市两级地区和收录情况筛选。点击高校可查看院系、官网栏目、教师与公告入口。「数据来源」页签展示自动发现的栏目及最近检查日期。
3. **找导师**：进入「导师库」，输入研究方向关键词，例如「机器学习」「自然语言处理」，或输入姓名和院校。搜索结果可继续按院校、院系筛选，每条记录都能回到公开师资页面。
4. **做对比**：进入「对比排名」，选择「公告数量」或「教师数量」榜单，把 2–3 所目标院校加入对比。榜单同数并列，仅反映本站收录量，不能衡量学术实力或录取难度。
5. **常回看**：点击公告右侧星标保存到「我的收藏」。收藏保存在当前浏览器，清除站点数据后需要重新标记。
6. **共建设**：进入「数据共建」，可读取官方原文预填公告，或手动填写公告、教师资料并生成 GitHub Issue。仓库也提供对应的 GitHub Issue Forms。

> [!TIP]
> 搜索支持空格分隔的组合关键词。例如在推免资讯中搜索「北京 夏令营」，或在导师库中搜索「清华 机器学习」。

## 自动采集与更新

```mermaid
flowchart LR
    Official["高校与研究所官网"]:::source --> Discover["Discover<br/>自动发现栏目"]
    Registry["机构底册<br/>高校 · 中科院单位"]:::source --> Discover
    Discover --> Network[("network.json<br/>栏目目录与状态")]
    Network --> Sync["Sync<br/>增量采集与解析"]
    ManualFeed["人工指定的官方栏目"]:::source --> Sync
    Official --> Sync
    Sync --> Snapshot[("snapshot.json<br/>自动快照")]
    Snapshot --> Platform["Platform<br/>整合 · 去重 · 校验 · 统计"]
    Verified["verified.ts<br/>人工核对"] --> Platform
    Revision["manual.json<br/>人工修订"] --> Platform
    Platform --> Web["React 静态站点<br/>检索 · 筛选 · 对比 · 收藏"]

    classDef source fill:#eaf2ff,stroke:#9ab8f5,color:#183153
    classDef core fill:#245df2,stroke:#245df2,color:#ffffff
    class Platform core
```

### 发现与同步

```bash
# 全量发现一轮，再同步一轮
npm run discover
npm run sync

# 只更新北京大学与清华大学
npm run discover -- pku thu
npm run sync -- pku thu
```

发现与同步是两个步骤。先发现，再同步，新增栏目才会贡献公告或师资。执行本地命令只更新工作区文件，不会自动提交 Git。已构建的站点需要重新构建后才会展示新快照。

- **发现**：从官网导航和预置研招入口提取目标栏目。每个机构每轮限制访问页数，985 高校最多 16 页，其余机构最多 10 页，优先检查推免、研究员目录及尚未检查的入口。
- **访问规范**：`SiteReader` 按站点读取 `robots.txt`、限速与重试，支持编码识别、同源重定向及文字版 PDF。每个站点串行访问，不同站点有限并发，不执行第三方页面脚本。
- **增量策略**：每个普通列表每轮最多读取三页。新公告、标题或发布日期变化、近 45 天公告、未截止公告与上次读取失败的正文会优先复查。
- **异常隔离**：部分入口失败时，其他成功结果仍会写入快照，命令返回非零状态。失败的来源会保留上次可信数据并标记状态，页面暂停对应自动倒计时。
- **工作流容错**：Actions 中通过 `GRADHUB_ALLOW_PARTIAL_SYNC=true` 仅降级已隔离的来源失败并输出告警；未捕获异常、测试或构建失败仍会中止工作流。
- **人工全量**：`npm run sync -- --full` 忽略当天缓存重新检查配置范围，但不会突破每轮翻页上限。

### 自动更新计划

[GitHub Actions 工作流](.github/workflows/sync.yml)默认关闭。启用时，在仓库变量中设置 `GRADHUB_AUTO_SYNC` 为 `true`，并允许工作流向默认分支写入快照。

计划每天北京时间 08:17 发现新栏目，并在其余时段每两小时同步一次。实际触发时间取决于 Actions 队列。测试与构建通过后，工作流只提交有变化的 `snapshot.json` 与 `network.json`。手动触发工作流同样会执行发现、同步、测试与构建。

测试、构建与数据提交均成功后，工作流还会把本次生成的 `dist/` 发布到 `page` 分支；任一阶段失败时不会覆盖已发布页面。发布结果同样记录在每次运行的采集报表中。

每次运行结束都会生成数据采集报表，即使部分阶段失败也会保留现场信息：

- Actions 运行摘要页直接展示运行结论、阶段结果、数据概况、近期可行动公告、同步失败来源和首页未解析机构。
- 同一任务自动上传 `gradhub-sync-report` 产物，保留 30 天，可在运行页面底部下载。
- 产物包含 `sync-report.md`、`sync-report.json`、`source-status.csv` 与 `unresolved-institutions.csv`。

本地可执行 `npm run report` 生成相同格式的报表，输出目录 `reports/` 不进入 Git。

## 人工维护与纠错

人工新增有两条路径：面向维护者与外部贡献者的 GitHub Issue 表单，以及直接对着官方原始页面提取的网页/命令行工具。两者最终都写入 [manual.json](src/data/manual.json)，不会改写自动快照。

### 从 GitHub 表单新增

1. 打开仓库的 **Issues → New issue**，选择「新增推免公告」「新增教师资料」或「补充机构资料」。[数据共建页](src/Contribute.tsx)也能生成预填好的 Issue。
2. 填写单位标识与官方 HTTPS 链接，勾选“已打开官方原始页面并核对”。Issue 提交后只带 `data-submission` 标签，不会直接进入数据。
3. 维护者对照原文复核，并为 Issue 添加 **`data-approved`** 标签。只有这个标签会触发 [manual-intake.yml](.github/workflows/manual-intake.yml)。
4. 工作流只解析白名单表单字段，经 `mergeManual` 校验官方域名、日期关系、单位归属和联系方式边界，再运行测试与构建。全部通过后才提交 `manual.json`，随后将页面发布到 `page` 分支，发布成功后关闭 Issue；导入或校验失败则不写入。

表单导入是幂等的：同一公告按 URL 覆盖，同一教师按单位、姓名与主页覆盖。单位标识可在站点“院校机构”查询，或运行 `npm run update -- --units 关键词`。Issue 正文属于外部输入，导入器不会执行其中的脚本、命令或链接。

### 从官方原文新增

部署到 Vercel 后，「数据共建」页的“读取原文”会调用 [api/extract.ts](api/extract.ts)。服务端遵守 `robots.txt`，只允许 `edu.cn`、`ac.cn`、`cas.cn` 官方域名，从原始页面预填标题、发布日期、类别和截止时间；确认提交前仍可逐项修改。Vite 纯本地开发没有 `/api` 函数，此时可直接手填，或使用下面的命令行读取同一页面：

```bash
# 先预览提取结果，不写入
npm run add -- notice --url https://astro.tsinghua.edu.cn/info/1089/2319.htm --unit astro --check

# 确认后写入；可显式覆盖自动识别值
npm run add -- notice --url https://astro.tsinghua.edu.cn/info/1089/2319.htm --unit astro \
  --title "清华大学天文系2026冬季优秀大学生科研训练" --category 科研训练 \
  --published 2026-12-14 --deadline 2026-12-30T09:00

# 教师资料：研究方向可从公开主页提取，也可用 --research 填写
npm run add -- teacher --url https://cs.pku.edu.cn/teacher/1.htm --unit pkcs \
  --name "示例教师" --role "教授" --research "机器学习" --check
```

命令行和网页 API 与导入器共享同一套原文解析和领域校验。自动提取是草稿辅助，不能代替对官方原文的确认。

### 批量导入与修订

维护者可以在本地使用 UTF-8 JSON 批量补充或修正数据，无需直接修改自动快照。先查询所属单位标识：

```bash
npm run update -- --units 中山大学
```

将更新内容保存为 `update.json`。下例按 URL 修订一条已收录公告：

```json
{
  "notices": [
    {
      "unit": "sysucs",
      "title": "计算机学院2026年夏令营活动通知",
      "category": "夏令营",
      "published": "2026-06-12",
      "deadline": "2026-06-28",
      "summary": "截止日期适用于线下直博申请。线上宣讲的报名方式请查看原文。",
      "url": "https://cse.sysu.edu.cn/article/3565"
    }
  ]
}
```

```bash
# 只校验，不修改正式数据
npm run update -- update.json --check

# 校验通过后正式写入
npm run update -- update.json
```

正式导入会更新 [manual.json](src/data/manual.json)。未填写的字段组保持原样，建议修改前保留原文件副本。

| 字段组 | 用途与规则 |
| --- | --- |
| `notices` | 公告数组，按 URL 覆盖。必填 `unit`、`title`、`category`、`published`、`url`；可选 `start`、`deadline`、`summary` |
| `teachers` | 教师数组，按 `unit`、`name`、`url` 匹配。填写 `role`、`research`，可填 `department`。不导入邮箱、电话等联系方式 |
| `intros` | 单位标识到简介文本的映射 |
| `sources` | 每项包含 `unit`、`url`，为某单位增加或替换通用招生栏目，下一次同步生效 |
| `withdraw` | 要隐藏的公告原文 URL 数组。多出处公告需逐个撤回；重新导入同一 URL 可恢复 |

- 一般公告使用 `YYYY-MM-DD`，需要精确到分钟时使用北京时间 `YYYY-MM-DDTHH:mm`。
- 公告类别限定为 `夏令营`、`预推免`、`冬令营`、`推免招生`、`科研训练`。
- 公告、教师和栏目地址应使用所属单位官网的规范 HTTPS 地址。程序会检查字段、单位归属、官方域名与日期逻辑，内容真实性由维护者对照原文确认。
- 校级资料使用 `org_pku`、`org_thu` 等标识，具体院系优先使用对应的院系单位标识。
- 自动同步不会覆盖 `manual.json`。删除相应人工修订即可恢复自动数据；来自多个出处的公告需要逐个处理 `withdraw`。
- `sync` 落盘前还会执行 `sanitizeSnapshot`：未知单位、非 HTTPS 地址、无效日期、倒序截止时间、重复键或含联系方式的自动记录会被隔离并打印原因，避免单条脏数据阻断整轮有效更新。

## 项目结构

| 层次 | 关键文件 | 职责 |
| --- | --- | --- |
| 领域模型 | [catalog.ts](src/domain/catalog.ts) | 定义学校、单位、教师、公告、快照及类别等核心模型，教师与公告通过单位关联上级机构 |
| 领域服务 | [platform.ts](src/domain/platform.ts)、[sharing.ts](src/domain/sharing.ts) | `Platform` 合并自动快照、人工核对和人工修订，完成去重、冲突处理、统计与排名；单条资讯分享链接使用纯函数编码与还原 |
| 人工规则 | [manual.ts](src/domain/manual.ts)、[submission.ts](src/domain/submission.ts) | 校验并合并人工更新；生成和解析 GitHub Issue 表单，保护官方域名、日期逻辑与联系方式边界 |
| 地区模型 | [regions.ts](src/domain/regions.ts) | 省级行政区到院校城市的静态映射，为资讯和机构目录提供“先省后市”的弹层筛选 |
| 发现与采集 | [discover.ts](scripts/discover.ts)、[discovery.ts](scripts/discovery.ts) | 官网栏目发现、通用列表解析、研究员目录解析与受控并发 |
| 同步与解析 | [sync.ts](scripts/sync.ts)、[parse.ts](scripts/parse.ts)、[http.ts](scripts/http.ts) | 调度采集任务；`SiteReader` 封装 robots、限速、重试、编码与 PDF；专用解析器提取公告、师资和简介 |
| 人工新增 | [add.ts](scripts/add.ts)、[import-issue.ts](scripts/import-issue.ts)、[validate.ts](scripts/validate.ts)、[api/extract.ts](api/extract.ts) | 原文 URL 草稿提取、Issue 导入、快照落盘前隔离；Vercel 函数为网页提供原文读取 |
| 数据与来源 | [registry.json](src/data/registry.json)、[snapshot.json](src/data/snapshot.json)、[network.json](src/data/network.json) | 机构底册、自动采集快照、官网发现目录及同步状态 |
| 人工资料 | [verified.ts](src/data/verified.ts)、[manual.json](src/data/manual.json) | 经核对的历史资料与可回滚的人工修订 |
| 前端展示 | [main.tsx](src/main.tsx)、[News.tsx](src/News.tsx)、[Directory.tsx](src/Directory.tsx)、[Registry.tsx](src/Registry.tsx)、[Contribute.tsx](src/Contribute.tsx) | 路由、资讯筛选、详情、教师库、对比排名、机构目录、数据共建与本机收藏 |
| 测试 | [tests](tests) | 覆盖解析规则、官方归属、人工更新、日期冲突、并列排名与数据一致性 |

### 技术栈

**前端**：React 19、TypeScript 6、Vite 8、Lucide 图标、原生 CSS  
**采集**：Node.js 24、Cheerio、robots-parser、unpdf、原生 `fetch`  
**测试与交付**：Node.js Test Runner、TypeScript 严格检查、GitHub Actions、Vercel 静态构建与 Node.js Function

## 部署与域名

正式站点 [gradhub.devnest.top](https://gradhub.devnest.top) 使用 Vercel 的 `main` 分支。`page` 仅保留可独立托管的静态副本。

### 静态备用站点（`page` 分支）

- [sync.yml](.github/workflows/sync.yml) 与 [manual-intake.yml](.github/workflows/manual-intake.yml) 在测试、构建及数据提交成功后，会把 `dist/` 发布到 `page` 分支；任务失败时不会覆盖线上页面。
- `page` 分支是构建产物分支，每次发布由工作流整目录替换，请勿在其中直接开发或手工合并。
- Vite 会将 [public/vercel.json](public/vercel.json) 复制到 `dist/` 根目录。发布后，Vercel 会跳过 `page` 分支的自动部署，避免对缺少 `package-lock.json` 的静态产物执行 `npm ci`。
- 本地执行 `npm run build -- --mode static` 即可生成备用版。需要启用时，将 `page` 根目录或本地 `dist/` 作为静态站点目录，无需再次安装依赖或编译。
- 如果需要 GitHub Pages 自动上线，应使用 GitHub Actions 直接部署构建产物。当前工作流使用 `GITHUB_TOKEN` 推送 `page`，[不会触发 Pages 分支构建](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)。
- Vite 以相对路径输出资源（`base: './'`），项目子路径与自定义域名均可正确加载脚本、样式和图标；站点使用哈希路由，无需额外的 404 回退页。
- 自动同步默认关闭时，计划任务不会采集或发布页面；`workflow_dispatch` 手动运行仍会执行并发布。人工资料导入完成后也会更新 `page` 分支，两个工作流共用并发组，发布不会互相覆盖。
- 备用版隐藏「读取原文」，保留手动填写、复制与 Issue 提交。自动提取可使用正式站点或本地命令行。

### Vercel 生产站点（`main` 分支）

- 配置文件：[vercel.json](vercel.json)，已声明 Vite 框架、依赖安装、构建命令与输出目录
- 框架：Vite 前端；`api/extract.ts` 自动成为 Vercel Node.js Function
- Node.js：24.x
- 构建命令：`npm run build`
- 输出目录：`dist`
- 路由：页面使用哈希路由；仅“读取原文”调用同源 `/api/extract`，不需要数据库或浏览器端密钥

在 Vercel 项目的 Production 环境中将跟踪分支设为 `main`。部署后访问 `GET /api/extract` 应返回 405，发送空 JSON 对象 `POST /api/extract` 应返回 422。函数编译依赖 [tsconfig.json](tsconfig.json) 中的 `rewriteRelativeImportExtensions`，它将源代码中的相对 `.ts` 导入改写为部署产物中的 `.js` 路径。

Fork 后若仓库不再是 `Hsuant/GradHub`，在 Vercel 设置环境变量 `VITE_GITHUB_REPO=<owner>/<repo>`，或在本地 `.env` 中覆盖。GitHub Issue 导入依赖仓库自带的 Actions，不依赖 Vercel。

若启用 Git 自动构建，需要确认数据机器人提交能够触发新部署。源码仓库使用 [CC BY-NC 4.0](LICENSE) 许可，转载请注明出处并遵循非商业使用条款。

## 使用边界与说明

> [!IMPORTANT]
> GradHub 帮助你更快发现和整理公开信息，最终报名条件、时间节点、材料要求与录取政策请以招生单位最新官方原文为准。

- 当前底册覆盖全国双一流高校、原 985 与 211 高校及中科院主要研究单位，具体院系、导师与公告的接入深度不同。
- 自动发现限定在登记机构及其官网域名范围内，并非对全网的开放式搜索。新增机构可在底册与人工规则中维护。
- 登录页面、验证码、扫描件 OCR 以及必须执行浏览器脚本才能出现的内容没有通用解析保证，可通过人工补录接入。
- 师资名录只表示官网公开列出的研究人员，不证明其当年一定招收推免生。
- 排名仅反映本站收录量。覆盖范围不同会直接影响名次，不能用它评价学校实力或录取难度。

## 写在最后

<p align="center"><i>写给正在走向下一站的你</i></p>

> 作者也走过保研这条路，深知在众多官网之间反复查找、核对截止日期的艰辛。愿这份整理能替你省下一些时间与焦虑，让最后这几步走得更清楚、更从容。若它能为你带来一点帮助，便是这个项目最大的意义。

<p align="center">
  愿你认真准备，也从容抵达。<br/>
  <sub>GradHub · 让每一份努力，都有清晰的方向</sub>
</p>
