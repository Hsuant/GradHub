import { useEffect, useRef, type ReactNode } from 'react'
import { ArrowUpRight, ChevronDown, X, Star } from 'lucide-react'
import data from './data/snapshot.json'
import { schools, type School, type Notice, type Snapshot } from './domain/catalog'
import { Platform } from './domain/platform'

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

export function Link({ url, children }: { url: string; children: ReactNode }) {
  return <a href={url} target="_blank" rel="noopener noreferrer">{children}<ArrowUpRight size={15}/></a>
}

export function Favorite({ saved, url }: { saved: Saved; url: string }) {
  const active = saved.urls.includes(url)
  return <button className={'favorite' + (active ? ' marked' : '')} aria-label={active ? '取消收藏' : '收藏公告'} aria-pressed={active} onClick={() => saved.toggle(url)}>
    <Star size={20} fill={active ? 'currentColor' : 'none'}/>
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
