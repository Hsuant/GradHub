import { readFile, rename, writeFile } from 'node:fs/promises'
import { schools, units, type School, type Unit, type Snapshot, type Teacher } from '../src/domain/catalog.ts'
import { details } from '../src/data/verified.ts'
import { directories, feeds, introductions, type Feed } from './sources.ts'
import { classify, labProfile, listNotices, listTeachers, profileResearch, readDeadline, readIntro, sameSite, verifiedTitle } from './parse.ts'
import { SiteReader } from './http.ts'
import { extractFeed, pooled, researchers, withinOrg, type Discovery } from './discovery.ts'
import { mergeManual, validDate, type Manual } from '../src/domain/manual.ts'
import { sanitizeSnapshot } from './validate.ts'

const file = 'src/data/snapshot.json'
const snapshot: Snapshot = JSON.parse(await readFile(file, 'utf8'))
const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' })
const notices = new Map(snapshot.notices.map(n => [n.url, n]))
const existing = new Set(notices.keys())
const full = process.argv.includes('--full')
const selected = process.argv.slice(2).filter(arg => arg !== '--full')
if (selected.some(id => !Object.hasOwn(schools, id))) throw Error('未知院校标识')
const target = (unit: Unit) => !selected.length || selected.includes(units[unit].school)
let failures = 0

function report(url: string, error: unknown) {
  failures++
  console.error(url, error instanceof Error ? error.message : error)
}

async function announcements(reader: SiteReader, feed: Feed) {
  const visited = new Set<string>()
  let page: string | undefined = feed.url
  while (page && !visited.has(page) && visited.size < 3) {
    visited.add(page)
    const $ = await reader.page(page)
    const automatic = feed.rows === ''
    const list: ReturnType<typeof listNotices> & { dated?: number } = automatic ? extractFeed($, page, feed.unit, today) : listNotices($, { ...feed, url: page })
    if ('dated' in list && !list.dated) {
      if (visited.size === 1) throw Error('栏目页面缺少可校验日期')
      break
    }
    for (const entry of list.entries) {
      if (!validDate(entry.published) || entry.published > today) continue
      const old = notices.get(entry.url)
      if (automatic && old && old.source !== feed.url) continue
      const notice = { ...old, ...entry, source: feed.url }
      const age = Date.parse(today) - Date.parse(entry.published)
      if (!old || old.title !== entry.title || old.published !== entry.published || age <= 45 * 86400000 || (old.deadline || '') >= today || old.detailPending || full) {
        try {
          const content = await reader.article(entry.url)
          if (automatic && !verifiedTitle(entry.title, content)) {
            if (old) old.detailPending = true
            continue
          }
          notice.deadline = readDeadline(content, entry.published)
          const checked = details[entry.url]?.deadline
          if (checked && notice.deadline && checked !== notice.deadline) report(entry.url, '截止时间与人工核对值不一致')
          notice.checked = today
          delete notice.detailPending
        } catch (error) {
          report(entry.url, error)
          if (automatic && !old) continue
          notice.detailPending = true
        }
      }
      notices.set(entry.url, notice)
    }
    if (!full && list.entries.length && list.entries.every(n => existing.has(n.url))) break
    page = list.next
  }
  return [...notices.values()].filter(n => n.source === feed.url).length
}

async function faculty(reader: SiteReader, feed: Feed) {
  if (!feed.rows) {
    const teachers = researchers(await reader.page(feed.url), feed.url, feed.unit)
    if (teachers.length < 5) throw Error('研究员档案不足 5 条')
    return { teachers, profiles: undefined }
  }
  const found = new Map<string, Teacher>()
  let page: string | undefined = feed.url
  for (let i = 1; page && i <= 12; i++) {
    const $ = await reader.page(page)
    for (const t of listTeachers($, { ...feed, url: page })) found.set(t.url + '|' + t.name, t)
    if (feed.unit !== 'sioc' && feed.unit !== 'pke') break
    const next = $('a[href]').filter((_, a) =>
      $(a).text().trim() === String(i + 1) || (feed.unit === 'sioc' && $(a).attr('href') === 'index_' + i + '.html')
    ).first().attr('href')
    page = sameSite(next, page)
  }

  const last = snapshot.sources[feed.url]?.profiles
  const refresh = full || !last || Date.parse(today) - Date.parse(last) >= 7 * 86400000
  const cached = new Map(snapshot.teachers.filter(t => t.unit === feed.unit).map(t => [t.url + '|' + t.name, t]))
  for (const [key, teacher] of found) {
    if (teacher.research || teacher.url === feed.url || !sameSite(teacher.url, feed.url)) continue
    const old = cached.get(key)
    if (old && !refresh) {
      teacher.research = old.research
      if (teacher.unit === 'sklp') teacher.role = old.role
      continue
    }
    try {
      const profile = await reader.page(teacher.url)
      if (teacher.unit === 'sklp') Object.assign(teacher, labProfile(profile))
      else teacher.research = profileResearch(profile)
    } catch (error) {
      report(teacher.url, error)
      if (old) Object.assign(teacher, old)
    }
  }
  return { teachers: [...found.values()], profiles: refresh ? today : last }
}

