import { test } from 'node:test'
import assert from 'node:assert/strict'
import data from '../src/data/snapshot.json' with { type: 'json' }
import { units, type Snapshot, type Notice } from '../src/domain/catalog.ts'
import { beijingTime, daysLeft, matches, Platform, status } from '../src/domain/platform.ts'

const platform = new Platform(data as Snapshot)
test('北京时间边界与仅精确到日期的截止日', () => {
  assert.equal(beijingTime(new Date('2026-12-31T16:00Z')), '2027-01-01T00:00')
  assert.equal(daysLeft('2027-01-02T10:00', '2026-12-31T08:00'), 2)
  const item: Notice = { ...platform.notices[0], start: '2026-12-01', deadline: '2027-01-01' }
  assert.equal(status(item, '2026-11-30T23:59'), '未开始')
  assert.equal(status(item, '2027-01-01T23:59'), '报名中')
  assert.equal(status(item, '2027-01-02T00:00'), '已截止')
  assert.equal(status({ ...item, deadline: '2027-01-01T10:00' }, '2027-01-01T10:00'), '已截止')
  assert.equal(status({ ...item, deadline: undefined }, '2027-01-01T10:00'), '查看原文')
})

test('机构、院系、研究方向的组合检索', () => {
  assert.equal(matches('sklp', 'ict 重点实验室 芯片'), true)
  assert.equal(matches('astro', '清华 观测', '观测宇宙学'), true)
  assert.equal(matches('thcs', '北大'), false)
})

test('数据归属、链接、日期、重复记录与榜单一致性', () => {
  for (const n of [...platform.notices, ...platform.teachers]) {
    const ref = `${n.unit} ${n.url}`
    assert.ok(Object.hasOwn(units, n.unit), `未知单位：${ref}`)
    assert.equal(new URL(n.url).protocol, 'https:', `必须使用 HTTPS：${ref}`)
  }
  for (const t of platform.teachers) {
    assert.doesNotMatch(t.name + t.role + t.research, /邮箱|电子邮件|联系方式|@|\d{8}|联系电话/,
      `教师资料包含联系方式：${t.unit}/${t.name} ${t.url}`)
  }
  for (const n of platform.notices) {
    assert.equal(new Date(n.published).toISOString().slice(0, 10), n.published,
      `发布日期不是有效日历日期：${n.unit}/${n.title} = ${n.published}`)
    if (n.deadline) assert.ok(n.deadline >= (n.start || n.published),
      `截止时间早于开始或发布日期：${n.unit}/${n.title} ${n.deadline} < ${n.start || n.published}`)
  }
  assert.equal(new Set(platform.notices.map(n => n.url)).size, platform.notices.length, '整合后的公告存在重复 URL')
  assert.equal(new Set(platform.teachers.map(t => [t.unit, t.url, t.name].join('/'))).size, platform.teachers.length, '整合后的教师存在重复记录')
  for (const metric of ['notices', 'teachers'] as const) {
    const rows = platform.rank(metric)
    assert.equal(rows.reduce((sum, row) => sum + row[metric], 0), platform[metric].length)
    for (const r of rows) assert.equal(r.rank, rows.filter(other => other[metric] > r[metric]).length + 1)
  }
})
