import { test } from 'node:test'
import assert from 'node:assert/strict'
import { noticeHash, noticeShareUrl, sharedNoticeUrl } from '../src/domain/sharing.ts'

const official = 'https://www.pku.edu.cn/admission/2027/notice.htm?from=official'

test('单条资讯分享链接编码官方 URL，并能从哈希完整还原', () => {
  const hash = noticeHash(official)
  assert.match(hash, /^#news\?notice=/)
  assert.equal(sharedNoticeUrl(hash), official)
  assert.equal(sharedNoticeUrl(hash.replace('?notice=', '?q=北京大学&notice=')), official)
})

test('分享地址固定落在资讯页，不受当前栏目、查询串或旧哈希影响', () => {
  const url = noticeShareUrl(official, 'https://gradhub.devnest.top/project?preview=1#teachers?q=北大')
  assert.equal(url.startsWith('https://gradhub.devnest.top/project#news?notice='), true)
  assert.equal(new URL(url).search, '')
  assert.equal(sharedNoticeUrl(new URL(url).hash), official)
  assert.equal(sharedNoticeUrl('#saved?notice=' + encodeURIComponent(official)), '')
})
