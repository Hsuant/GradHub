import type { Unit } from '../src/domain/catalog.ts'

export interface Feed {
  unit: Unit
  url: string
  rows: string
}

export const feeds: Feed[] = [
  { unit: 'pke', url: 'https://econ.pku.edu.cn/jxxm/zsxxfb_20211202144549787517/', rows: '.sub-list01 li' },
  { unit: 'bit', url: 'https://soe.bit.edu.cn/rcpy/xsybs/tzgg1/index.htm', rows: '.block-list160 li' },
  { unit: 'swufe', url: 'https://lawschool.swufe.edu.cn/zsxx.htm', rows: '.list li' },
  { unit: 'bao', url: 'https://www.bao.ac.cn/jypy/jy/zs/', rows: '.comp-text-list-06 li' },
  { unit: 'sioc', url: 'https://www.sioc.ac.cn/yjsb/zsyjsb/xlytm/', rows: '.list-news li' },
  { unit: 'fudan', url: 'https://cs.fudan.edu.cn/24753/list.htm', rows: 'li.news' },
  { unit: 'nju', url: 'https://cs.nju.edu.cn/1702/list.htm', rows: 'li.news' },
  { unit: 'bza', url: 'https://www.bza.edu.cn/admissions', rows: '#__NUXT_DATA__' },
  { unit: 'astro', url: 'https://astro.tsinghua.edu.cn/tzgg.htm', rows: '.lt16 li' },
  { unit: 'env', url: 'https://env.ustc.edu.cn/9571/list.htm', rows: 'li.news' },
  { unit: 'ucs', url: 'https://cs.ustc.edu.cn/20160/list.htm', rows: 'li.news' },
  { unit: 'pkcs', url: 'https://cs.pku.edu.cn/zsxx/yjszs.htm', rows: '.list20 li' },
  { unit: 'sdcs', url: 'https://www.cs.sdu.edu.cn/yjsjy.htm', rows: '.dqlb li' },
  { unit: 'hncs', url: 'https://csee.hnu.edu.cn/zsjy/sszs.htm', rows: '.content-list li' },
  { unit: 'ict', url: 'https://www.ict.ac.cn/yjsjy/zsxx/sszs/', rows: '.list-tab li' },
  { unit: 'iscas', url: 'https://www.iscas.ac.cn/yjsjy/zsxx/', rows: '.info-list li' },
]

export const directories: Feed[] = [
  { unit: 'bit', url: 'https://soe.bit.edu.cn/szdw/zrjs/apyszm/index.htm', rows: '.gpTextArea a.gpArticleTitle' },
  { unit: 'fire', url: 'https://www.sklfs.ustc.edu.cn/yjdw2/list.htm', rows: 'a[href*="c12630"]' },
  { unit: 'pke', url: 'https://econ.pku.edu.cn/szdw/zzjs/index.htm', rows: 'a:has(.sub-person)' },
  { unit: 'swufe', url: 'https://lawschool.swufe.edu.cn/szll/zzjs.htm', rows: '.people-item' },
  { unit: 'bao', url: 'https://www.bao.ac.cn/jypy/ds/bsds/', rows: 'a.yjy-list' },
  { unit: 'sioc', url: 'https://www.sioc.ac.cn/team/yjy/', rows: 'tr:has(td.col-md-4)' },
  { unit: 'nju', url: 'https://cs.nju.edu.cn/2639/list.htm', rows: '.Article_Title' },
  { unit: 'astro', url: 'https://astro.tsinghua.edu.cn/jzry/js.htm', rows: '.lt12 li' },
  { unit: 'sdcs', url: 'https://www.cs.sdu.edu.cn/szdw1/js.htm', rows: '.table tr' },
  { unit: 'sdcs', url: 'https://www.cs.sdu.edu.cn/szdw1/fjs.htm', rows: '.table tr' },
  { unit: 'hncs', url: 'https://csee.hnu.edu.cn/jg/syjs', rows: 'tr' },
  { unit: 'env', url: 'https://env.ustc.edu.cn/9574/list.htm', rows: 'tr' },
  { unit: 'iscas', url: 'https://www.iscas.ac.cn/yjsjy/dsxx/', rows: 'tr' },
  { unit: 'sklp', url: 'https://sklp.ict.ac.cn/gysys/yjdw/yjy/', rows: 'a.name' },
  { unit: 'bza', url: 'https://www.bza.edu.cn/faculty', rows: '#__NUXT_DATA__' },
]

export const introductions: Unit[] = [
  'astro', 'pkcs', 'env', 'sdcs', 'hncs', 'ict', 'sklp', 'iscas', 'bza', 'fudan', 'nju',
  'pke', 'bit', 'swufe', 'sioc', 'fire',
]
