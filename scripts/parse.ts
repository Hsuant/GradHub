import { load, type CheerioAPI } from 'cheerio'
import type { Category, Notice, Teacher } from '../src/domain/catalog.ts'
import type { Feed } from './sources.ts'

const compact = (s: string) => s.replace(/\s+/g, ' ').trim()

export function classify(title: string): Category | undefined {
  if (/提前修读|接收情况|推免生招生人数|成功举办|成功举行|考核表$|申请表$|名单|公示|结果|成绩|开营|入营|闭营|结营|录取|审查|复试安排|圆满|新闻|回顾|选派|交流团/.test(title)) return
  if (/冬季.*科研训练(?!营)/.test(title)) return '科研训练'
  if (/冬令营|冬季.*(?:训练营|科学营)/.test(title)) return '冬令营'
  if (/夏令营|夏季.*训练营|暑期(?:科学营|研修班)/.test(title)) return '夏令营'
  if (/推免|推荐免试|推荐优秀.*免试/.test(title)) {
    return /预报名|预推免|提前申请/.test(title) ? '预推免' : '推免招生'
  }
}

export function sameSite(href: string | undefined, base: string) {
  if (!href || !URL.canParse(href, base)) return
  const link = new URL(href, base)
  if (link.origin !== new URL(base).origin || link.username || link.password) return
  link.hash = ''
  return link.href
}

// Nuxt 的服务端渲染结果中，记录的字段值为同一数组中的索引。只读取数据，不执行页面脚本。
function nuxt($: CheerioAPI) {
  const items: unknown[] = JSON.parse($('#__NUXT_DATA__').text())
  return items.flatMap(item => {
    if (!item || typeof item !== 'object' || !('uuid' in item)) return []
    const row: Record<string, string> = {}
    for (const [key, index] of Object.entries(item)) {
      const value = items[Number(index)]
      if (typeof value === 'string') row[key] = value
    }
    return [row]
  })
}

export function listNotices($: CheerioAPI, feed: Feed) {
  const { unit, url, rows } = feed
  const entries: Notice[] = []
  let dated = 0
  function add(title: string, href: string | undefined, date: string) {
    const published = date.match(/20\d\d[-./]\d\d[-./]\d\d/)?.[0].replace(/[./]/g, '-')
    const link = sameSite(href, url)
    if (!published || !href || !title) return
    dated++
    if (!link) return
    const category = classify(title)
    if (category && published >= '2026-01-01') entries.push({ unit, title, published, category, url: link })
  }
  if (unit === 'bza') {
    for (const row of nuxt($)) {
      if (row.title && row.date && row.uuid && !row.link) add(row.title, '/detail/' + row.uuid, row.date)
    }
  } else {
    $(rows).each((_, el) => {
      const row = $(el)
      const a = row.find('a[href]').first()
      const date = row.find('.news_days').length
        ? row.find('.news_year').text() + '.' + row.find('.news_days').text()
        : row.text()
      const english = row.find('.news-time').text().trim()
      const stamp = english && Date.parse(english + ' UTC')
      const title = a.attr('title') || a.find('h3,h4,.text,.gpArticleTitle').first().text() || a.text()
      add(compact(title), a.attr('href'), stamp ? new Date(stamp).toISOString() : date)
    })
  }
  if (!dated) throw Error('没有解析到带日期的链接')
  return { entries, next: nextPage($, url) }
}

export function nextPage($: CheerioAPI, url: string) {
  const href = $('a[href]').filter((_, a) => /^(下页|下一页|Next)[>›» ]*$/i.test($(a).text().trim())).first().attr('href')
  return sameSite(href, url)
}

export function verifiedTitle(title: string, content: string) {
  const normalize = (s: string) => s.normalize('NFKC').replace(/[^\p{L}\d]/gu, '')
  const needle = normalize(title)
  return needle.length >= 8 && normalize(content.slice(0, 5000)).includes(needle)
}

