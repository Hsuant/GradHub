import { categories, schools, units, type Notice, type Teacher, type Unit } from './catalog.ts'

export interface Manual {
  notices: Notice[]
  teachers: Teacher[]
  intros: Partial<Record<Unit, string>>
  sources: { unit: Unit; url: string }[]
  withdraw: string[]
}

export function validDate(value: string, clock = false) {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\d(T([01]\d|2[0-3]):[0-5]\d)?$/.test(value)) return false
  const day = value.slice(0, 10)
  return (clock || value === day) && Number.isFinite(Date.parse(day)) && new Date(day).toISOString().startsWith(day)
}

export function mergeManual(previous: Manual, change: Partial<Manual>) {
  if (!change || Array.isArray(change) || typeof change !== 'object' || !Object.keys(change).length ||
      Object.entries(change).some(([key, value]) => !Object.hasOwn(previous, key) ||
        (key === 'intros' ? !value || typeof value !== 'object' || Array.isArray(value) : !Array.isArray(value)))) throw Error('无效的导入字段')
  const next = structuredClone(previous)
  function text(value: string) {
    if (typeof value !== 'string' || !value.trim()) throw Error('缺少必填文本')
  }
  function unit(id: string) {
    if (typeof id !== 'string' || !Object.hasOwn(units, id)) throw Error('未知单位 ' + id)
  }
  function url(value: string, id?: Unit) {
    text(value)
    const u = new URL(value)
    if (u.href !== value || u.protocol !== 'https:' || u.username || u.password || u.port || u.hash ||
        !/\.(edu|ac|cas)\.cn$/.test(u.hostname)) throw Error('请使用官方 HTTPS 原文地址 ' + value)
    if (id) {
      const org = units[id]
      const allowed = [org.url, schools[org.school].url].some(entry => {
        const root = new URL(entry).hostname.replace(/^www\./, '')
        return u.hostname === root || u.hostname.endsWith('.' + root)
      })
      if (!allowed) throw Error('原文与所属单位域名不一致')
    }
  }
  const removed = new Set(next.withdraw)
  for (const link of change.withdraw ?? []) {
    url(link)
    removed.add(link)
  }
  for (const n of change.notices ?? []) {
    unit(n.unit)
    text(n.title)
    url(n.url, n.unit)
    if (n.summary !== undefined) text(n.summary)
    if (!categories.includes(n.category) || !validDate(n.published) ||
        (n.start !== undefined && !validDate(n.start, true)) ||
        (n.deadline !== undefined && (!validDate(n.deadline, true) || n.deadline < n.published ||
          (n.start && n.start > (n.deadline.length === 10 ? n.deadline + 'T23:59' : n.deadline))))) throw Error('公告类型或日期有误 ' + n.title)
    const { unit: id, title, published, start, deadline, summary, category, url: link } = n
    next.notices = next.notices.filter(row => row.url !== link)
    next.notices.push({ unit: id, title, published, start, deadline, summary, category, url: link, manual: true })
    removed.delete(link)
  }
  next.withdraw = [...removed]
  for (const t of change.teachers ?? []) {
    unit(t.unit)
    url(t.url, t.unit)
    for (const field of [t.name, t.role, t.research]) text(field)
    if (t.department !== undefined) text(t.department)
    if (/@|\d{8}|邮箱|电话/.test(t.name + t.role + t.research + (t.department || ''))) throw Error('请移除联系方式')
    next.teachers = next.teachers.filter(row => row.unit !== t.unit || row.name !== t.name || row.url !== t.url)
    const { name, role, research, department, unit: id, url: link } = t
    next.teachers.push({ name, role, research, department, unit: id, url: link })
  }
  for (const [id, intro] of Object.entries(change.intros || {})) {
    unit(id)
    text(intro)
    next.intros[id as Unit] = intro
  }
  for (const feed of change.sources ?? []) {
    unit(feed.unit)
    url(feed.url, feed.unit)
    next.sources = next.sources.filter(source => source.url !== feed.url)
    next.sources.push({ unit: feed.unit, url: feed.url })
  }
  return next
}
