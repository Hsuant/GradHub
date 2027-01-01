import { schools, schoolIds, units, unitIds, type Notice, type Snapshot, type School, type Teacher, type Unit } from './catalog.ts'
import manualData from '../data/manual.json' with { type: 'json' }
import type { Manual } from './manual.ts'
import { details, notices, teachers } from '../data/verified.ts'

export function beijingTime(date = new Date()) {
  return new Date(date.getTime() + 8 * 3600000).toISOString().slice(0, 16)
}

export function status(n: Notice, now: string) {
  if (n.detailPending) return '查看原文'
  if (n.checked && n.deadline && n.deadline >= now.slice(0, 10) && daysLeft(now, n.checked) > 2) return '查看原文'
  if (n.start && now < n.start) return '未开始'
  if (!n.deadline) return '查看原文'
  if (n.deadline.length === 10) return now.slice(0, 10) > n.deadline ? '已截止' : '报名中'
  return now >= n.deadline ? '已截止' : '报名中'
}

export function daysLeft(date: string, now: string) {
  return (Date.parse(date.slice(0, 10)) - Date.parse(now.slice(0, 10))) / 86400000
}

export function matches(unit: Unit, query: string, ...fields: string[]) {
  const { school, name } = units[unit]
  const org = schools[school]
  const text = [org.name, org.alias, org.short, org.city, school, name, ...org.tags, ...fields].join(' ').toLowerCase()
  return query.toLowerCase().trim().split(/\s+/).every(term => text.includes(term))
}

export class Platform {
  notices: Notice[]
  teachers: Teacher[]
  intros: Snapshot['intros']
  sources: Snapshot['sources']

  constructor(data: Snapshot, manual: Manual = manualData as Manual) {
    this.intros = {
      bao: '下设光学天文、射电天文、星系宇宙学、太阳物理、空间科学、月球与深空探测等研究部门。',
      ...data.intros, ...manual.intros,
    }
    this.sources = data.sources
    const byUrl = new Map<string, Notice>()
    for (const n of [...data.notices, ...notices]) {
      const checked = details[n.url]
      const item = { ...n, ...checked }
      if (n.source && data.sources[n.source]?.failed) item.detailPending = true
      if (item.detailPending) delete item.deadline
      if (n.reviewDate && !checked?.deadline) {
        delete item.deadline
        item.summary = '原文的报名截止时间距发布超过 180 天，请向招生单位核实年份。'
      }
      if (n.deadline && checked?.deadline && n.deadline !== checked.deadline) {
        item.reviewDate = true
        delete item.deadline
        item.summary = '官网时间与已核对资料存在差异，请查看最新原文。'
      }
      byUrl.set(n.url, item)
    }
    for (const n of manual.notices) byUrl.set(n.url, n)
    for (const url of manual.withdraw) byUrl.delete(url)
    const merged = new Map<string, Notice>()
    for (const item of byUrl.values()) {
      const title = item.title.normalize('NFKC').replace(/\s/g, '')
      let key = [units[item.unit].school, item.published, title].join('|')
      const first = merged.get(key)
      if (first && !item.unit.startsWith('org_') && !first.unit.startsWith('org_') && first.unit !== item.unit) key += '|' + item.unit
      const other = merged.get(key)
      if (!other) {
        merged.set(key, item)
        continue
      }
      const preferred = item.manual || (!item.unit.startsWith('org_') && !other.manual) ? item : other
      const combined = { ...preferred, relatedUrls: [...(other.relatedUrls || []), other.url, item.url].filter(url => url !== preferred.url) }
      if (!preferred.manual && (other.reviewDate || item.reviewDate ||
          (item.deadline && other.deadline && item.deadline !== other.deadline))) {
        combined.reviewDate = true
        delete combined.deadline
        combined.summary = '不同来源的截止时间不一致，请核对官方原文。'
      }
      merged.set(key, combined)
    }
    this.notices = [...merged.values()].sort((a, b) => b.published.localeCompare(a.published) ||
      (b.deadline ?? '').localeCompare(a.deadline ?? ''))
    const people = new Map<string, Teacher>()
    for (const t of [...teachers, ...data.teachers, ...manual.teachers]) {
      people.set([t.unit, t.name, t.url].join('|'), t)
    }
    this.teachers = [...people.values()]
  }

  stats(id: School) {
    const faculties = unitIds.filter(unit => units[unit].school === id)
    const related = this.notices.filter(n => faculties.includes(n.unit))
    const staff = this.teachers.filter(t => faculties.includes(t.unit))
    return { id, faculties, related, staff, notices: related.length, teachers: staff.length }
  }

  rank(metric: 'notices' | 'teachers') {
    const rows = schoolIds.map(id => this.stats(id)).filter(r => r[metric] > 0).sort((a, b) => b[metric] - a[metric])
    return rows.map(row => ({ ...row, rank: rows.findIndex(r => r[metric] === row[metric]) + 1 }))
  }
}
