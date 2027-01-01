import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import data from '../src/data/snapshot.json' with { type: 'json' }
import { Platform } from '../src/domain/platform.ts'
import type { Snapshot } from '../src/domain/catalog.ts'

const root = fileURLToPath(new URL('..', import.meta.url))
const platform = new Platform(data as Snapshot)

test('采集报表与当前快照一致，并生成全部交付文件', async () => {
  execFileSync(process.execPath, ['scripts/report.ts'], { cwd: root, stdio: 'pipe' })
  const report = JSON.parse(await readFile(root + '/reports/sync-report.json', 'utf8'))
  const markdown = await readFile(root + '/reports/sync-report.md', 'utf8')
  const sources = await readFile(root + '/reports/source-status.csv', 'utf8')
  const unresolved = await readFile(root + '/reports/unresolved-institutions.csv', 'utf8')
  assert.equal(report.summary.notices, platform.notices.length)
  assert.equal(report.summary.teachers, platform.teachers.length)
  assert.equal(report.categories.reduce((sum: number, item: { count: number }) => sum + item.count, 0), platform.notices.length)
  assert.equal(report.unresolved.length, report.summary.unresolvedHomepages)
  assert.equal(report.sources.length, Object.keys(data.sources).length)
  assert.match(markdown, /^# GradHub 数据采集报表/)
  assert.match(markdown, /首页未解析机构/)
  assert.match(sources, /^url,unit,kind,last_success,count,failed,profiles_checked/)
  assert.equal(unresolved.trimEnd().split(/\r?\n/).length, report.unresolved.length + 1)
})
