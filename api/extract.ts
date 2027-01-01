import { originalDraft } from '../scripts/parse.ts'
import { SiteReader } from '../scripts/http.ts'

interface Request {
  method?: string
  body?: unknown
}
interface Response {
  setHeader(name: string, value: string): void
  status(code: number): Response
  json(value: unknown): void
}

function requestUrl(body: unknown) {
  let value = body
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value)
    } catch {
      throw Error('请求内容不是有效 JSON')
    }
  }
  const raw = value && typeof value === 'object' && 'url' in value ? (value as { url?: unknown }).url : undefined
  if (typeof raw !== 'string' || raw.length > 2048) throw Error('请填写官方原文链接')
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    throw Error('链接格式无效')
  }
  url.hash = ''
  if (url.protocol !== 'https:' || url.username || url.password || url.port ||
      !/\.(edu|ac|cas)\.cn$/.test(url.hostname)) throw Error('仅支持高校、研究所或实验室的官方 HTTPS 原文')
  return url.href
}

/** 仅在 Vercel 函数环境运行；浏览器把用户提供的官方链接交给服务端做同源抓取与解析。 */
export default async function handler(req: Request, res: Response) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') return res.status(405).json({ error: '仅支持 POST' })
  try {
    const url = requestUrl(req.body)
    const $ = await new SiteReader(new URL(url).origin).page(url)
    const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' })
    return res.status(200).json({ ...originalDraft($, today), sourceUrl: url })
  } catch (error) {
    const message = error instanceof Error ? error.message : '原文读取失败'
    return res.status(422).json({ error: /robots|来源范围|文件超过|HTTP \d{3}|fetch|timeout|abort/i.test(message) ? '原文暂时无法读取，请稍后重试或手动填写' : message })
  }
}
