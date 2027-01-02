import { useState } from 'react'
import { Check, Clipboard, ExternalLink, LoaderCircle, Sparkles } from 'lucide-react'
import { categories, schools, unitIds, units, type Category } from './domain/catalog'
import { mergeManual, type Manual } from './domain/manual'
import { confirmation, labels, submissionChange, submissionMarkdown, type Submission } from './domain/submission'

const empty: Manual = { notices: [], teachers: [], intros: {}, sources: [], withdraw: [] }
const repository = import.meta.env.VITE_GITHUB_REPO || 'Hsuant/GradHub'
const staticSite = import.meta.env.MODE === 'static'
const orderedUnits = [...unitIds].sort((a, b) =>
  schools[units[a].school].name.localeCompare(schools[units[b].school].name, 'zh-CN') || units[a].name.localeCompare(units[b].name, 'zh-CN'))

interface Fields {
  unit: string
  title: string
  url: string
  category: Category | ''
  published: string
  start: string
  deadline: string
  summary: string
  name: string
  role: string
  research: string
  department: string
}
const initial: Fields = {
  unit: '', title: '', url: '', category: '', published: '', start: '', deadline: '', summary: '',
  name: '', role: '', research: '', department: '',
}

export default function Contribute() {
  const [kind, setKind] = useState<'notice' | 'teacher'>('notice')
  const [fields, setFields] = useState(initial)
  const [confirmed, setConfirmed] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('填写官方资料后，可一键生成 GitHub Issue 草稿。维护者审核并添加 data-approved 标签后自动入库。')
  const set = (key: keyof Fields, value: string) => setFields(old => ({ ...old, [key]: value }))

  function current(): Submission {
    return kind === 'notice'
      ? {
          kind, unit: fields.unit.trim(), title: fields.title.trim(), url: fields.url.trim(),
          category: fields.category, published: fields.published.trim(), start: fields.start.trim(),
          deadline: fields.deadline.trim(), summary: fields.summary.trim(),
        }
      : {
          kind, unit: fields.unit.trim(), name: fields.name.trim(), role: fields.role.trim(),
          research: fields.research.trim(), url: fields.url.trim(), department: fields.department.trim(),
        }
  }

  function validate() {
    if (!confirmed) throw Error(`请先勾选“${confirmation}”`)
    mergeManual(empty, submissionChange(current()))
  }

  function issueUrl() {
    validate()
    const input = current()
    const heading = input.kind === 'notice' ? input.title : input.kind === 'teacher' ? input.name : ''
    const params = new URLSearchParams({
      title: `[数据共建] ${heading.slice(0, 60)}`,
      body: submissionMarkdown(input),
      labels: 'data-submission',
    })
    return `https://github.com/${repository}/issues/new?${params}`
  }

  function openIssue() {
    try {
      const url = issueUrl()
      setMessage('已生成 GitHub Issue，请在弹出的页面确认并提交。')
      window.open(url, '_blank', 'noopener,noreferrer')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '请检查表单')
    }
  }

  async function copyIssue() {
    try {
      const markdown = submissionMarkdown(current())
      validate()
      await navigator.clipboard.writeText(markdown)
      setMessage('提交内容已复制，可粘贴到 GitHub Issue 正文。')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '复制失败')
    }
  }

  async function inspect() {
    setLoading(true)
    setMessage('正在读取官方原文并提取标题、发布日期和截止时间…')
    try {
      const response = await fetch('/api/extract', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: fields.url.trim() }),
      })
      if (!response.headers.get('content-type')?.includes('application/json')) throw Error('原文读取服务暂时不可用')
      const data = await response.json() as { title?: string; published?: string; deadline?: string; category?: Category; sourceUrl?: string; error?: string }
      if (!response.ok) throw Error(data.error || '原文读取失败')
      setFields(old => ({
        ...old,
        title: data.title || old.title,
        url: data.sourceUrl || old.url.trim(),
        published: data.published || old.published,
        deadline: data.deadline || old.deadline,
        category: data.category || old.category,
      }))
      setMessage('已从原文生成草稿。请逐项核对，尤其是日期、类别和单位归属。')
    } catch (error) {
      setMessage((error instanceof Error ? error.message : '原文读取失败') + '。可手动填写，或检查原文链接。')
    } finally {
      setLoading(false)
    }
  }

  return <div className="contribute-layout">
    <section className="panel intake">
      <div className="tabs">
        <button aria-pressed={kind === 'notice'} onClick={() => setKind('notice')}>新增推免公告</button>
        <button aria-pressed={kind === 'teacher'} onClick={() => setKind('teacher')}>新增教师资料</button>
      </div>
      <div className="intake-head">
        <span className="intake-icon"><Sparkles size={21}/></span>
        <div><h2>{kind === 'notice' ? '从官方原文补录公告' : '补录公开教师资料'}</h2>
          <p>只收录公开、可核验的官方信息。请勿填写邮箱、电话、住址等个人联系方式。</p></div>
      </div>
      <div className="intake-form">
        <label>所属单位
          <input list="gradhub-units" value={fields.unit} onChange={e => set('unit', e.target.value)} placeholder="搜索院校、研究所、院系或实验室"/>
          <datalist id="gradhub-units">{orderedUnits.map(id => <option key={id} value={id}>{schools[units[id].school].name} · {units[id].name}</option>)}</datalist>
          <small>{fields.unit && Object.hasOwn(units, fields.unit) ? `${schools[units[fields.unit as keyof typeof units].school].name} · ${units[fields.unit as keyof typeof units].name}` : '输入名称后选择候选项；单位标识形如 org_pku、sysucs'}</small>
        </label>
        {kind === 'notice' ? <>
          <label>{labels.noticeUrl}
            <span className="url-row"><input value={fields.url} onChange={e => set('url', e.target.value)} placeholder="https://…edu.cn/…"/>
              {!staticSite && <button type="button" onClick={inspect} disabled={loading}>{loading ? <LoaderCircle className="spin" size={16}/> : <Sparkles size={16}/>}读取原文</button>}</span>
          </label>
          <label>{labels.noticeTitle}<input value={fields.title} onChange={e => set('title', e.target.value)} placeholder={staticSite ? '请填写官方公告标题' : '可从原文自动提取，也可手动填写'}/></label>
          <div className="intake-pair">
            <label>{labels.category}<select value={fields.category} onChange={e => set('category', e.target.value)}><option value="">请选择</option>{categories.map(c => <option key={c}>{c}</option>)}</select></label>
            <label>{labels.published}<input value={fields.published} onChange={e => set('published', e.target.value)} placeholder="2027-01-01"/></label>
          </div>
          <div className="intake-pair">
            <label>{labels.start}<input value={fields.start} onChange={e => set('start', e.target.value)} placeholder="选填，可精确到时间"/></label>
            <label>{labels.deadline}<input value={fields.deadline} onChange={e => set('deadline', e.target.value)} placeholder="2027-01-10 或 2027-01-10T18:00"/></label>
          </div>
          <label>{labels.summary}<textarea rows={3} value={fields.summary} onChange={e => set('summary', e.target.value)} placeholder="选填：仅概括通知要点，不替代官方原文"/></label>
        </> : <>
          <div className="intake-pair">
            <label>{labels.teacherName}<input value={fields.name} onChange={e => set('name', e.target.value)} placeholder="公开姓名"/></label>
            <label>{labels.teacherRole}<input value={fields.role} onChange={e => set('role', e.target.value)} placeholder="教授、研究员等"/></label>
          </div>
          <label>{labels.teacherUrl}<input value={fields.url} onChange={e => set('url', e.target.value)} placeholder="学校官网的公开师资主页"/></label>
          <label>{labels.research}<textarea rows={3} value={fields.research} onChange={e => set('research', e.target.value)} placeholder="公开研究方向，不包含联系方式"/></label>
          <label>{labels.department}<input value={fields.department} onChange={e => set('department', e.target.value)} placeholder="选填，例如 计算机学院"/></label>
        </>}
        <label className="confirm"><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)}/><span><Check size={13}/></span>{confirmation}</label>
        <p className="intake-message" aria-live="polite">{message}</p>
        <div className="intake-actions">
          <button className="primary" onClick={openIssue}><ExternalLink size={17}/>打开 GitHub 提交</button>
          <button className="copy" onClick={copyIssue}><Clipboard size={16}/>复制提交内容</button>
        </div>
      </div>
    </section>
    <aside className="intake-guide">
      <section className="panel"><h2>如何入库</h2>
        <ol><li>{staticSite ? <><b>手动填写</b><span>请对照官方原文填写资料，静态备用站不支持自动提取。</span></> : <><b>填写或提取</b><span>在 Vercel 部署环境，可先读取官方原文自动预填。</span></>}</li>
          <li><b>核对后提交</b><span>点击后生成预填的 GitHub Issue，原始页面与人工判断都留痕。</span></li>
          <li><b>审核并入库</b><span>维护者确认无误后添加 <code>data-approved</code> 标签；Actions 校验、测试、构建后写入 <code>manual.json</code>。</span></li></ol>
      </section>
      <section className="panel"><h2>也可以直接提 Issue</h2>
        <p>不经过本站表单，也可以在 GitHub 选择“新增推免公告”“新增教师资料”或“补充机构资料”模板。</p>
        <a href={`https://github.com/${repository}/issues/new/choose`} target="_blank" rel="noopener noreferrer">前往 GitHub 表单<ExternalLink size={15}/></a>
      </section>
      <section className="panel privacy"><h2>收录边界</h2><p>公告以官方原文为准。教师资料只保留姓名、职称、公开研究方向和官方主页，不采集私人联系方式。</p></section>
    </aside>
  </div>
}
