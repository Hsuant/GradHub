import { setTimeout as sleep } from 'node:timers/promises'
import robotsParser from 'robots-parser'
import { extractText } from 'unpdf'
import { parseHtml, sameSite } from './parse.ts'

const agent = 'GradHubBot'

export class SiteReader {
  private rules?: ReturnType<typeof robotsParser>
  private nextRequest = 0
  private readonly origin: string

  private readonly discovery: boolean

  constructor(origin: string, discovery = false) {
    this.discovery = discovery
    this.origin = origin
  }

  private async request(url: string) {
    for (let attempt = 0; ; attempt++) {
      if (this.nextRequest - Date.now() > 60000) throw Error('遵守站点限流，本轮暂停')
      await sleep(Math.max(0, this.nextRequest - Date.now()))
      this.nextRequest = Date.now() + Math.max(900, (this.rules?.getCrawlDelay(agent) || 0) * 1000)
      try {
        const response = await fetch(url, {
          headers: { 'User-Agent': agent + '/1.0' }, redirect: 'manual', signal: AbortSignal.timeout(this.discovery ? 7500 : 15000),
        })
        if (this.discovery || (response.status !== 429 && response.status < 500) || attempt === 2) return response
        await response.body?.cancel()
        const retry = response.headers.get('retry-after') || '0'
        const delay = Number.isFinite(Number(retry)) ? Number(retry) * 1000 : Date.parse(retry) - Date.now()
        this.nextRequest = Math.max(this.nextRequest, Date.now() + (delay || 0))
        await sleep(1500 * 2 ** attempt)
      } catch (error) {
        if (this.discovery || attempt === 2) throw error
        await sleep(1500 * 2 ** attempt)
      }
    }
  }

  private async download(url: string) {
    if (!this.rules) {
      const robots = this.origin + '/robots.txt'
      const res = await this.request(robots)
      if (!res.ok && res.status !== 404) throw Error('robots.txt HTTP ' + res.status)
      this.rules = robotsParser(robots, res.ok ? await res.text() : '')
    }
    for (let i = 0; i < 4; i++) {
      if (!sameSite(url, this.origin) || this.rules.isAllowed(url, agent) === false) throw Error('来源范围或 robots.txt 不允许')
      const response = await this.request(url)
      const to = sameSite(response.headers.get('location') ?? undefined, url)
      if (response.status >= 300 && response.status < 400 && to) {
        url = to
        continue
      }
      if (!response.ok) throw Error('HTTP ' + response.status)
      if (Number(response.headers.get('content-length')) > 12000000) throw Error('文件超过 12 MB')
      const chunks: Uint8Array[] = []
      let size = 0
      for await (const chunk of response.body!) {
        size += chunk.length
        if (size > 12000000) throw Error('文件超过 12 MB')
        chunks.push(chunk)
      }
      return new Uint8Array(Buffer.concat(chunks))
    }
    throw Error('重定向次数超限')
  }

  async page(url: string) {
    const bytes = await this.download(url)
    const header = new TextDecoder().decode(bytes.slice(0, 1024))
    return parseHtml(new TextDecoder(/charset=["']?gb/i.test(header) ? 'gb18030' : 'utf-8').decode(bytes))
  }

  async article(url: string) {
    if (/\.pdf$/i.test(new URL(url).pathname)) {
      return (await extractText(await this.download(url), { mergePages: true })).text
    }
    const $ = await this.page(url)
    $('script,style').remove()
    const attachment = sameSite($('[pdfsrc]').first().attr('pdfsrc'), url)
    const body = $('.wp_articlecontent, .v_news_content, .trs_editor_view, .tp-importword-centent-body').first().text() || $('body').text()
    const heading = $('title,h1,h2').slice(0, 5).text()
    if (!attachment) return heading + '\n' + body
    const pdf = await extractText(await this.download(attachment), { mergePages: true })
    return heading + '\n' + body + '\n' + pdf.text
  }
}