export function readDeadline(content: string, published: string) {
  const text = content.replace(/\s+/g, '').replace(/[（(](?:周|星期)[一二三四五六日天][）)]/g, '')
    .replace(/报名时间[:：]?((?:20\d\d年)?\d{1,2}月\d{1,2}日(?:上|下|中)?午?\d{1,2}[:：]\d{2})之?前/g, '报名截止$1')
    .replace(/(?:报名|申请)(?:时间|日期)[:：]?(?:即日起|(?:20\d\d年)?\d{1,2}月\d{1,2}日(?:\d{1,2}[:：]\d{2})?)(?:至|到|-|—)/g, '报名截止')
  const matches = text.matchAll(/(?:报名|申请|网报|网上申报)(?:的)?截止(?:时间|日期)?(?:为|至|是|[:：]){0,2}(?:即日起至)?(?:(20\d\d)年)?(\d{1,2})月(\d{1,2})日(上午|下午|晚上|中午)?(?:(\d{1,2})[:：](\d{2})|(\d{1,2})时)?/g)
  const times = new Set<string>()
  for (const [, y, m, d, period, h, min, hour] of matches) {
    const date = [y || published.slice(0, 4), m.padStart(2, '0'), d.padStart(2, '0')].join('-')
    const iso = Date.parse(date)
    if (!Number.isFinite(iso) || new Date(iso).toISOString().slice(0, 10) !== date || date < published) continue
    let hh = Number(h || hour || 0)
    if ((period === '下午' || period === '晚上') && hh < 12) hh += 12
    if (hh > 24 || Number(min) > 59 || (hh === 24 && Number(min || 0))) continue
    const clock = (h || hour) && hh !== 24 ? 'T' + String(hh).padStart(2, '0') + ':' + (min || '00') : ''
    times.add(date + clock)
  }
  if (times.size === 1) return [...times][0]
}

