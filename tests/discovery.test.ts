import { test } from 'node:test'
import assert from 'node:assert/strict'
import registry from '../src/data/registry.json' with { type: 'json' }
import network from '../src/data/network.json' with { type: 'json' }
import { units, type Notice, type Snapshot } from '../src/domain/catalog.ts'
import { mergeManual, type Manual } from '../src/domain/manual.ts'
import { Platform, status } from '../src/domain/platform.ts'
import { extractFeed, findLinks, researchers, withinOrg, type Discovery } from '../scripts/discovery.ts'
import { parseHtml, verifiedTitle } from '../scripts/parse.ts'

const root = 'https://www.pku.edu.cn/'
const feed = 'https://yz.pku.edu.cn/news/'
const sample: Notice = {
  unit: 'org_pku', title: '2026年优秀大学生夏令营报名通知', published: '2026-05-20',
  category: '夏令营', url: feed + '1.htm', source: feed, deadline: '2026-06-15',
}
const empty: Manual = { notices: [], teachers: [], intros: {}, sources: [], withdraw: [] }
const data: Snapshot = { notices: [sample], teachers: [], intros: {}, sources: {} }

test('按官网边界发现栏目，拒绝伪域名、凭据、非默认端口及登录入口', () => {
  for (const url of ['https://pku.edu.cn.example.com/', 'https://id@pku.edu.cn/', 'https://pku.edu.cn:81/', '/login', 'javascript:void(0)']) {
    assert.equal(withinOrg(url, root, root), undefined)
  }
  assert.equal(withinOrg('/other/', feed, feed), undefined)
  const links = findLinks(parseHtml(`<a href="http://yz.pku.edu.cn/news/#x">研究生招生</a>
    <a href="/lab">智能计算全国重点实验室</a><a href="/fake">6个全国重点实验室</a>
    <a href="/staff">师资队伍</a><a href="/ad">研究生奖学金</a>`), root, root)
  assert.deepEqual(links.map(l => l.kind), ['招生', '实验室', '师资'])
  assert.equal(links[0].url, feed)
})

test('新栏目要求唯一有效日期、同源文章和可核实的标题', () => {
  const row = (day: string, href: string, title = sample.title) => `<li>${day}<a href="${href}">${title}</a></li>`
  const $ = parseHtml(row('2026年5月20日', '1.htm') + row('2026-02-30', '2.htm') +
    row('2026-06-01', '3.htm') + row('2026-05-20', root) + row('2026-05-20', '4.htm', '优秀大学生夏令营入营名单') +
    row('2026-05-21 2026-05-22', '5.htm'))
  const result = extractFeed($, feed, sample.unit, '2026-05-31')
  assert.equal(result.dated, 2)
  assert.deepEqual(result.entries.map(n => n.url), [sample.url])
  assert.equal(verifiedTitle(sample.title, '2026年 优秀大学生 夏令营报名通知'), true)
  assert.equal(verifiedTitle(sample.title, '返回首页'), false)
})

test('分列年月与日期、直链 PDF、同源翻页及过期提醒', () => {
  const $ = parseHtml(`<li><a href="a.pdf"><div class="time"><em>18</em><span>2026.09</span></div>
    <div class="name">推荐免试研究生报名通知</div></a></li><a href="next.htm">下一页</a>`)
  const result = extractFeed($, feed, sample.unit, '2026-09-19')
  assert.equal(result.entries[0].published, '2026-09-18')
  assert.equal(result.entries[0].url, feed + 'a.pdf')
  assert.equal(result.next, feed + 'next.htm')
  assert.equal(status({ ...sample, checked: '2026-05-20' }, '2026-05-23'), '查看原文')
})

test('研究员名录过滤没有档案链接的姓名、导航和跨站条目', () => {
  const $ = parseHtml(`<a href="../sourcedb/t20260101_123.html">张 三</a>
    <a href="/office/t20260101_456.html">办公室</a><a href="/">李四</a>
    <a href="https://other.pku.edu.cn/sourcedb/t20260101_789.html">王五</a>`)
  assert.deepEqual(researchers($, feed, sample.unit).map(t => t.name), ['张三'])
})

test('名录完整性与已发现链接归属', () => {
  const orgs = Object.values(registry.orgs)
  assert.equal(orgs.filter(o => o.tags.includes('985')).length, 39)
  assert.equal(orgs.filter(o => o.tags.includes('双一流')).length, 147)
  for (const [id, org] of Object.entries(registry.orgs)) {
    assert.ok(Object.hasOwn(units, 'org_' + id))
    const info = (network as Record<string, Discovery>)[id]
    assert.ok(info, id)
    for (const link of info.links) assert.equal(withinOrg(link.url, org.url, org.url), link.url, id)
  }
})

test('手动补录校验、幂等覆盖、撤回和恢复，自动快照保持独立', () => {
  const change = { notices: [{ ...sample, deadline: '2026-06-20' }] }
  const manual = mergeManual(mergeManual(empty, change), change)
  assert.equal(manual.notices.length, 1)
  const find = (m: Manual) => new Platform(data, m).notices.find(n => n.url === sample.url)
  assert.equal(find(manual)?.deadline, '2026-06-20')
  const withdrawn = mergeManual(manual, { withdraw: [sample.url] })
  assert.equal(find(withdrawn), undefined)
  assert.ok(find(mergeManual(withdrawn, change))?.manual)
  assert.equal(find(empty)?.deadline, '2026-06-15')
  for (const deadline of ['2026-05-19', '2026-06-31', '2026-06-20T25:10']) {
    assert.throws(() => mergeManual(empty, { notices: [{ ...sample, deadline }] }))
  }
  assert.throws(() => mergeManual(empty, { sources: [{ unit: sample.unit, url: 'https://www.fudan.edu.cn/' }] }))
  assert.throws(() => mergeManual(empty, { intros: [] as never }))
  assert.throws(() => mergeManual(empty, { teachers: null as never }))
})

test('同机构相同日期标题合并出处，冲突和同步失败时停止倒计时', () => {
  const alt = { ...sample, url: feed + '2.htm', title: sample.title + ' ', deadline: '2026-06-16' }
  const p = new Platform({ ...data, notices: [sample, alt, { ...sample, url: feed + '3.htm', unit: 'pkcs' }] }, empty)
  const rows = p.notices.filter(n => n.url.startsWith(feed))
  assert.equal(rows.length, 1)
  assert.equal(rows[0].relatedUrls?.length, 2)
  assert.equal(rows[0].deadline, undefined)
  const failure = new Platform({ ...data, sources: { [feed]: { failed: true, count: 1, date: '2026-05-20' } } }, empty)
  assert.equal(status(failure.notices.find(n => n.url === sample.url)!, '2026-05-21'), '查看原文')
})
