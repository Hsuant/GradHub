import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { schools, schoolIds, units, unitIds, unitType, type School } from './domain/catalog'
import { matches } from './domain/platform'
import registry from './data/registry.json'
import networkData from './data/network.json'
import type { Discovery } from '../scripts/discovery'
import { Empty, Link, More, platform, RegionFilter, Seal, Select, type Navigate, type Open } from './shared'
import { provinceOf } from './domain/regions'

const network = networkData as Record<string, Discovery>
const sections = ['院校与研究所', '院系与团队', '重点实验室', '数据来源']
const tags = ['985', '211', '双一流', '中科院']
const entryStats = schoolIds.map(id => platform.stats(id))
const homepageCount = Object.values(network).filter(s => s.home).length
const links = schoolIds.flatMap(id => (network[id]?.links || []).map(link => ({ ...link, id })))
const labels = { skl: '国家重点实验室原名录', ykl: '中科院重点实验室名录' }
const sources = [
  ['985 工程', registry.sources.moe985], ['211 工程', registry.sources.moe211],
  ['第二轮双一流', registry.sources.syl], ['中科院研究单位', registry.sources.cas],
  [labels.skl, registry.sources.skl], [labels.ykl, registry.sources.ykl],
]

const labs = [
  ...unitIds.filter(id => unitType(id) === '实验室').map(id => ({
    name: units[id].name, host: schools[units[id].school].name, url: units[id].url, label: '已收录师资', unit: id,
  })),
  ...links.filter(l => l.kind === '实验室' && !l.failed).map(l => ({
    name: l.label, host: schools[l.id].name, url: l.url, label: '官网发现', unit: null,
  })),
  ...registry.labs.map(l => ({
    name: l.name, host: l.host, url: registry.sources[l.type as keyof typeof labels],
    label: labels[l.type as keyof typeof labels], unit: null,
  })),
].filter((l, i, arr) => arr.findIndex(x => x.name === l.name && x.host === l.host) === i)

function contains(query: string, ...values: string[]) {
  const text = values.join(' ').toLowerCase()
  return query.trim().toLowerCase().split(/\s+/).every(word => text.includes(word))
}

export function Channels({ id }: { id: School }) {
  const info = network[id]
  if (!info) return null
  const entries = info.links.filter(l => !l.failed && (l.active || l.kind !== '招生' || /研究生招生|招生信息|招生简章|推免/.test(l.label)))
    .sort((a, b) => Number(!!b.active) - Number(!!a.active))
  return <section>
    <b>官网栏目 · {info.checked} {info.home ? '检查' : '首页未解析，部分链接可能来自历史记录'}</b>
    <div className="reference-links">{entries.slice(0, 12).map(l => <Link key={l.url} url={l.url}>{l.label}</Link>)}</div>
    {!entries.length && <p>未发现可展示的栏目，请查阅官网。</p>}
  </section>
}

