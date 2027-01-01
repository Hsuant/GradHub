import registry from '../data/registry.json' with { type: 'json' }

const featured = {
  bit: { name: '北京理工大学', short: '北理', city: '北京', color: '#177252', url: 'https://www.bit.edu.cn/' },
  swufe: { name: '西南财经大学', short: '西财', city: '成都', color: '#2b5a9c', url: 'https://www.swufe.edu.cn/' },
  bao: { name: '中国科学院国家天文台', short: '天文台', city: '北京', color: '#3254ad', url: 'https://www.bao.ac.cn/' },
  sioc: { name: '中国科学院上海有机化学研究所', short: '有机所', city: '上海', color: '#1765a2', url: 'https://www.sioc.ac.cn/' },
  fudan: { name: '复旦大学', short: '复旦', city: '上海', color: '#164591', url: 'https://www.fudan.edu.cn/' },
  nju: { name: '南京大学', short: '南大', city: '南京', color: '#7034a0', url: 'https://www.nju.edu.cn/' },
  thu: { name: '清华大学', short: '清华', city: '北京', color: '#853d99', url: 'https://www.tsinghua.edu.cn/' },
  pku: { name: '北京大学', short: '北大', city: '北京', color: '#a92337', url: 'https://www.pku.edu.cn/' },
  ustc: { name: '中国科学技术大学', short: '科大', city: '合肥', color: '#1561aa', url: 'https://www.ustc.edu.cn/' },
  sdu: { name: '山东大学', short: '山大', city: '青岛', color: '#a32239', url: 'https://www.sdu.edu.cn/' },
  hnu: { name: '湖南大学', short: '湖大', city: '长沙', color: '#aa3641', url: 'https://www.hnu.edu.cn/' },
  sysu: { name: '中山大学', short: '中大', city: '广州', color: '#19774d', url: 'https://www.sysu.edu.cn/' },
  ict: { name: '中国科学院计算技术研究所', short: '计算所', city: '北京', color: '#1765a2', url: 'https://www.ict.ac.cn/' },
  iscas: { name: '中国科学院软件研究所', short: '软件所', city: '北京', color: '#1f589c', url: 'https://www.iscas.ac.cn/' },
  bza: { name: '北京中关村学院', short: '中关村', city: '北京', color: '#375bdd', url: 'https://www.bza.edu.cn/' },
}

export type School = keyof typeof featured | keyof typeof registry.orgs
interface Institution {
  name: string; city: string; url: string; short: string; color: string
  tags: string[]; subjects?: string; alias?: string
}

export const schools = Object.fromEntries(Object.entries({ ...registry.orgs, bza: { ...featured.bza, tags: [] } }).map(([id, org]) => {
  const known = featured[id as keyof typeof featured]
  return [id, { ...org, url: org.url, short: known?.short || org.name.replace(/^中国科学院/, '').slice(0, 2), color: known?.color || '#2c5b9e' }]
})) as Record<School, Institution>
export const schoolIds = Object.keys(schools) as School[]

const departments = {
  fire: { school: 'ustc', name: '火灾安全全国重点实验室', url: 'https://www.sklfs.ustc.edu.cn/5903/list.htm' },
  pke: { school: 'pku', name: '经济学院', url: 'https://econ.pku.edu.cn/xygk/xyjj/index.htm' },
  bit: { school: 'bit', name: '经济学院', url: 'https://soe.bit.edu.cn/xygk/xyjj/index.htm' },
  swufe: { school: 'swufe', name: '法学院', url: 'https://lawschool.swufe.edu.cn/xygk/xyjj.htm' },
  bao: { school: 'bao', name: '国家天文台', url: 'https://www.bao.ac.cn/ndw/dwjj/' },
  sioc: { school: 'sioc', name: '上海有机化学研究所', url: 'https://www.sioc.ac.cn/about/jgjj/' },
  fudan: { school: 'fudan', name: '计算与智能创新学院', url: 'https://cs.fudan.edu.cn/xyjj/list.htm' },
  nju: { school: 'nju', name: '计算机学院', url: 'https://cs.nju.edu.cn/1674/list.htm' },
  astro: { school: 'thu', name: '天文系', url: 'https://astro.tsinghua.edu.cn/gywm/twxjj.htm' },
  thcs: { school: 'thu', name: '计算机科学与技术系', url: 'https://www.cs.tsinghua.edu.cn/' },
  pkcs: { school: 'pku', name: '计算机学院', url: 'https://cs.pku.edu.cn/gywm/gk.htm' },
  env: { school: 'ustc', name: '环境科学与光电技术学院', url: 'https://env.ustc.edu.cn/9584/list.htm' },
  ucs: { school: 'ustc', name: '计算机科学与技术学院', url: 'https://cs.ustc.edu.cn/' },
  sdcs: { school: 'sdu', name: '计算机科学与技术学院', url: 'https://www.cs.sdu.edu.cn/gyxy/xyjj.htm' },
  hncs: { school: 'hnu', name: '计算机学院', url: 'https://csee.hnu.edu.cn/xygk/xyjj.htm' },
  sysucs: { school: 'sysu', name: '计算机学院', url: 'https://cse.sysu.edu.cn/about/introduction' },
  ict: { school: 'ict', name: '计算技术研究所', url: 'https://www.ict.ac.cn/jssgk/jssjj/' },
  sklp: { school: 'ict', name: '处理器芯片全国重点实验室', url: 'https://sklp.ict.ac.cn/gysys/sysjj/' },
  iscas: { school: 'iscas', name: '软件研究所', url: 'https://www.iscas.ac.cn/yjsgk/bsjj/202212/t20221228_8173714.html' },
  bza: { school: 'bza', name: '北京中关村学院', url: 'https://www.bza.edu.cn/about' },
} as const satisfies Record<string, { school: School; name: string; url: string }>

export type Unit = keyof typeof departments | `org_${School}`
export const units = {
  ...Object.fromEntries(schoolIds.map(school => ['org_' + school, {
    school, name: schools[school].tags.includes('中科院') ? '全所' : '全校', url: schools[school].url,
  }])),
  ...departments,
} as Record<Unit, { school: School; name: string; url: string }>
export const unitIds = Object.keys(units) as Unit[]
export const unitType = (id: Unit) => units[id].name.endsWith('实验室')
  ? '实验室' : schools[units[id].school].tags.includes('中科院') ? '研究所' : '高校'
export const categories = ['夏令营', '预推免', '冬令营', '推免招生', '科研训练'] as const
export type Category = typeof categories[number]

export interface Notice {
  unit: Unit
  title: string
  url: string
  category: Category
  published: string
  source?: string
  checked?: string
  detailPending?: boolean
  reviewDate?: boolean
  relatedUrls?: string[]
  manual?: boolean
  start?: string
  deadline?: string
  summary?: string
}
export interface Teacher {
  unit: Unit
  name: string
  role: string
  research: string
  department?: string
  url: string
}
export interface Snapshot {
  notices: Notice[]
  teachers: Teacher[]
  intros: Partial<Record<Unit, string>>
  sources: Record<string, { date: string; count: number; failed?: boolean; profiles?: string }>
}
