import { readFile, rename, writeFile } from 'node:fs/promises'
import { SiteReader } from './http.ts'
import { originalDraft, profileResearch } from './parse.ts'
import { mergeManual, type Manual } from '../src/domain/manual.ts'
import { units, type Category, type Notice, type Teacher, type Unit } from '../src/domain/catalog.ts'

const [kind, ...args] = process.argv.slice(2)
const flag = (name: string) => args.includes('--' + name)
function option(name: string) {
  const index = args.indexOf('--' + name)
  if (index >= 0) return args[index + 1] && !args[index + 1].startsWith('--') ? args[index + 1] : ''
  return undefined
}
function usage(): never {
  throw Error([
    '用法：',
    '  npm run add -- notice --url <官方原文> --unit <单位标识> [--title 标题] [--category 类型] [--published 日期] [--deadline 截止] [--start 开始] [--summary 摘要] [--check]',
    '  npm run add -- teacher --url <师资主页> --unit <单位标识> --name 姓名 --role 职称 [--research 方向] [--department 院系] [--check]',
    '单位标识可用 npm run update -- --units 关键词 查询；--check 只预览，不写入 manual.json。',
  ].join('\n'))
}

if (kind !== 'notice' && kind !== 'teacher') usage()
const rawUrl = option('url')
if (!rawUrl) usage()
let requested: URL
try {
  requested = new URL(rawUrl)
} catch {
  throw Error('官方链接格式无效')
}
requested.hash = ''
const url = requested.href
const unit = option('unit') || ''
if (requested.protocol !== 'https:' || requested.username || requested.password || requested.port ||
    !/\.(edu|ac|cas)\.cn$/.test(requested.hostname)) throw Error('请使用高校、研究所或实验室的官方 HTTPS 原文地址')
if (!Object.hasOwn(units, unit)) throw Error('未知单位标识 ' + unit + '；请先用 npm run update -- --units 关键词 查询')
const reader = new SiteReader(requested.origin)
const $ = await reader.page(url)
const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' })
let change: Partial<Manual>

if (kind === 'notice') {
  const draft = originalDraft($, today)
  const notice: Notice = {
    unit: unit as Unit,
    title: option('title') || draft.title,
    url,
    category: (option('category') || draft.category || '') as Category,
    published: option('published') || draft.published || '',
  }
  const start = option('start')
  const deadline = option('deadline') || draft.deadline
  const summary = option('summary')
  if (start) notice.start = start
  if (deadline) notice.deadline = deadline
  if (summary) notice.summary = summary
  change = { notices: [notice] }
} else {
  const teacher: Teacher = {
    unit: unit as Unit,
    name: option('name') || '',
    role: option('role') || '',
    research: option('research') || profileResearch($),
    url,
  }
  const department = option('department')
  if (department) teacher.department = department
  change = { teachers: [teacher] }
}

const file = 'src/data/manual.json'
if (!flag('check')) {
  const previous: Manual = JSON.parse(await readFile(file, 'utf8'))
  const result = mergeManual(previous, change)
  await writeFile(file + '.tmp', JSON.stringify(result, null, 2) + '\n')
  await rename(file + '.tmp', file)
  console.log('已写入人工资料', JSON.stringify(change))
} else {
  // 即使不写入，也执行与正式导入完全相同的校验。
  const empty: Manual = { notices: [], teachers: [], intros: {}, sources: [], withdraw: [] }
  mergeManual(empty, change)
  console.log('校验通过，预览如下：\n' + JSON.stringify(change, null, 2))
}
