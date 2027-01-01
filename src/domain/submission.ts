import { categories, type Category, type Notice, type Teacher, type Unit } from './catalog.ts'
import type { Manual } from './manual.ts'

export const confirmation = '我已打开官方原始页面并核对所填信息'

export const labels = {
  unit: '单位标识',
  noticeTitle: '公告标题',
  noticeUrl: '官方原文链接',
  category: '公告类型',
  published: '发布日期',
  start: '报名开始（选填）',
  deadline: '截止时间（选填）',
  summary: '摘要（选填）',
  teacherName: '教师姓名',
  teacherRole: '教师职称',
  research: '研究方向',
  teacherUrl: '师资主页链接',
  department: '所属院系（选填）',
  unitKind: '资料类型',
  unitContent: '内容或链接',
  confirm: '核对声明',
} as const

export type Submission =
  | {
      kind: 'notice'
      unit: string
      title: string
      url: string
      category: Category | ''
      published: string
      start?: string
      deadline?: string
      summary?: string
    }
  | {
      kind: 'teacher'
      unit: string
      name: string
      role: string
      research: string
      url: string
      department?: string
    }
  | { kind: 'intro'; unit: string; content: string }
  | { kind: 'source'; unit: string; url: string }

const sectionLabels = new Set<string>(Object.values(labels))

function optional(value: string | undefined) {
  const text = value?.replace(/\r\n?/g, '\n').trim()
  return text || undefined
}

/** 生成与 GitHub Issue Forms 渲染结构一致的 Markdown，供网页预填和导入器共用。 */
export function submissionMarkdown(input: Submission) {
  const rows: [string, string | undefined][] =
    input.kind === 'notice'
      ? [
          [labels.unit, input.unit],
          [labels.noticeTitle, input.title],
          [labels.noticeUrl, input.url],
          [labels.category, input.category],
          [labels.published, input.published],
          [labels.start, input.start],
          [labels.deadline, input.deadline],
          [labels.summary, input.summary],
        ]
      : input.kind === 'teacher'
        ? [
            [labels.unit, input.unit],
            [labels.teacherName, input.name],
            [labels.teacherRole, input.role],
            [labels.research, input.research],
            [labels.teacherUrl, input.url],
            [labels.department, input.department],
          ]
        : input.kind === 'intro'
          ? [[labels.unit, input.unit], [labels.unitKind, '机构简介'], [labels.unitContent, input.content]]
          : [[labels.unit, input.unit], [labels.unitKind, '官方招生栏目'], [labels.unitContent, input.url]]
  const body = rows.map(([label, value]) => `### ${label}\n\n${optional(value) || '_No response_'}`).join('\n\n')
  return `${body}\n\n### ${labels.confirm}\n\n- [X] ${confirmation}`
}

function sections(markdown: string) {
  const result = new Map<string, string>()
  let current: string | undefined
  let lines: string[] = []
  const flush = () => {
    if (current) result.set(current, lines.join('\n').trim())
  }
  for (const line of markdown.replace(/\r\n?/g, '\n').split('\n')) {
    const heading = line.trim().match(/^###\s+(.+?)\s*$/)?.[1]
    if (heading && sectionLabels.has(heading)) {
      flush()
      current = heading
      lines = []
    } else if (current) {
      lines.push(line)
    }
  }
  flush()
  return result
}

function value(map: Map<string, string>, label: string) {
  const text = map.get(label)?.trim()
  if (!text || text === '_No response_' || text === 'None') return undefined
  return text
}

function required(map: Map<string, string>, label: string) {
  const text = value(map, label)
  if (!text) throw Error(`缺少必填字段：${label}`)
  return text
}

/** 只识别白名单字段；GitHub Issue 的标题、评论和额外内容不会进入数据。 */
export function parseSubmission(markdown: string): Partial<Manual> {
  if (typeof markdown !== 'string' || !markdown.trim()) throw Error('Issue 内容为空')
  const fields = sections(markdown)
  const confirmed = /^\s*-\s*\[[xX]\]/m.test(fields.get(labels.confirm) || '')
  if (!confirmed) throw Error(`请先勾选“${confirmation}”`)
  const unit = required(fields, labels.unit)

  if (fields.has(labels.category)) {
    const category = required(fields, labels.category)
    if (!categories.includes(category as Category)) throw Error('公告类型不在允许范围内')
    const notice: Notice = {
      unit: unit as Unit,
      title: required(fields, labels.noticeTitle),
      url: required(fields, labels.noticeUrl),
      category: category as Category,
      published: required(fields, labels.published),
    }
    const start = value(fields, labels.start)
    const deadline = value(fields, labels.deadline)
    const summary = value(fields, labels.summary)
    if (start) notice.start = start
    if (deadline) notice.deadline = deadline
    if (summary) notice.summary = summary
    return { notices: [notice] }
  }

  if (fields.has(labels.teacherRole) || fields.has(labels.research)) {
    const teacher: Teacher = {
      unit: unit as Unit,
      name: required(fields, labels.teacherName),
      role: required(fields, labels.teacherRole),
      research: required(fields, labels.research),
      url: required(fields, labels.teacherUrl),
    }
    const department = value(fields, labels.department)
    if (department) teacher.department = department
    return { teachers: [teacher] }
  }

  const unitKind = required(fields, labels.unitKind)
  const content = required(fields, labels.unitContent)
  if (unitKind === '机构简介') return { intros: { [unit as Unit]: content } }
  if (unitKind === '官方招生栏目') return { sources: [{ unit: unit as Unit, url: content }] }
  throw Error('资料类型只能是“机构简介”或“官方招生栏目”')
}

export function submissionChange(input: Submission): Partial<Manual> {
  if (input.kind === 'notice') {
    const notice: Notice = {
      unit: input.unit as Unit,
      title: input.title,
      url: input.url,
      category: input.category as Category,
      published: input.published,
    }
    if (optional(input.start)) notice.start = input.start!.trim()
    if (optional(input.deadline)) notice.deadline = input.deadline!.trim()
    if (optional(input.summary)) notice.summary = input.summary!.trim()
    return { notices: [notice] }
  }
  if (input.kind === 'teacher') {
    const teacher: Teacher = {
      unit: input.unit as Unit,
      name: input.name,
      role: input.role,
      research: input.research,
      url: input.url,
    }
    if (optional(input.department)) teacher.department = input.department!.trim()
    return { teachers: [teacher] }
  }
  if (input.kind === 'intro') return { intros: { [input.unit as Unit]: input.content } }
  return { sources: [{ unit: input.unit as Unit, url: input.url }] }
}