const network: Record<string, Discovery> = JSON.parse(await readFile('src/data/network.json', 'utf8'))
const manual: Manual = JSON.parse(await readFile('src/data/manual.json', 'utf8'))
const manualSources = mergeManual({ sources: [], teachers: [], notices: [], intros: {}, withdraw: [] }, manual).sources
const automatic = new Map<string, Feed>()
const staff = [...directories]
for (const [id, info] of Object.entries(network)) {
  const unit: Unit = `org_${id as School}`
  if (!Object.hasOwn(units, unit)) continue
  for (const link of info.links) {
    if (!link.active || withinOrg(link.url, units[unit].url, units[unit].url) !== link.url) continue
    const feed = { unit, url: link.url, rows: '' }
    if (link.kind === '师资') staff.push(feed)
    if (link.kind === '招生') automatic.set(link.url, feed)
  }
}
for (const source of manualSources) automatic.set(source.url, { ...source, rows: '' })
for (const feed of feeds) automatic.delete(feed.url)

type Job = Feed & { kind: '公告' | '教师' | '简介' }
const jobs: Job[] = [
  ...[...feeds, ...automatic.values()].map(f => ({ ...f, kind: '公告' as const })),
  ...staff.map(f => ({ ...f, kind: '教师' as const })),
  ...introductions.map(unit => ({ unit, url: units[unit].url, rows: '', kind: '简介' as const })),
]
const hosts = Map.groupBy(jobs.filter(job => target(job.unit)), job => new URL(job.url).origin)
const records = new Map<string, Teacher[]>()
const before = { ...snapshot.sources }

// 同一域名串行，失败时仅保留该来源的上次结果。
await pooled([...hosts], async ([origin, group]) => {
  const reader = new SiteReader(origin)
  for (const job of group) {
    const { unit, url, kind } = job
    const previous = snapshot.sources[url]
    const daily = kind === '教师' ? group.filter(j => j.kind === kind && j.unit === unit) : [job]
    if (!selected.length && kind !== '公告' && !full && daily.every(d => {
      const last = before[d.url]
      return last?.date === today && !last.failed
    })) continue
    try {
      let count = 1
      let profiles: string | undefined
      if (kind === '公告') count = await announcements(reader, job)
      if (kind === '简介') snapshot.intros[unit] = readIntro(await reader.page(url))
      if (kind === '教师') {
        const data = await faculty(reader, job)
        const { teachers } = data
        profiles = data.profiles
        if (previous && teachers.length < previous.count * 0.7) throw Error('教师数量下降超过 30%，保留原记录')
        records.set(url, teachers)
        count = teachers.length
      }
      snapshot.sources[url] = { date: today, count, profiles }
      console.log(kind, unit, count)
    } catch (error) {
      report(url, error)
      snapshot.sources[url] = { ...(previous ?? { date: '', count: 0 }), failed: true }
    }
  }
})

for (const unit of new Set(staff.map(d => d.unit))) {
  const group = staff.filter(d => d.unit === unit)
  if (group.every(d => records.has(d.url))) {
    snapshot.teachers = snapshot.teachers.filter(t => t.unit !== unit).concat(group.flatMap(d => records.get(d.url)!))
  }
}
snapshot.teachers.sort((a, b) => (a.unit + a.name).localeCompare(b.unit + b.name, 'zh-CN'))
// 只清理自动发现的非招生材料，历史有效公告不因栏目翻页移除。
snapshot.notices = [...notices.values()].filter(n => !n.unit.startsWith('org_') || classify(n.title)).sort((a, b) => b.published.localeCompare(a.published) || a.url.localeCompare(b.url))
for (const n of snapshot.notices) {
  if (n.deadline && Date.parse(n.deadline.slice(0, 10)) - Date.parse(n.published) > 180 * 86400000) n.reviewDate = true
  else delete n.reviewDate
}
for (const [url, state] of Object.entries(snapshot.sources)) {
  if (automatic.has(url)) state.count = snapshot.notices.filter(n => n.source === url).length
}
snapshot.sources = Object.fromEntries(Object.entries(snapshot.sources).sort())
snapshot.intros = Object.fromEntries(Object.entries(snapshot.intros).sort())
const checked = sanitizeSnapshot(snapshot)
snapshot.notices = checked.notices
snapshot.teachers = checked.teachers
for (const item of checked.rejected) console.warn('已隔离无效记录', item)
await writeFile(file + '.tmp', JSON.stringify(snapshot, null, 2) + '\n')
await rename(file + '.tmp', file)
console.log('公告', snapshot.notices.length, '教师', snapshot.teachers.length, '错误', failures)
if (failures) {
  if (process.env.GRADHUB_ALLOW_PARTIAL_SYNC === 'true') {
    console.log(`::warning::本轮记录 ${failures} 条采集失败，已保留上次可信数据；详情见采集报表。`)
  } else {
    process.exitCode = 1
  }
}
