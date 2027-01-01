import { lazy, Suspense, useState } from 'react'
import { Check, MapPin } from 'lucide-react'
import { schools, schoolIds, units, unitIds, type School } from './domain/catalog'
import { matches } from './domain/platform'
import { Empty, Link, More, platform, Seal, Select, type Navigate, type Open } from './shared'

const Registry = lazy(() => import('./Registry'))
const Channels = lazy(() => import('./Registry').then(m => ({ default: m.Channels })))

export function Directory({ staff, ...props }: { staff: boolean; query: string; go: Navigate; open: Open }) {
  if (staff) return <Teachers query={props.query} go={props.go}/>
  return <Suspense fallback={<p>正在读取院校名录…</p>}><Registry {...props}/></Suspense>
}

function Teachers({ query, go }: { query: string; go: Navigate }) {
  const [school, setSchool] = useState('')
  const [unit, setUnit] = useState('')
  const available = new Set(platform.teachers.map(t => t.unit))
  const [limit, setLimit] = useState(24)
  const ids = unitIds.filter(id => available.has(id) && (!school || schools[units[id].school].name === school))
  const teachers = platform.teachers.filter(t => ids.includes(t.unit) && (!unit || units[t.unit].name === unit)
    && matches(t.unit, query, t.name, t.role, t.research, t.department || ''))
  const count = teachers.length
  return <section>
    <div className="filters panel">
      <Select label="全部院校" value={school} options={schoolIds.filter(id => platform.teachers.some(t => units[t.unit].school === id)).map(k => schools[k].name)} change={v => {setSchool(v); setUnit('')}}/>
      <Select label="全部院系与机构" value={unit} options={[...new Set(ids.map(id => units[id].name))]} change={setUnit}/>
      <span className="muted">共 {count} 位教师</span>
    </div>
    {count === 0 && <Empty>未找到匹配记录<button onClick={() => { setSchool(''); setUnit(''); go('teachers') }}>清除筛选</button></Empty>}
    <div className="grid">
      {teachers.slice(0, limit).map(t => <article className="panel card" key={t.url + t.name + t.unit}>
        <h2>{t.name}<small>{t.role}</small></h2>
        <span>{schools[units[t.unit].school].name} · {t.department || units[t.unit].name}</span>
        <p>{t.research || '研究方向请查阅官网'}</p>
        <Link url={t.url}>查看师资来源</Link>
      </article>)}
    </div>
    <More count={count} shown={limit} more={() => setLimit(limit + 24)}/>
  </section>
}

export function Ranking({ open }: { open: Open }) {
  const [metric, setMetric] = useState<'notices' | 'teachers'>('notices')
  const [selected, setSelected] = useState<School[]>([])
  const rows = platform.rank(metric)
  const chosen = selected.map(id => platform.stats(id))
  function toggle(id: School) {
    setSelected(selected.includes(id) ? selected.filter(x => x !== id) : [...selected, id])
  }
  return <section className="panel ranking">
      <div className="tabs">
        <button aria-pressed={metric === 'notices'} onClick={() => { setMetric('notices'); setSelected([]) }}>公告数量</button>
        <button aria-pressed={metric === 'teachers'} onClick={() => { setMetric('teachers'); setSelected([]) }}>教师数量</button>
      </div>
      <p className="muted">按本站收录数量排序，同数并列。各校覆盖范围不同，排名仅反映收录情况。选择 2 至 3 家机构后，对比表会出现在榜单上方。</p>
    {chosen.length >= 2 && <section className="panel compare">
      <h2>院校对比</h2>
      <table><thead><tr><th>对比项</th>{chosen.map(r => <th key={r.id}>{schools[r.id].name}</th>)}</tr></thead>
        <tbody>{([
          ['所在城市', r => schools[r.id].city],
          ['建设项目', r => schools[r.id].tags.join('、') || '暂无'],
          ['建设学科', r => schools[r.id].subjects || '暂无'],
          ['收录机构', r => r.faculties.map(u => units[u].name).join('、')],
          ['收录教师', r => r.teachers + ' 位'],
          ['收录公告', r => r.notices + ' 条'],
          ['活动类型', r => [...new Set(r.related.map(n => n.category))].join('、')],
          ['最近发布', r => r.related[0]?.published ?? '暂无'],
        ] as [string, (r: typeof chosen[number]) => string][]).map(([name, value]) =>
          <tr key={name}><th>{name}</th>{chosen.map(r => <td key={r.id}>{value(r)}</td>)}</tr>)}</tbody>
      </table>
    </section>}
      {rows.map(r => <div className="rank-row" key={r.id}>
        <b className={'place place' + r.rank}>{r.rank}</b>
        <button className="org" onClick={() => open(r.id)}><Seal id={r.id}/>{schools[r.id].name}</button>
        <span className="bar"><span style={{width: r[metric] / rows[0][metric] * 100 + '%'}}/></span>
        <strong>{r[metric]}</strong>
        <button className="choose" aria-pressed={selected.includes(r.id)} disabled={selected.length === 3 && !selected.includes(r.id)} onClick={() => toggle(r.id)}>
          {selected.includes(r.id) ? <><Check size={14}/>已选</> : '加入对比'}</button>
      </div>)}
    </section>
}

export function SchoolDetails({ id, go }: { id: School; go: Navigate }) {
  const org = schools[id]
  const { faculties, teachers, notices } = platform.stats(id)
  return <>
    <h2 id="modal-title"><Seal id={id}/>{org.name}</h2>
    <div className="meta"><span><MapPin/>{org.city}</span><span>{teachers} 位教师</span><span>{notices} 条公告</span></div>
    <div className="org-tags">{org.tags.map(t => <small key={t}>{t}</small>)}</div>
    {org.subjects && <section><b>第二轮双一流建设学科</b><p>{org.subjects}</p></section>}
    {faculties.filter(u => !u.startsWith('org_') || platform.intros[u]).map(u => <section key={u}><Link url={units[u].url}>{units[u].name}</Link><p>{platform.intros[u]}</p></section>)}
    <Suspense fallback={null}><Channels id={id}/></Suspense>
    <div className="actions"><Link url={org.url}>官网</Link>{teachers > 0 && <button onClick={() => go('teachers', org.name)}>查看教师</button>}{notices > 0 && <button onClick={() => go('news', org.name)}>查看公告</button>}</div>
  </>
}
