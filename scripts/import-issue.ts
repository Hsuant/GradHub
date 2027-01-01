import { readFile, rename, writeFile } from 'node:fs/promises'
import { mergeManual, type Manual } from '../src/domain/manual.ts'
import { parseSubmission } from '../src/domain/submission.ts'

const file = 'src/data/manual.json'
const eventPath = process.argv[2] || process.env.GITHUB_EVENT_PATH
if (!eventPath) throw Error('缺少 GitHub issue 事件文件')
const event = JSON.parse((await readFile(eventPath, 'utf8')).replace(/^\uFEFF/, '')) as {
  issue?: { body?: string | null; number?: number; user?: { login?: string } }
}
if (!event.issue?.body) throw Error('事件中没有 Issue 正文')
const previous: Manual = JSON.parse(await readFile(file, 'utf8'))
const result = mergeManual(previous, parseSubmission(event.issue.body))
await writeFile(file + '.tmp', JSON.stringify(result, null, 2) + '\n')
await rename(file + '.tmp', file)
console.log(
  '人工数据已导入', '公告', result.notices.length, '教师', result.teachers.length,
  '简介', Object.keys(result.intros).length, '栏目', result.sources.length,
  event.issue.number ? `Issue #${event.issue.number}` : '',
)
