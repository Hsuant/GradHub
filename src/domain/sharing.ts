/** 生成可回链到单条资讯的站内哈希。原始 URL 作为查询值编码，不拼接 HTML。 */
export function noticeHash(url: string) {
  return '#news?' + new URLSearchParams({ notice: url })
}

export function noticeShareUrl(url: string, base = location.href) {
  const shared = new URL(base)
  shared.search = ''
  shared.hash = noticeHash(url).slice(1)
  return shared.href
}

export function sharedNoticeUrl(hash: string) {
  const [page, params = ''] = hash.replace(/^#/, '').split('?')
  return page === 'news' ? new URLSearchParams(params).get('notice') || '' : ''
}
