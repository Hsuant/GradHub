import { readFile, rename, writeFile } from 'node:fs/promises'
import { mergeManual } from '../src/domain/manual.ts'
import { units, schools } from '../src/domain/catalog.ts'

const file = 'src/data/manual.json'
const [path, keyword = ''] = process.argv.slice(2)
if (path === '--units') {
  for (const [id, unit] of Object.entries(units)) {
    const description = [id, schools[unit.school].name, unit.name].join(' ')
    if (description.includes(keyword)) console.log(description)
  }
} else {
  if (!path) throw Error('用法 npm run update -- 更新文件.json 或 npm run update -- --units 院校名')
  const read = async (path: string) => JSON.parse((await readFile(path, 'utf8')).replace(/^\uFEFF/, ''))
  const result = mergeManual(await read(file), await read(path))
  if (!process.argv.includes('--check')) {
    await writeFile(file + '.tmp', JSON.stringify(result, null, 2) + '\n')
    await rename(file + '.tmp', file)
  }
  console.log(process.argv.includes('--check') ? '校验通过' : '更新完成', '人工公告', result.notices.length, '教师', result.teachers.length, '栏目', result.sources.length)
}
