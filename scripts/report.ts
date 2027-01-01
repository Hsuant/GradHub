import { appendFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { beijingTime, Platform, status } from '../src/domain/platform.ts'
import type { Manual } from '../src/domain/manual.ts'
import { units, type Snapshot } from '../src/domain/catalog.ts'
import type { Discovery } from './discovery.ts'
import { directories, feeds, introductions } from './sources.ts'

interface RegistryFile {
  orgs: Record<string, { name: string; url: string }>
}
interface SourceStatus {
  url: string; unit: string; kind: string; lastSuccess: string; count: number; failed: boolean; profiles: string
}

const readJson = async <T>(file: string): Promise<T> => JSON.parse(await readFile(file, 'utf8')) as T
const snapshot = await readJson<Snapshot>('src/data/snapshot.json')
const network = await readJson<Record<string, Discovery>>('src/data/network.json')
const registry = await readJson<RegistryFile>('src/data/registry.json')
const manual = await readJson<Manual>('src/data/manual.json')
const platform = new Platform(snapshot, manual)
const generatedAt = beijingTime()
const stages = {
  discovery: process.env.DISCOVERY_OUTCOME ?? '',
  crawl: process.env.CRAWL_OUTCOME ?? '',
  test: process.env.TEST_OUTCOME ?? '',
  build: process.env.BUILD_OUTCOME ?? '',
  commit: process.env.COMMIT_OUTCOME ?? '',
  publish: process.env.PUBLISH_OUTCOME ?? '',
}
const failedStages = Object.entries(stages).filter(([, value]) => value === 'failure').map(([key]) => key)
const unresolved = Object.entries(registry.orgs).filter(([id]) => !network[id]?.home)
  .map(([id, org]) => ({ id, name: org.name, url: org.url, activeFeeds: network[id]?.links.filter(link => link.active).length ?? 0 }))
const automaticLinks = [...new Map(Object.entries(network).flatMap(([id, info]) => info.links
  .filter(link => link.active).map(link => [link.url, { ...link, unit: 'org_' + id }] as const))).values()]
const failedSources = Object.entries(snapshot.sources).filter(([, value]) => value.failed)
const declared = new Map<string, { unit: string; kind: string }>()
for (const link of automaticLinks) declared.set(link.url, { unit: link.unit, kind: link.kind === '招生' ? '公告' : link.kind === '师资' ? '教师' : link.kind })
for (const feed of feeds) declared.set(feed.url, { unit: feed.unit, kind: '公告' })
for (const feed of directories) declared.set(feed.url, { unit: feed.unit, kind: '教师' })
for (const unit of introductions) declared.set(units[unit].url, { unit, kind: '简介' })
for (const source of manual.sources) declared.set(source.url, { unit: source.unit, kind: '手动栏目' })
const sourceRows: SourceStatus[] = Object.entries(snapshot.sources).map(([url, value]) => {
  const link = declared.get(url)
  return { url, unit: link?.unit ?? '未知', kind: link?.kind ?? '历史来源', lastSuccess: value.date || '尚未成功', count: value.count, failed: !!value.failed, profiles: value.profiles ?? '' }
}).sort((left, right) => Number(right.failed) - Number(left.failed) || right.count - left.count || left.url.localeCompare(right.url))
const categories = [...new Set(platform.notices.map(notice => notice.category))]
  .map(category => ({ category, count: platform.notices.filter(notice => notice.category === category).length }))
  .sort((left, right) => right.count - left.count)
const actionable = platform.notices.filter(notice => ['报名中', '未开始'].includes(status(notice, generatedAt)))
  .sort((left, right) => (left.deadline ?? '9999').localeCompare(right.deadline ?? '9999'))
const runUrl = process.env.GITHUB_REPOSITORY && process.env.GITHUB_RUN_ID
  ? (process.env.GITHUB_SERVER_URL ?? 'https://github.com') + '/' + process.env.GITHUB_REPOSITORY + '/actions/runs/' + process.env.GITHUB_RUN_ID
  : ''
const report = {
  generatedAt,
  run: {
    url: runUrl,
    repository: process.env.GITHUB_REPOSITORY ?? '',
    branch: process.env.GITHUB_REF_NAME ?? '',
    commit: process.env.GITHUB_SHA ?? '',
    event: process.env.GITHUB_EVENT_NAME ?? 'local',
  },
  stages,
  status: failedStages.length || failedSources.length ? 'attention' : Object.values(stages).some(Boolean) ? 'passed' : 'local',
  summary: {
    organizations: Object.keys(registry.orgs).length,
    parsedHomepages: Object.keys(registry.orgs).length - unresolved.length,
    unresolvedHomepages: unresolved.length,
    activeFeeds: automaticLinks.length,
    automaticNotices: snapshot.notices.length,
    notices: platform.notices.length,
    teachers: platform.teachers.length,
    actionableNotices: actionable.length,
    failedSources: failedSources.length,
    manualNotices: manual.notices.length,
    manualTeachers: manual.teachers.length,
    manualSources: manual.sources.length,
  },
  categories,
  upcoming: actionable.slice(0, 10).map(notice => ({
    title: notice.title, published: notice.published, deadline: notice.deadline ?? '', status: status(notice, generatedAt),
    unit: notice.unit, url: notice.url,
  })),
  unresolved,
  failedSources: failedSources.map(([url, value]) => ({ url, lastSuccess: value.date || '', count: value.count })),
  sources: sourceRows,
}

function csvCell(value: string | number | boolean) {
  const text = String(value)
  return /[",\r\n]/.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text
}
function csv(rows: Array<Array<string | number | boolean>>) {
  return rows.map(row => row.map(csvCell).join(',')).join('\r\n') + '\r\n'
}
const outcomeText: Record<string, string> = { success: '成功', failure: '失败', skipped: '跳过', cancelled: '已取消', '': '未执行' }
const stageNames: Array<[keyof typeof stages, string]> = [['discovery', '发现官网栏目'], ['crawl', '采集与同步'], ['test', '离线测试'], ['build', '生产构建'], ['commit', '提交数据快照'], ['publish', '发布页面到 page 分支']]
const markdown = [
  '# GradHub 数据采集报表',
  '',
  '> 生成时间（北京时间）：' + generatedAt + (runUrl ? '  ' : ''),
  ...(runUrl ? ['> 工作流运行：[#' + process.env.GITHUB_RUN_ID + '](' + runUrl + ')'] : []),
  '',
  '## 运行结论',
  '',
  failedStages.length ? '**需关注：部分阶段未成功，请查看阶段结果和失败来源。**' : failedSources.length ? '**需关注：存在同步失败的来源，请查看下方明细。**' : Object.values(stages).some(Boolean) ? '**运行正常：未发现失败的采集任务或来源。**' : '**本地生成：未提供工作流阶段结果，以下为当前快照状态。**',
  '',
  '| 阶段 | 结果 |',
  '| --- | --- |',
  ...stageNames.map(([key, name]) => '| ' + name + ' | ' + (outcomeText[stages[key]] ?? stages[key]) + ' |'),
  '',
  '## 数据概况',
  '',
  '| 指标 | 数值 |',
  '| --- | ---: |',
  '| 底册机构 | ' + report.summary.organizations + ' |',
  '| 首页解析成功 | ' + report.summary.parsedHomepages + ' |',
  '| 首页未解析 | ' + report.summary.unresolvedHomepages + ' |',
  '| 自动接入入口 | ' + report.summary.activeFeeds + ' |',
  '| 自动快照公告 | ' + report.summary.automaticNotices + ' |',
  '| 整合后展示公告 | ' + report.summary.notices + ' |',
  '| 可报名或即将开始公告 | ' + report.summary.actionableNotices + ' |',
  '| 整合后师资记录 | ' + report.summary.teachers + ' |',
  '| 同步失败来源 | ' + report.summary.failedSources + ' |',
  '| 人工公告 / 教师 / 指定栏目 | ' + [report.summary.manualNotices, report.summary.manualTeachers, report.summary.manualSources].join(' / ') + ' |',
  '',
  '### 公告类型分布',
  '',
  '| 类型 | 数量 |',
  '| --- | ---: |',
  ...categories.map(item => '| ' + item.category + ' | ' + item.count + ' |'),
  '',
  '### 近期可行动公告',
  '',
  ...(actionable.length ? ['| 截止或开始时间 | 状态 | 单位标识 | 公告 |', '| --- | --- | --- | --- |', ...actionable.slice(0, 10).map(notice => '| ' + (notice.deadline ?? notice.start ?? '待核实') + ' | ' + status(notice, generatedAt) + ' | ' + notice.unit + ' | ' + notice.title.replaceAll('|', '\\\\|') + ' |')] : ['暂无报名中或即将开始的公告。']),
  '',
  '## 待处理来源',
  '',
  '### 同步失败的来源',
  '',
  ...(failedSources.length ? ['| 来源 | 上次成功 | 快照条目 |', '| --- | --- | ---: |', ...failedSources.map(([url, value]) => '| ' + url + ' | ' + (value.date || '暂无') + ' | ' + value.count + ' |')] : ['本次快照中没有标记为失败的同步来源。']),
  '',
  '### 首页未解析机构',
  '',
  '| 标识 | 机构 | 已有接入栏目 |',
  '| --- | --- | ---: |',
  ...unresolved.map(org => '| ' + org.id + ' | ' + org.name + ' | ' + org.activeFeeds + ' |'),
  '',
  '处理方式见仓库 README 的「人工维护与纠错」。完整来源明细、待处理清单与本报表一并保存在运行产物中。',
  '',
].join('\n')

await mkdir('reports', { recursive: true })
await writeFile('reports/sync-report.md', markdown, 'utf8')
await writeFile('reports/sync-report.json', JSON.stringify(report, null, 2) + '\n', 'utf8')
await writeFile('reports/source-status.csv', csv([
  ['url', 'unit', 'kind', 'last_success', 'count', 'failed', 'profiles_checked'],
  ...sourceRows.map(row => [row.url, row.unit, row.kind, row.lastSuccess, row.count, row.failed, row.profiles]),
]), 'utf8')
await writeFile('reports/unresolved-institutions.csv', csv([
  ['id', 'name', 'official_url', 'active_feeds'],
  ...unresolved.map(org => [org.id, org.name, org.url, org.activeFeeds]),
]), 'utf8')
if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, markdown + '\n', 'utf8')
console.log('报表已生成：reports/sync-report.md')
console.log('机构', report.summary.organizations, '公告', report.summary.notices, '教师', report.summary.teachers, '未解析', report.summary.unresolvedHomepages, '失败来源', report.summary.failedSources)
