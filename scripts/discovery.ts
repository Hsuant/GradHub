import type { CheerioAPI } from 'cheerio'
import { classify, nextPage, sameSite } from './parse.ts'
import type { Notice, Teacher, Unit } from '../src/domain/catalog.ts'

export type Kind = '招生' | '师资' | '科研平台' | '实验室' | '院系'
export interface Source {
  url: string
  label: string
  kind: Kind
  parent: string
  active?: boolean
  checked?: string
  failed?: boolean
}
export interface Discovery {
  checked: string
  home: boolean
  links: Source[]
}

export function withinOrg(href: string, parent: string, root: string) {
  if (!href || !URL.canParse(href, parent)) return
  const u = new URL(href, parent)
  if (u.protocol === 'http:') u.protocol = 'https:'
  const domain = new URL(root).hostname.replace(/^www\./, '')
  if (u.protocol !== 'https:' || u.port || u.username || u.password ||
      !(u.hostname === domain || u.hostname.endsWith('.' + domain))) return
  const scope = new URL(root).pathname
  if (scope !== '/' && !u.pathname.startsWith(scope)) return
  if (/login|logout|sso\.|vpn\.|authserver|\/download|\/system\/|\.pdf$|\.docx?$/i.test(u.href)) return
  u.hash = ''
  return u.href
}

export function labName(label: string) {
  return /重点实验室$/.test(label) && label.length >= 9 &&
    !/管理|建设|申报|新增|获批|我校|^省、部级|^农业农村部重点实验室|^>|^\d+/.test(label)
}

function kindOf(label: string): Kind | undefined {
  if (/^(?:预推免|硕士|博士|研究生|硕博|招生|招生就业|教育培养|人才培养|推免|夏令营|冬令营|推荐免试|保研|研究生院|招收推免|研究生教育|研招|教育与培训|招生与培养|招生及培养|招生与就业)/.test(label)
    && !/党支部|公示|结果|公众号|工作部|联系方式|毕业|博士后|研究生证|离校|退学|助学|报销|招生公示|招生计划|学位|管理|奖学金|活动|本科|就业信息|毕业|系统|登录|简章下载|博士后|国际学生|留学|考试成绩|博士生导师|硕士生导师/.test(label)) return '招生'
  if (/^(?:师资|教师名录|专任教师|研究队伍|人才队伍|导师介绍|导师信息|导师队伍|研究生导师|研究员|科研队伍|教授名录)/.test(label)) return '师资'
  if (labName(label)) return '实验室'
  if (/^(?:科学研究|科研平台|科研机构|研究机构|科技平台|科研基地|重点实验室|国家级平台|科研单元|国家级科研|全国重点实验室|国家重点实验室|创新平台|科研布局)$/.test(label)) return '科研平台'
  if (/^(?:院系设置|院系导航|学院设置|学院与学部|学部院系|院系一览|院系机构|学院导航|院系总览)$/.test(label)) return '院系'
}

export function findLinks($: CheerioAPI, parent: string, root: string) {
  const result: Source[] = []
  $('a[href]').each((_, el) => {
    const a = $(el)
    const label = (a.attr('title') || a.text().trim() || a.find('img').attr('alt') || '').replace(/\s+/g, '').replace(/^[■•]+/, '')
    if (label.length > 45 || /\d{4}|通知如下|名单|学术报告/.test(label)) return
    const kind = kindOf(label) ?? (/^(通知公告|招生动态|招生工作|通知通告|招考信息)$/.test(label) && /(?:yz|grad|gs|yjs|pgs|zs)/.test(parent) ? '招生' : undefined)
    const url = withinOrg(a.attr('href')!, parent, root)
    if (kind && url && url !== parent) result.push({ label, kind, url, parent })
  })
  return result
}

export function extractFeed($: CheerioAPI, page: string, unit: string, today: string) {
  const result = new Map<string, Notice>()
  const dated = new Set<string>()
  $('a[href]').each((_, el) => {
    const a = $(el)
    const url = sameSite(a.attr('href'), page)
    if (!url || url === page || /\.(?:docx?|xlsx?|zip)(\?|$)/i.test(url)) return
    const row = a.closest('li,tr,article,dd').first()
    const container = row.length ? row : a.parent()
    const stamp = container.find('.time,.date,.news-time,.news_date').first().text().replace(/\s+/g, '')
    const split = stamp.match(/^(\d{1,2})(20\d{2})[.-](\d{1,2})$/)
    const raw = split ? [split[2], split[3], split[1]].join('-') : container.text().replace(/\s+/g, '')
    if (raw.length > 420) return
    const dates = [...raw.matchAll(/(20\d{2})[-./年](\d{1,2})[-./月](\d{1,2})/g)]
    if (dates.length !== 1) return
    const [, year, month, day] = dates[0]
    const published = [year, month.padStart(2, '0'), day.padStart(2, '0')].join('-')
    if (published > today || !Number.isFinite(Date.parse(published)) ||
        new Date(published).toISOString().slice(0, 10) !== published) return
    const title = (a.attr('title') || a.find('h3,h4,.title,.name,.zsxxCont_list_txt').first().text() || a.text())
      .replace(/\s+/g, ' ').trim().replace(/^20\d\d[-./]\d\d[-./]\d\d\s*|\s*20\d\d[-./]\d\d[-./]\d\d$/g, '')
    if (title.length < 7 || title.length > 145 || /…|\.\.\.|<|>|@/.test(title)) return
    dated.add(url)
    const category = classify(title)
    if (!category || published < '2026-01-01' || /中学|高中|外派|选拔推荐|顺利|举办了|纪实|开幕|闭幕|回顾|录取|拟接收名单|喜报|新闻|考生编号|暑期实践/.test(title)) return
    if (!/报名|招募|接收|招收|招生|申请|举办|选拔|预推免|推免生|考核|夏令营.*通知|冬令营.*通知/.test(title)) return
    result.set(url, { unit: unit as Notice['unit'], title, category, published, url, source: page })
  })
  return { entries: [...result.values()], dated: dated.size, next: nextPage($, page) }
}

// 研究员目录中只接纳带独立档案链接的姓名，避免把导航、新闻或通讯录识别为师资。
export function researchers($: CheerioAPI, page: string, unit: Unit) {
  const entries = new Map<string, Teacher>()
  $('a[href]').each((_, a) => {
    const name = $(a).text().replace(/\s+/g, '').replace(/院士$/, '')
    const url = withinOrg($(a).attr('href')!, page, new URL(page).origin)
    if (!url || new URL(url).origin !== new URL(page).origin ||
        !/^[\u4e00-\u9fa5]{2,4}$/.test(name) || !/\/t\d{8}_\d+\.html?$/.test(url) ||
        !(url.includes('/sourcedb/') || url.startsWith(page))) return
    if (entries.has(url) || /海洋学|办公室|中心|简介|团队|方向|招生/.test(name)) return
    entries.set(url, { unit, name, url, role: '研究员名录', research: '' })
  })
  return [...entries.values()]
}

export async function pooled<T>(jobs: T[], task: (job: T) => Promise<void>) {
  let cursor = 0
  await Promise.all(Array.from({ length: Math.min(10, jobs.length) }, async () => {
    while (cursor < jobs.length) await task(jobs[cursor++])
  }))
}
