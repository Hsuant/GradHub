import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowUpRight, Check, ChevronDown, X, Star, MapPin, Share2 } from 'lucide-react'
import data from './data/snapshot.json'
import { schools, units, type School, type Notice, type Snapshot } from './domain/catalog'
import { Platform } from './domain/platform'
import { citiesIn, provinceOf, provinceOrder } from './domain/regions'
import { noticeShareUrl } from './domain/sharing'

export const platform = new Platform(data as Snapshot)
export type Navigate = (page: string, query?: string) => void
export type Saved = { urls: string[]; toggle: (url: string) => void }
export type Open = (item: Notice | School | 'sources') => void

export function Seal({ id }: { id: School }) {
  const { short, color } = schools[id]
  return <svg className="seal" viewBox="0 0 52 52" aria-hidden="true" style={{ color }}>
    <g stroke="currentColor" fill="none">
      <circle cx="26" cy="26" r="24" strokeWidth="1.6"/>
      <circle cx="26" cy="26" r="20.8" strokeDasharray="1 1.4" strokeWidth="2"/>
      <circle cx="26" cy="26" r="18.7"/>
    </g>
    <path fill="currentColor" d="M26 10l1.1 2.3 2.7.4-1.9 1.8.4 2.6-2.3-1.2-2.3 1.2.4-2.6-1.9-1.8 2.7-.4zM18 36q8-2 8 2 0-4 8-2v3q-4-1-8 1-4-2-8-1Z"/>
    <text x="26" y="31.5" textAnchor="middle" fontWeight="bold" fontSize={short.length === 2 ? 15 : 11} fontFamily="KaiTi,STKaiti,serif" fill="currentColor">{short}</text>
  </svg>
}

export function Select({ label, value, options, change }: {
  label: string; value: string; options: readonly string[]; change: (s: string) => void
}) {
  return <label className="select">
    <select aria-label={label} value={value} onChange={e => change(e.target.value)}>
      <option value="">{label}</option>
      {options.map(x => <option key={x}>{x}</option>)}
    </select><ChevronDown size={14}/>
  </label>
}

/** 两级地区选择：先选省份，再在弹层中选择该省的具体城市。 */
export function RegionFilter({ province, city, cities, change }: {
  province: string
  city: string
  cities: string[]
  change: (province: string, city: string) => void
}) {
  const [open, setOpen] = useState(false)
  const provinces = [...new Set(cities.map(provinceOf).filter((p): p is NonNullable<typeof p> => !!p))]
    .sort((a, b) => provinceOrderIndex(a) - provinceOrderIndex(b))
  const provinceCities = citiesIn(province).filter(name => cities.includes(name))
  return <>
    <Select label="全部省份" value={province} options={provinces} change={next => {
      change(next, '')
      setOpen(!!next)
    }}/>
    {province && <button type="button" className="city-trigger" aria-haspopup="dialog" onClick={() => setOpen(true)}>
      <MapPin size={14}/>{city || '选择城市'}<ChevronDown size={14}/>
    </button>}
    {open && <Modal close={() => setOpen(false)}>
      <h2 id="modal-title"><MapPin size={20}/>{province} · 选择城市</h2>
      <p className="region-hint">先选择省份，再选择具体城市；也可以查看全省院校。</p>
      <div className="city-grid">
        <button aria-pressed={!city} onClick={() => { change(province, ''); setOpen(false) }}><b>全省</b><small>{provinceCities.length} 个相关城市可选</small></button>
        {provinceCities.map(name => <button key={name} aria-pressed={city === name} onClick={() => { change(province, name); setOpen(false) }}>
          <b>{name}</b><small>{name === '北京' || name === '天津' || name === '上海' || name === '重庆' ? '直辖市' : province + '城市'}</small>
        </button>)}
      </div>
    </Modal>}
  </>
}

function provinceOrderIndex(province: string) {
  const index = provinceOrder.indexOf(province as typeof provinceOrder[number])
  return index < 0 ? Number.MAX_SAFE_INTEGER : index
}

export function Link({ url, children }: { url: string; children: ReactNode }) {
  return <a href={url} target="_blank" rel="noopener noreferrer">{children}<ArrowUpRight size={15}/></a>
}

export function Favorite({ saved, url }: { saved: Saved; url: string }) {
  const active = saved.urls.includes(url)
  return <button className={'favorite' + (active ? ' marked' : '')} aria-label={active ? '取消收藏' : '收藏公告'} aria-pressed={active} onClick={() => saved.toggle(url)}>
    <Star size={20} fill={active ? 'currentColor' : 'none'}/>
  </button>
}

export function ShareNotice({ notice }: { notice: Notice }) {
  const [state, setState] = useState<'idle' | 'shared' | 'copied'>('idle')
  async function share() {
    const url = noticeShareUrl(notice.url)
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: notice.title,
          text: `${notice.title}｜${schools[units[notice.unit].school].name} · ${notice.category}`,
          url,
        })
        setState('shared')
        return
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      setState('copied')
    } catch {
      window.prompt('复制这条资讯的分享链接', url)
    }
  }
  return <button type="button" className={'share-notice' + (state !== 'idle' ? ' done' : '')} onClick={share}>
    {state === 'idle' ? <Share2 size={17}/> : <Check size={17}/>}
    {state === 'idle' ? '分享资讯' : state === 'shared' ? '已分享' : '链接已复制'}
  </button>
}

export function Modal({ children, close }: { children: ReactNode; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  return <dialog ref={ref} onCancel={close} aria-labelledby="modal-title" onClick={e => e.target === ref.current && close()}>
    <div className="modal-body"><button className="close" aria-label="关闭" onClick={close}><X size={20}/></button>{children}</div>
  </dialog>
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>
}

export function More({ count, shown, more }: { count: number; shown: number; more: () => void }) {
  return shown < count && <button className="more" onClick={more}>加载更多（{shown} / {count}）<ChevronDown size={15}/></button>
}