export default function Registry({ query, go, open }: { query: string; go: Navigate; open: Open }) {
  const [section, setSection] = useState(query.includes('实验室') ? 2 : 0)
  const [filter, setFilter] = useState('')
  const [province, setProvince] = useState('')
  const [city, setCity] = useState('')
  const [limit, setLimit] = useState(24)
  const [coverage, setCoverage] = useState('')
  const orgs = entryStats.filter(row => {
    const s = schools[row.id]
    return (!filter || s.tags.includes(filter)) && (!province || provinceOf(s.city) === province) && (!city || s.city === city)
      && (!coverage || (coverage === '首页未解析' ? network[row.id]?.home === false :
        coverage === '有公告' ? row.notices : row.teachers))
      && matches(`org_${row.id}`, query, s.subjects || '')
  })
  const groups = unitIds.filter(id => !id.startsWith('org_') && (!filter || unitType(id) === filter)
    && matches(id, query, platform.intros[id] || ''))
  const found = labs.filter(l => (!filter || l.label === filter) && contains(query, l.name, l.host, l.label))
  const channels = links.filter(l => (filter ? filter === '已接入' ? l.active : filter === '待复查' ? (l.failed || platform.sources[l.url]?.failed) : filter === l.kind : true)
    && contains(query, schools[l.id].name, l.label, l.url))
  const count = [orgs, groups, found, channels][section].length
  return <section>
    <div className="panel">
      <div className="tabs">{sections.map((name, i) =>
        <button key={name} aria-pressed={section === i} onClick={() => {
          setFilter(''); setProvince(''); setCity(''); setCoverage(''); setLimit(24); setSection(i)
        }}>{name}</button>)}</div>
      <div className="filters">
        <Select label={['全部项目', '机构类型', '全部名录', '全部栏目'][section]} value={filter} change={setFilter}
          options={[tags, ['高校', '研究所', '实验室'], ['已收录师资', '官网发现', ...Object.values(labels)],
            ['已接入', '待复查', '招生', '师资', '院系', '科研平台', '实验室']][section]}/>
        {section === 0 && <>
          <RegionFilter province={province} city={city} cities={[...new Set(schoolIds.map(id => schools[id].city))]} change={(p, c) => { setProvince(p); setCity(c) }}/>
          <Select label="收录情况" value={coverage} change={setCoverage} options={['有公告', '有教师', '首页未解析']}/>
        </>}
        <span className="muted">共 {count} 条</span>
      </div>
      {section === 2 && <p className="directory-note">名录按名称和依托单位去重。历史名称、重组情况和招生资格请以依托单位最新公告为准。</p>}
      {section === 3 && <div className="directory-note">
        <p>已核对的名录来源</p>
        <div className="reference-links">{sources.map(([name, url]) => <Link key={url} url={url}>{name}</Link>)}</div>
        <p>上次发现任务解析了 {homepageCount} / {Object.keys(network).length} 个机构首页。下方为自动发现及预置的栏目。“已接入”栏目会自动检查公告或师资名录，其他链接供查阅。</p>
      </div>}
    </div>
    {count === 0 && <Empty>没有匹配记录，请尝试其他关键词或栏目。<button onClick={() => { setFilter(''); setProvince(''); setCity(''); setCoverage(''); go('schools') }}>重置查询</button></Empty>}
    <div className="grid">
      {section === 0 && orgs.slice(0,limit).map(row => {
        const s = schools[row.id]
        return <article className="panel card" key={row.id}>
          <button className="org" onClick={() => open(row.id)}><Seal id={row.id}/><strong>{s.name}</strong></button>
          <div className="org-tags">{s.city}{s.tags.map(tag => <small key={tag}>{tag}</small>)}{network[row.id]?.home === false && <small>首页未解析</small>}</div>
          <p className="clamp">{s.subjects ? '建设学科 · ' + s.subjects : platform.intros[row.faculties.find(id => platform.intros[id])!] || '查看机构主页与官方招生入口'}</p>
          <div className="actions"><span className="muted">{row.notices || '—'} 条公告 · {row.teachers || '—'} 位教师</span><button onClick={() => open(row.id)}>查看详情<ArrowRight size={14}/></button></div>
        </article>
      })}
      {section === 1 && groups.slice(0,limit).map(id => {
        const u = units[id]
        const s = schools[u.school]
        return <article className="panel card" key={id}>
          <button className="org" onClick={() => open(u.school)}><Seal id={u.school}/><strong>{s.name}</strong></button>
          <b>{u.name}</b>
          <p>{platform.intros[id] || '查看机构官网了解院系与研究方向'}</p>
          <div className="actions"><Link url={u.url}>机构官网</Link>
            {platform.teachers.some(t => t.unit === id) && <button onClick={() => go('teachers', s.name + ' ' + u.name)}>查看教师<ArrowRight size={15}/></button>}
          </div>
        </article>
      })}
      {section === 2 && found.slice(0,limit).map(l => <article key={l.name + l.host} className="panel card">
        <small>{l.label}</small><strong>{l.name}</strong><p>{l.host}</p>
        <div className="actions"><Link url={l.url}>查看来源</Link>{l.unit && <button onClick={() => go('teachers', l.name)}>查看教师</button>}</div>
      </article>)}
      {section === 3 && channels.slice(0,limit).map(l => <article key={l.id + l.url} className="panel card">
        <small>{l.kind} · {l.failed || platform.sources[l.url]?.failed ? '待复查' : l.active ? '已接入' : '候选链接'}</small>
        <b>{schools[l.id].name}</b>
        <p>{l.label}</p>
        <div className="actions"><Link url={l.url}>栏目原页</Link><Link url={l.parent}>发现来源</Link></div>
      </article>)}
    </div>
    <More count={count} shown={limit} more={() => setLimit(limit + 24)}/>
  </section>
}
