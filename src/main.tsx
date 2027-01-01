import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowRight, RefreshCw, Search, Star, X } from 'lucide-react'
import { schools, units, type Notice, type School } from './domain/catalog'
import { beijingTime, status } from './domain/platform'
import { sharedNoticeUrl } from './domain/sharing'
import { Favorite, Link, Modal, platform, ShareNotice } from './shared'
import { News, Tag } from './News'
import { Directory, Ranking, SchoolDetails } from './Directory'
import Contribute from './Contribute'
import './style.css'

const nav = { news: '推免资讯', schools: '院校机构', teachers: '导师库', rank: '对比排名', contribute: '数据共建', saved: '我的收藏' }
const dates = Object.values(platform.sources).map(s => s.date).sort()

function route() {
  const [key, params] = location.hash.slice(1).split('?')
  const search = new URLSearchParams(params)
  return {
    page: Object.hasOwn(nav, key) ? key as keyof typeof nav : 'news' as const,
    query: search.get('q') || '',
    notice: sharedNoticeUrl(location.hash),
  }
}

function sharedNotice(url: string) {
  if (!url) return null
  return platform.notices.find(n => n.url === url || n.relatedUrls?.includes(url)) || null
}

function App() {
  const [{ page, query, notice: shared }, setRoute] = useState(route)
  const [text, setText] = useState(query)
  const [item, setItem] = useState<School | Notice | 'sources' | null>(() => sharedNotice(shared))
  const [now, setNow] = useState(beijingTime)
  const [urls, setUrls] = useState<string[]>(() => JSON.parse(localStorage.getItem('saved') || '[]'))
  const saved = { urls, toggle(url: string) {
    const next = urls.includes(url) ? urls.filter(x => x !== url) : [...urls, url]
    setUrls(next)
    localStorage.setItem('saved', JSON.stringify(next))
  }}
  useEffect(() => {
    function update() {
      setRoute(route())
      setText(route().query)
      setItem(sharedNotice(route().notice))
      window.scrollTo(0, 0)
    }
    const timer = setInterval(() => setNow(beijingTime()), 30000)
    window.addEventListener('hashchange', update)
    return () => { clearInterval(timer); window.removeEventListener('hashchange', update) }
  }, [])
  function go(key: string, q = '') {
    setItem(null)
    setText(q)
    location.hash = key + (q ? '?q=' + encodeURIComponent(q) : '')
  }
  function closeModal() {
    setItem(null)
    if (!route().notice) return
    const params = new URLSearchParams()
    if (query) params.set('q', query)
    const suffix = params.size ? '?' + params : ''
    history.replaceState(null, '', location.pathname + location.search + '#' + page + suffix)
    setRoute(route())
  }
  return <>
    <header><div className="wrap top">
      <a className="brand" href="#news"><img width="38" src={`${import.meta.env.BASE_URL}logo.svg`} alt=""/>GradHub</a>
      <nav>{Object.entries(nav).filter(([id]) => id !== 'saved').map(([id, label]) =>
        <a href={'#' + id} aria-current={page === id ? 'page' : undefined} key={id}>{label}</a>)}</nav>
      <a className="saved" href="#saved" aria-current={page === 'saved' ? 'page' : undefined}><Star size={18}/>我的收藏{urls.length > 0 && <b>{urls.length}</b>}</a>
    </div></header>
    <div className={'hero' + (page === 'news' ? '' : ' compact')}>
      <div className="wrap hero-inner">
        <div className="copy">
          <h1>{page === 'news' ? '保研推免信息平台' : nav[page]}</h1>
          {page === 'news' && <p>一站查询高校、科研院所与实验室的推免动态</p>}
          {page !== 'rank' && page !== 'contribute' && <form role="search" onSubmit={e => { e.preventDefault(); go(page, text.trim()) }}>
            <Search size={21}/><input type="search" aria-label="搜索" value={text} onChange={e => setText(e.target.value)}
              placeholder={page === 'teachers' ? '搜索教师姓名、院校、研究方向' : page === 'schools' ? '搜索院校、研究所、实验室' : '搜索院校、院系、推免公告关键词'}/>
            {(text || query) && <button type="button" aria-label="清空搜索" onClick={() => go(page)}><X size={18}/></button>}
            <button className="primary">搜索</button>
          </form>}
        </div>
      </div>
    </div>
    <main className="wrap" key={page}>
      {(page === 'news' || page === 'saved') && <News query={query} favorites={page === 'saved'} saved={saved} open={setItem} now={now} go={go}/>}
      {(page === 'schools' || page === 'teachers') && <Directory query={query} staff={page === 'teachers'} open={setItem} go={go}/>}
      {page === 'rank' && <Ranking open={setItem}/>}
      {page === 'contribute' && <Contribute/>}
    </main>
    <footer className="wrap"><span>GradHub　·　报名条件与时间请以院校官网为准</span>
      <button onClick={() => setItem('sources')}><RefreshCw size={14}/>最近同步 {dates.at(-1)}<ArrowRight size={14}/></button>
    </footer>
    {item && <Modal close={closeModal}>
      {item === 'sources' ? <>
        <h2 id="modal-title">数据来源与同步情况</h2>
        <p>以下为各入口最近成功同步日期及快照条目数。同一公告可能来自多个栏目。共收录 {platform.notices.length} 条公告、{platform.teachers.length} 位教师，含人工补录。图标为站内简称标识。</p>
        {Object.entries(platform.sources).map(([url, s]) => <div className="source" key={url}><Link url={url}>{new URL(url).hostname}</Link>{s.failed ? '同步失败 · ' : ''}{s.date || '尚未成功'} · {s.count} 条</div>)}
      </> : typeof item === 'string' ? <SchoolDetails id={item} go={go}/> : <>
        <Tag item={item}/>
        <h2 id="modal-title">{item.title}</h2>
        <p>{schools[units[item.unit].school].name} · {units[item.unit].name}</p>
        <dl>
          <dt>发布日期</dt><dd>{item.published}</dd>
          {item.start && <><dt>开始报名</dt><dd>{item.start.replace('T', ' ')}</dd></>}
          <dt>报名截止</dt><dd>{item.deadline?.replace('T', ' ') || '请以官网通知为准'} {item.deadline && '（北京时间）'}</dd>
          <dt>当前状态</dt><dd>{status(item, now)}</dd>
        </dl>
        {item.manual && <p>此条信息由维护者手动核对。</p>}
        {item.source && <p><Link url={item.source}>查看发布栏目</Link> · 最近成功检查 {platform.sources[item.source]?.date || '未知'}</p>}
        {item.relatedUrls?.map((url,i) => <p key={url}><Link url={url}>其他官方出处 {i+1}</Link></p>)}
        {item.checked && <p>正文核对日期 {item.checked}{item.deadline && status(item, now) === '查看原文' && ' · 请确认最新截止时间'}</p>}
        {item.detailPending && <p>本次未能同步正文，请核对官网最新要求。</p>}
        <p>{item.summary || '申请资格、材料清单和具体安排请查看官方原文。'}</p>
        <div className="actions"><ShareNotice notice={item}/><Favorite saved={saved} url={item.relatedUrls?.find(u => saved.urls.includes(u)) || item.url}/><Link url={item.url}>查看官方原文</Link></div>
      </>}
    </Modal>}
  </>
}

createRoot(document.getElementById('root')!).render(<App/>)