export function listTeachers($: CheerioAPI, feed: Feed) {
  const { unit, url, rows } = feed
  const teachers: Teacher[] = []
  function add(name: string, role: string, research: string, href?: string, department?: string) {
    name = compact(name.replace(/\u200b/g, ''))
    if (/[\u4e00-\u9fff]/.test(name)) name = name.replace(/\s/g, '')
    if (!name || name.length > 40 || !role || /姓名|导师姓名|^导师$/.test(name)) return
    const link = href && URL.canParse(href, url) ? new URL(href, url) : null
    const source = link?.protocol === 'https:' && /\.(edu|ac|cas)\.cn$/.test(link.hostname) ? link.href : url
    const teacher: Teacher = { unit, name, role, research: compact(research).slice(0, 150), url: source }
    if (department) teacher.department = department
    teachers.push(teacher)
  }
  if (unit === 'bza') {
    for (const t of nuxt($)) {
      if (t.type !== 'tutor' || !t.name || !t.source?.includes('学部')) continue
      const field = t.description?.match(/(?:研究方向为|主要研究方向包括|主要从事)([^。；\n@]{2,65})[。；\n]/)?.[1]
      add(t.name, '项目导师', field || '', undefined, t.source.split(',').at(-1))
    }
  } else {
    $(rows).each((_, el) => {
      const row = $(el)
      const href = row.find('a').first().attr('href')
      const cells = row.children('td').toArray().map(c => compact($(c).text()))
      if (unit === 'astro') add(row.find('h4').text(), row.find('h5').text().split('、')[0], row.find('.ps2').text().replace(/^研究方向：/, ''), href)
      if (unit === 'pke') {
        const role = row.find('.phone p').first().text().trim()
        add(row.find('h3').text(), /教授|讲师|研究员|教员/.test(role) ? role : '专职教师', '', row.attr('href'))
      }
      if (unit === 'bit') add(row.text(), '专任教师', '', row.attr('href'))
      if (unit === 'fire') {
        const fields = row.closest('tr').children('td')
        const role = fields.eq(1).text().split('；').at(-1)!.trim()
        const research = fields.last().text().trim().split('\n').at(-1)!
        add(row.text(), role, research, row.attr('href'))
      }
      if (unit === 'swufe') add(row.find('h2').text(), '专职教师', '', href)
      if (unit === 'bao') add(row.find('.yjy-name').text().replace('（兼）', ''), '博导', '', row.attr('href'), row.closest('.yjy-box').find('.title-box span').text().trim())
      if (unit === 'sioc') add(cells[0], cells[3], '', href)
      if (unit === 'nju') add(row.text().split(/[（(]/)[0], '教授', '', href)
      if (unit === 'sklp') add(row.text(), '研究人员', '', row.attr('href'))
      if (unit === 'sdcs' && cells.length === 3) add(cells[0], cells[1], cells[2], href)
      if (unit === 'env' && cells.length === 2 && cells[1] && !row.find('table').length) add(cells[0], '导师', cells[1], href)
      if (unit === 'iscas' && cells.length === 5) add(cells[0], cells[1], cells[3], href)
      if (unit === 'hncs' && cells.length === 4) {
        const name = row.find('img').attr('alt')
        if (name) add(name, cells[1].replace(name, '').trim(), cells[2], href)
      }
    })
  }
  if (!teachers.length) throw Error('未解析到教师')
  const unique = new Map<string, Teacher>()
  for (const teacher of teachers) {
    const id = teacher.name + '|' + teacher.url
    const old = unique.get(id)
    if (old && old.research !== teacher.research) teacher.research = old.research + '、' + teacher.research
    unique.set(id, teacher)
  }
  return [...unique.values()]
}

export function profileResearch($: CheerioAPI) {
  $('script,style').remove()
  const text = compact($('.wp_articlecontent,.v_news_content').first().text() || $('body').text())
  const match = text.match(/(?:研究(?:领域|方向|兴趣)(?:主要)?(?:包括|为|是|[:：])|主要从事)\s*([^。；;#@：:\n]{3,85})(?=[。；;]|讲授课程|中文名|个人主页|$)/)
  const heading = $('p').filter((_, p) => /^(?:[一二三四五六]、)?研究(?:领域|方向)[:：]?$/.test($(p).text().trim())).first()
  const value = compact(match?.[1] || heading.next('p').text()).replace(/^[1１][.、]/, '')
  if (value.length > 80 || /电话|邮件|联系方式|@|^\d{5}|主持|获得|发表|毕业|办公室|项目编号/.test(value)) return ''
  return value.split('，成绩')[0].replace(/[；。]$/, '')
}

export function labProfile($: CheerioAPI) {
  const fields = compact($('body').text()).match(/职称[:：]\s*(.+?)\s*研究方向[:：]\s*(.+?)\s*(?:导师类别|电子邮件)/)
  if (!fields) throw Error('未解析到实验室研究方向')
  return { role: fields[1], research: fields[2].slice(0, 150) }
}

export function readIntro($: CheerioAPI) {
  const text = $('p').toArray().map(el => compact($(el).text())).find(s => s.length > 45 && !s.includes('当前位置'))
  if (!text) throw Error('未解析到简介')
  const sentence = text.split('。')[0]
  return sentence.length > 72 ? sentence.slice(0, 72) + '…' : sentence + '。'
}

function calendarDate(year: string, month: string, day: string, today?: string) {
  const date = [year, month.padStart(2, '0'), day.padStart(2, '0')].join('-')
  const iso = Date.parse(date)
  if (!Number.isFinite(iso) || new Date(iso).toISOString().slice(0, 10) !== date) return
  if (today && date > today) return
  return date
}

function firstDate(raw: string, today?: string) {
  const match = raw.match(/(20\d{2})\s*[-/.年]\s*(\d{1,2})\s*[-/.月]\s*(\d{1,2})/)
  return match ? calendarDate(match[1], match[2], match[3], today) : undefined
}

export interface OriginalDraft {
  title: string
  published?: string
  deadline?: string
  category?: Category
}

function originalTitle($: CheerioAPI) {
  const meta = (selectors: string) => $(selectors).first().attr('content')?.trim() || ''
  const clean = (value: string) => compact(value).slice(0, 180)
  const siteSuffix = /\s*[-_|—–]\s*[^-_|—–]*(?:大学|学院|研究所|研究院|实验室|中心|学部|学校|新闻网|招生网|研究生院|天文系)\s*$/
  const pageTitle = clean($('title').first().text()).replace(siteSuffix, '')
  const heading = clean($('h1').first().text())
  const generic = /^(?:首页|正文|详情|通知|通知公告|公告|新闻|新闻动态|招生信息|招生动态|研究生招生)$/
  return clean(meta('meta[name="ArticleTitle"],meta[name="articleTitle"]')) ||
    clean(meta('meta[property="og:title"],meta[name="twitter:title"]')).replace(siteSuffix, '') ||
    (heading && !generic.test(heading) ? heading : pageTitle || heading)
}

/**
 * 从人工提供的官方原文提取可编辑草稿。结果只作预填，正式写入前仍由
 * mergeManual 核对单位、官方域名和日期关系，并由提交者确认原文。
 */
export function originalDraft($: CheerioAPI, today: string): OriginalDraft {
  const meta = (selectors: string) => $(selectors).first().attr('content')?.trim() || ''
  const title = originalTitle($)
  const dated = [
    meta('meta[name="PubDate"],meta[name="publishdate"],meta[name="publish_date"],meta[property="article:published_time"],meta[name="article:published_time"],meta[itemprop="datePublished"]'),
    $('time[datetime]').first().attr('datetime') || '',
  ].map(raw => firstDate(raw, today)).find(Boolean)
  const text = compact($('body').text())
  const published = dated || firstDate(
    text.slice(0, 4000).match(/(?:发布时间|发布日期|发布于|成文日期|日期)\s*[:：]?\s*(20\d{2}\s*[-/.年]\s*\d{1,2}\s*[-/.月]\s*\d{1,2})/)?.[1] || '',
    today,
  )
  const deadline = published ? readDeadline(title + '\n' + text, published) : undefined
  const category = classify(title)
  return { title, ...(published ? { published } : {}), ...(deadline ? { deadline } : {}), ...(category ? { category } : {}) }
}

export const parseHtml = (html: string) => load(html)
