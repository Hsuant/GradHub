import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mergeManual, type Manual } from '../src/domain/manual.ts'
import { confirmation, parseSubmission, submissionChange, submissionMarkdown, type Submission } from '../src/domain/submission.ts'
import { originalDraft, parseHtml } from '../scripts/parse.ts'
import { sanitizeSnapshot } from '../scripts/validate.ts'
import type { Snapshot } from '../src/domain/catalog.ts'
import extractHandler from '../api/extract.ts'

const empty: Manual = { notices: [], teachers: [], intros: {}, sources: [], withdraw: [] }

test('GitHub 表单与网页预填共用结构，导入后通过领域校验', () => {
  const notice: Submission = {
    kind: 'notice', unit: 'org_pku', title: '北京大学2027年优秀大学生冬令营报名通知',
    url: 'https://www.pku.edu.cn/admission/1.htm', category: '冬令营', published: '2026-12-20',
    start: '2026-12-21T09:00', deadline: '2027-01-10T18:00', summary: '请以原文为准。',
  }
  const markdown = submissionMarkdown(notice)
  assert.match(markdown, new RegExp(`### 核对声明\\n\\n- \\[X\\] ${confirmation}`))
  const result = mergeManual(empty, parseSubmission(markdown))
  assert.equal(result.notices[0].deadline, '2027-01-10T18:00')
  assert.equal(result.notices[0].manual, true)
  assert.deepEqual(parseSubmission(markdown), submissionChange(notice))
})

test('教师、单位简介和官方招生栏目均可通过 Issue 表单补录', () => {
  const teacher = mergeManual(empty, parseSubmission(submissionMarkdown({
    kind: 'teacher', unit: 'pkcs', name: '测试教师', role: '教授', research: '机器学习和数据挖掘',
    url: 'https://cs.pku.edu.cn/teacher/1.htm', department: '计算机学院',
  })))
  assert.equal(teacher.teachers[0].department, '计算机学院')
  const intro = mergeManual(teacher, parseSubmission(submissionMarkdown({
    kind: 'intro', unit: 'pkcs', content: '计算机学院坚持基础研究与工程实践并重。',
  })))
  assert.match(intro.intros.pkcs!, /基础研究/)
  const source = mergeManual(intro, parseSubmission(submissionMarkdown({
    kind: 'source', unit: 'pkcs', url: 'https://cs.pku.edu.cn/zsxx/yjszs.htm',
  })))
  assert.equal(source.sources[0].unit, 'pkcs')
})

test('未核对、缺字段、错误单位与联系方式不会被导入', () => {
  const valid: Submission = {
    kind: 'notice', unit: 'org_pku', title: '北京大学冬令营通知', url: 'https://www.pku.edu.cn/a.htm',
    category: '冬令营', published: '2026-12-20',
  }
  assert.throws(() => parseSubmission(submissionMarkdown(valid).replace('[X]', '[ ]')), /核对/)
  assert.throws(() => mergeManual(empty, submissionChange({ ...valid, unit: 'unknown' })), /未知单位/)
  assert.throws(() => mergeManual(empty, submissionChange({ ...valid, url: 'https://example.com/a' })), /官方 HTTPS/)
  assert.throws(() => mergeManual(empty, submissionChange({
    kind: 'teacher', unit: 'pkcs', name: '测试', role: '教授', research: '邮箱 test@example.org',
    url: 'https://cs.pku.edu.cn/teacher/1.htm',
  })), /联系方式/)
})

test('从官方原文预填标题、日期、类别与截止时间', () => {
  const $ = parseHtml(`<html><head>
    <meta name="ArticleTitle" content="某大学2027年优秀大学生冬令营报名通知">
    <meta name="PubDate" content="2026-12-20 09:30">
    </head><body><h1>欢迎访问</h1><p>发布时间：2026年12月20日</p>
    <p>报名截止时间：2027年1月10日18:00。</p></body></html>`)
  assert.deepEqual(originalDraft($, '2027-01-01'), {
    title: '某大学2027年优秀大学生冬令营报名通知', published: '2026-12-20',
    deadline: '2027-01-10T18:00', category: '冬令营',
  })
  const empty = originalDraft(parseHtml('<html><body><p>没有日期的页面</p></body></html>'), '2027-01-01')
  assert.equal(empty.published, undefined)
  assert.equal(empty.deadline, undefined)
  const fromTitle = originalDraft(parseHtml(`<html><head><title>某大学2027年冬季优秀大学生科研训练-某大学天文系</title></head>
    <body><h1>通知公告</h1><p>发布日期：2026-12-14</p><p>报名截止：2026年12月30日9:00</p></body></html>`), '2027-01-01')
  assert.equal(fromTitle.title, '某大学2027年冬季优秀大学生科研训练')
  assert.equal(fromTitle.category, '科研训练')
  assert.equal(fromTitle.deadline, '2026-12-30T09:00')
})

test('快照落盘前隔离无效公告与含联系方式的教师记录', () => {
  const notice = {
    unit: 'org_pku' as const, title: '冬令营报名通知', url: 'https://www.pku.edu.cn/a.htm',
    category: '冬令营' as const, published: '2026-12-20', deadline: '2026-12-19',
  }
  const teacher = {
    unit: 'pkcs' as const, name: '测试教师', role: '教授', research: '研究方向 邮箱 test@example.org',
    url: 'https://cs.pku.edu.cn/t/1.htm',
  }
  const snapshot: Snapshot = {
    notices: [notice, { ...notice, url: 'https://www.pku.edu.cn/b.htm', deadline: '2027-01-10' }],
    teachers: [teacher, { ...teacher, research: '机器学习' }],
    intros: {}, sources: {},
  }
  const result = sanitizeSnapshot(snapshot)
  assert.equal(result.notices.length, 1)
  assert.equal(result.notices[0].url, 'https://www.pku.edu.cn/b.htm')
  assert.equal(result.teachers.length, 1)
  assert.equal(result.teachers[0].research, '机器学习')
  assert.equal(result.rejected.length, 2)
})

test('原文提取函数校验请求并从官方 HTTPS 页面生成草稿', async t => {
  async function call(method: string, body?: unknown) {
    let status = 0
    let payload: unknown
    const response = {
      setHeader() {},
      status(code: number) { status = code; return response },
      json(value: unknown) { payload = value },
    }
    await extractHandler({ method, body }, response)
    return { status, payload }
  }
  assert.equal((await call('GET')).status, 405)
  assert.deepEqual(await call('POST', {}), { status: 422, payload: { error: '请填写官方原文链接' } })
  assert.deepEqual(await call('POST', { url: 'http://www.pku.edu.cn/a.htm' }), {
    status: 422, payload: { error: '仅支持高校、研究所或实验室的官方 HTTPS 原文' },
  })
  assert.equal((await call('POST', '{bad json')).status, 422)

  const url = 'https://www.pku.edu.cn/a.htm'
  const title = '某大学2027年优秀大学生冬令营报名通知'
  t.mock.method(globalThis, 'fetch', async (input: string) => {
    if (input === 'https://www.pku.edu.cn/robots.txt') return new Response('User-agent: *\nAllow: /')
    assert.equal(input, url)
    return new Response(`<title>${title}</title><p>发布日期：2026-12-14</p>`)
  })
  assert.deepEqual(await call('POST', { url }), {
    status: 200, payload: { title, published: '2026-12-14', category: '冬令营', sourceUrl: url },
  })
})
