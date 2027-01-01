import { readFile, rename, writeFile } from 'node:fs/promises'
import registry from '../src/data/registry.json' with { type: 'json' }
import type { School } from '../src/domain/catalog.ts'
import { SiteReader } from './http.ts'
import { extractFeed, findLinks, pooled, researchers, withinOrg, type Discovery, type Source } from './discovery.ts'

const file = 'src/data/network.json'
const network: Record<string, Discovery> = JSON.parse(await readFile(file, 'utf8'))
const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' })
const orgs = Object.entries(registry.orgs)
const selected = process.argv.slice(2)
const targets = orgs.filter(([id]) => !selected.length || selected.includes(id))
if (!targets.length || selected.some(key => !Object.hasOwn(registry.orgs, key))) throw Error('未知的机构标识')

// 独立研招入口用于官网导航未直接列出招生页的院校。
const admissionSites: Record<string, string> = {
  sjtu: 'https://yzb.sjtu.edu.cn/',
  zju: 'https://www.grs.zju.edu.cn/yjszs/',
  scut: 'https://yz.scut.edu.cn/',
  bupt: 'https://zsc.bupt.edu.cn/',
  bjtu: 'https://gs.bjtu.edu.cn/tzgg/zstzgg/',
  cau: 'https://yz.cau.edu.cn/',
  lzu: 'https://ge.lzu.edu.cn/',
  xtu: 'https://yjsc.xtu.edu.cn/',
  xidian: 'https://gr.xidian.edu.cn/',
  hzau: 'https://yjs.hzau.edu.cn/',
  jlu: 'https://yzb.jlu.edu.cn/',
  nankai: 'https://yzb.nankai.edu.cn/',
  xjtu: 'https://yz.xjtu.edu.cn/',
  ruc: 'https://pgs.ruc.edu.cn/',
  ustc: 'https://yz.ustc.edu.cn/',
}

function priority(link: Source) {
  if (link.label === '官网') return -3
  if (link.label === '研究员') return -2
  if (/推免|推荐免试|夏令营|冬令营/.test(link.label)) return -1
  if (/研究生招生|招生信息|硕士招生|推免|夏令营|冬令营|招生简章/.test(link.label)) return 0
  return link.kind === '招生' ? 1 : 2
}

await pooled(targets, async ([id, org]) => {
  const root = org.url.replace(/^http:/, 'https:')
  const readers = new Map<string, SiteReader>()
  const links = new Map<string, Source>()
  const visited = new Set<string>()
  const previous = new Map((network[id]?.links || []).map(l => [l.url, l]))
  const expanded = new Set<string>()
  const queue: Source[] = [{ url: root, kind: '院系', label: '官网', parent: root }]
  if (admissionSites[id]) {
    const seed = { url: admissionSites[id], kind: '招生' as const, label: '研招入口', parent: root }
    queue.push(seed)
    links.set(seed.url, seed)
  }
  let home = false
  while (queue.length && visited.size < (org.tags.includes('985') ? 16 : 10)) {
    // 栏目有访问上限，保留推免入口优先级，同类栏目轮换检查。
    const link = queue.sort((a,b) => priority(a) - priority(b) ||
      (previous.get(a.url)?.checked || '').localeCompare(previous.get(b.url)?.checked || '')).shift()!
    const { url } = link
    if (visited.has(url)) continue
    visited.add(url)
    const origin = new URL(url).origin
    if (!readers.has(origin)) readers.set(origin, new SiteReader(origin, true))
    try {
      const $ = await readers.get(origin)!.page(url)
      const jump = $('script').toArray().map(s => $(s).text().match(/^\s*(?:window\.)?location\.replace\(["']([^"']+)["']\)/)?.[1]).find(Boolean)
      const to = jump && withinOrg(jump, url, root)
      if (to && !visited.has(to)) {
        const next = { ...link, url: to, parent: url }
        queue.push(next)
        links.set(to, next)
        continue
      }
      if (!$('a[href]').length) throw Error('无链接')
      if (link.label === '官网') home = true
      expanded.add(url)
      link.checked = today
      if (link.kind === '招生') {
        const feed = extractFeed($, url, id, today)
        if (feed.entries.length && (feed.dated >= 2 || /推免|推荐免试|夏令营|冬令营/.test(link.label))) link.active = true
      }
      if (link.kind === '师资' && researchers($, url, `org_${id as School}`).length >= 5) link.active = true
      for (const child of findLinks($, url, root)) {
        if (links.has(child.url) || child.url === root) continue
        links.set(child.url, child)
        if (child.kind === '招生' || child.kind === '科研平台' || (child.label === '研究员' && id.startsWith('cas_'))) queue.push(child)
      }
    } catch {
      link.failed = true
    }
  }
  for (const old of previous.values()) {
    if (!withinOrg(old.url, root, root)) continue
    const item = links.get(old.url)
    if (old.active && !item?.active) links.set(old.url, { ...old, failed: item?.failed ?? !home })
    if (!item && !old.active && !expanded.has(old.parent)) links.set(old.url, old)
    if (item && !visited.has(old.url) && !old.active) links.set(old.url, { ...old, ...item })
  }
  network[id] = { checked: today, home, links: [...links.values()].sort((a,b) => a.url.localeCompare(b.url)) }
  console.log(id, home ? links.size : '首页未解析', [...links.values()].filter(l => l.active).length)
})
await writeFile(file + '.tmp', JSON.stringify(Object.fromEntries(Object.entries(network).sort()), null, 2) + '\n')
await rename(file + '.tmp', file)
console.log('检查机构数', targets.length, '其中可解析首页', targets.filter(([id]) => network[id].home).length)
