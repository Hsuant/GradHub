import test from 'node:test'
import assert from 'node:assert/strict'
import { classify, listNotices, listTeachers, parseHtml, profileResearch, readDeadline, sameSite } from '../scripts/parse.ts'
import { feeds, directories } from '../scripts/sources.ts'

test('分类区分科研训练与冬令营，过滤名单与报道', () => {
  assert.equal(classify('2027年优秀大学生冬令营活动通知'), '冬令营')
  assert.equal(classify('冬季优秀大学生科研训练'), '科研训练')
  assert.equal(classify('优秀大学生冬季科研训练营报名通知'), '冬令营')
  assert.equal(classify('接收推荐免试生预报名'), '预推免')
  assert.equal(classify('学院夏令营入营名单'), undefined)
  assert.equal(classify('推免成绩公示'), undefined)
})

test('只允许同源正文，识别相对地址并去掉锚点', () => {
  const base = 'https://example.edu.cn/list/index.html'
  assert.equal(sameSite('../123#test', base), 'https://example.edu.cn/123')
  for (const url of ['javascript:void(0)', '//another.org', 'http://example.edu.cn/']) assert.equal(sameSite(url, base), undefined)
})

test('解析分列日期、分页、标题；外站活动不跨站抓取，结构异常报错', () => {
  const feed = feeds.find(f => f.unit === 'fudan')!
  const page = parseHtml('<li class="news"><b class="news_days">08</b><b class="news_year">2026.10</b><a href="./abc" title="推免生选拔">推免…</a></li><a href="list2.htm">下一页</a>')
  const result = listNotices(page, feed)
  assert.equal(result.entries[0].published, '2026-10-08')
  assert.equal(result.entries[0].title, '推免生选拔')
  assert.ok(result.next?.endsWith('/list2.htm'))
  assert.equal(listNotices(parseHtml('<li class="news">2026.10.08<a href="//example.org">外部活动</a></li>'), feed).entries.length, 0)
  assert.throws(() => listNotices(parseHtml('<html>维护中</html>'), feed))
})

test('英文发布日期不随运行环境的时区漂移', () => {
  const feed = feeds.find(f => f.unit === 'pke')!
  const page = parseHtml('<ul class="sub-list01"><li><a href="1.htm"><h3>夏令营报名</h3><span class="news-time">May 20, 2026</span></a></li></ul>')
  const [entry] = listNotices(page, feed).entries
  assert.equal(entry.title, '夏令营报名')
  assert.equal(entry.published, '2026-05-20')
})

test('教师详情只摘取公开研究领域，排除联系方式与空字段', () => {
  assert.equal(profileResearch(parseHtml('<p>主要从事宇宙学研究。邮箱：test@example.org</p>')), '宇宙学研究')
  assert.equal(profileResearch(parseHtml('<p>四、研究领域</p><p>1.竞争法；</p>')), '竞争法')
  assert.equal(profileResearch(parseHtml('<p>电子邮件：test@example.org</p>')), '')
  assert.equal(profileResearch(parseHtml('<p>研究方向：</p><p>联系电话：010-12345678</p>')), '')
})

test('缺少职称时不将联系方式写入教师资料', () => {
  const dir = directories.find(d => d.unit === 'pke')!
  const page = parseHtml('<a href="./teacher"><div class="sub-person"><h3>测试</h3><div class="phone"><p>邮箱：test@example.org</p></div></div></a>')
  assert.equal(listTeachers(page, dir)[0].role, '专职教师')
})

test('解析 Nuxt 数据，不执行脚本', () => {
  const $ = parseHtml('<script id="__NUXT_DATA__" type="application/json">[{"title":1,"uuid":2,"date":3},"冬令营活动通知","abcdef","2026-12-14T00:00:00Z"]</script>')
  const list = listNotices($, feeds.find(f => f.unit === 'bza')!)
  assert.equal(list.entries[0].url, 'https://www.bza.edu.cn/detail/abcdef')
})

test('解析明确截止时间，排除复试日期、无效日期与多批次冲突', () => {
  const deadline = (s: string) => readDeadline(s, '2026-08-01')
  assert.equal(deadline('报名时间：2026年12月14日12:00至2027年1月4日14:00'), '2027-01-04T14:00')
  assert.equal(deadline('一、报名时间 2026 年 10 月 12 日上午 9:00 之前 二、报名条件'), '2026-10-12T09:00')
  assert.equal(deadline('报名时间：即日起至9月15日（周三）14:00。'), '2026-09-15T14:00')
  assert.equal(deadline('申请截止时间：9月2日24：00'), '2026-09-02')
  assert.equal(deadline('报名截止日期为9月22日下午5时'), '2026-09-22T17:00')
  for (const s of ['复试时间：9月21日', '报名截止9月31日', '报名截止8月3日，报名截止9月2日', '申请截止7月30日']) assert.equal(deadline(s), undefined)
})

test('教师目录过滤导航及表头，同一教师合并研究方向', () => {
  const dir = directories.find(d => d.unit === 'env')!
  const $ = parseHtml('<table><tr><td>邮箱入口</td><td></td></tr><tr><td>导师</td><td>研究方向</td></tr>' +
    '<tr><td>甲 乙</td><td>光谱</td></tr><tr><td>甲乙</td><td>遥感</td></tr></table>')
  assert.deepEqual(listTeachers($, dir), [{ name: '甲乙', unit: 'env', role: '导师', research: '光谱、遥感', url: dir.url }])
})
