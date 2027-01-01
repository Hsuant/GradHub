import { useState } from 'react'
import { ArrowDownWideNarrow, Building2, CalendarClock, CalendarDays, ChevronRight, Clock3, Flame, MapPin, Trophy } from 'lucide-react'
import { categories, schoolIds, schools, units, type Notice } from './domain/catalog'
import { daysLeft, matches, status } from './domain/platform'
import { Empty, Favorite, More, platform, RegionFilter, Seal, Select, type Navigate, type Open, type Saved } from './shared'
import { provinceOf } from './domain/regions'

export function Tag({ item }: { item: Notice }) {
  return <span className={'tag cat' + categories.indexOf(item.category)}>{item.category}</span>
}

function Sidebar({ now, open, go }: { now: string; open: Open; go: Navigate }) {
  const [all, setAll] = useState(false)
  const dated = platform.notices.filter(n => n.deadline && ['报名中', '未开始'].includes(status(n, now)))
    .sort((a, b) => a.deadline!.localeCompare(b.deadline!))
  return <aside>
    <section className="panel deadlines">
      <h2><CalendarClock size={20}/>即将截止{dated.length > 3 && <button onClick={() => setAll(!all)}>{all ? '收起' : '全部'}</button>}</h2>
      {!dated.length && <p className="muted">暂无已确认的后续截止日期</p>}
      {dated.slice(0, all ? undefined : 3).map(n => {
        const d = n.deadline!
        const left = daysLeft(d, now)
        const unit = units[n.unit]
        const school = schools[unit.school]
        return <button key={n.url} className="due" onClick={() => open(n)}>
          <span className="datebox"><b>{Number(d.slice(5, 7))}月</b><strong>{d.slice(8, 10)}</strong></span>
          <span className="due-text"><b>{school.name}</b><small>{unit.name === school.name ? n.category : unit.name}</small></span>
          <span className={left <= 3 ? 'urgent' : ''}>{left === 0 ? '今天截止' : '剩 ' + left + ' 天'}</span>
        </button>
      })}
    </section>
    <section className="panel board">
      <h2><Trophy size={20}/>院校公告榜<button onClick={() => go('rank')}>完整榜单<ChevronRight size={14}/></button></h2>
      {platform.rank('notices').slice(0, 5).map((row, i) =>
        <button key={row.id} onClick={() => open(row.id)} className="board-row">
          <b className={'place place' + row.rank}>{row.rank}</b>
          <span>{schools[row.id].name}</span>
          {i === 0 && <Flame size={15} color="#fb7743"/>}
          <small>{row.notices} 条</small>
        </button>)}
    </section>
  </aside>
}

export function News({ query, favorites, saved, open, now, go }: {
  query: string; favorites: boolean; saved: Saved; open: Open; now: string; go: Navigate
}) {
  const [tab, setTab] = useState('全部')
  const [province, setProvince] = useState('')
  const [city, setCity] = useState('')
  const [school, setSchool] = useState('')
  const [phase, setPhase] = useState('')
  const [sort, setSort] = useState(false)
  const [limit, setLimit] = useState(12)
  const covered = new Set(platform.notices.map(n => units[n.unit].school))
  const available = schoolIds.filter(id => covered.has(id)).map(id => schools[id])
  const rows = platform.notices.filter(n => {
    const org = schools[units[n.unit].school]
    return (!favorites || (saved.urls.includes(n.url) || n.relatedUrls?.some(u => saved.urls.includes(u)))) && (tab === '全部' || n.category === tab)
      && (!province || province === provinceOf(org.city)) && (!city || city === org.city) && (!school || school === org.name)
      && (!phase || status(n, now) === phase) && matches(n.unit, query, n.title, n.category, n.summary || '')
  })
  if (sort) {
    const order = (item: Notice) => !item.deadline ? 'z' : (status(item, now) === '已截止' ? 'y' : '') + item.deadline
    rows.sort((a, b) => order(a).localeCompare(order(b)))
  }
  return <div className="layout">
    <section className="panel feed">
      <div className="tabs">
        {['全部', ...categories].map(c => <button key={c} aria-pressed={tab === c} onClick={() => setTab(c)}>{c}</button>)}
      </div>
      <div className="filters">
        <RegionFilter province={province} city={city} cities={[...new Set(available.map(s => s.city))]} change={(p, c) => { setProvince(p); setCity(c); setSchool('') }}/>
        <Select label="全部院校" value={school} options={available.filter(s => (!province || provinceOf(s.city) === province) && (!city || s.city === city)).map(s => s.name)} change={setSchool}/>
        <Select label="报名状态" value={phase} options={['报名中', '未开始', '已截止', '查看原文']} change={setPhase}/>
        <button className="sort" onClick={() => setSort(!sort)}><ArrowDownWideNarrow size={16}/>{sort ? '截止优先' : '最新发布'}</button>
      </div>
      {rows.slice(0, limit).map(n => {
        const unit = units[n.unit]
        const org = schools[unit.school]
        const state = status(n, now)
        return <article key={n.url} className="news-row">
          <button className="article" onClick={() => open(n)}>
            <Seal id={unit.school}/>
            <span className="content">
              <span className="headline"><Tag item={n}/><b>{n.title}</b></span>
              <span className="meta">
                <span><Building2/>{org.name}</span>
                <span><MapPin/>{org.city}</span>
                <span><CalendarDays/>{n.published} 发布</span>
                {n.deadline && state !== '查看原文' && <span className={state === '报名中' ? 'active-date' : ''}><Clock3/>{n.deadline.slice(0, 10)} 截止</span>}
              </span>
            </span>
          </button>
          <div className="row-action"><Favorite url={n.relatedUrls?.find(u => saved.urls.includes(u)) || n.url} saved={saved}/><small className={state === '报名中' ? 'live' : ''}>{state}</small></div>
        </article>
      })}
      {!rows.length && <Empty>{favorites && !saved.urls.length ? '点击公告旁的星标，即可保存到这台设备。' : '没有匹配的公告。'}
        <button onClick={() => {setProvince(''); setCity(''); setSchool(''); setTab('全部'); setPhase(''); go('news')}}>查看全部公告</button>
      </Empty>}
      <More count={rows.length} shown={limit} more={() => setLimit(limit + 12)}/>
    </section>
    <Sidebar now={now} open={open} go={go}/>
  </div>
}
