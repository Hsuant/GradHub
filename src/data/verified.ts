import type { Notice, Teacher } from '../domain/catalog.ts'

// 人工核对的补充资料与自动快照分开维护，官网链接也是去重依据。
export const teachers: Teacher[] = [
  { unit: 'fudan', name: '张奇', role: '教授、博导', research: '自然语言处理、信息检索、数据密集型计算', url: 'https://cs.fudan.edu.cn/zq_40316/list.htm' },
  { unit: 'thcs', name: '唐杰', role: '教授', research: '社交网络、数据挖掘、机器学习、知识图谱', url: 'https://www.cs.tsinghua.edu.cn/info/1111/3486.htm' },
  { unit: 'thcs', name: '刘知远', role: '教授', research: '知识图谱、语义计算、社会计算', url: 'https://www.cs.tsinghua.edu.cn/info/1121/7037.htm' },
  { unit: 'pkcs', name: '王亦洲', role: '教授', research: '计算机视觉、统计建模与计算、认知计算', url: 'https://cs.pku.edu.cn/info/1089/1774.htm' },
  { unit: 'pkcs', name: '施柏鑫', role: '长聘副教授、研究员', research: '计算摄像学、计算机视觉', url: 'https://cs.pku.edu.cn/info/1089/1812.htm' },
  { unit: 'pkcs', name: '穗志方', role: '教授', research: '自然语言处理、文本挖掘', url: 'https://cs.pku.edu.cn/info/1078/1672.htm' },
  { unit: 'ucs', name: '汪炀', role: '教授、博导', research: '数据挖掘、开放机器学习、科学智能、城市计算', url: 'https://cs.ustc.edu.cn/2020/0906/c23235a460136/page.htm' },
  { unit: 'sysucs', name: '陈川', role: '副教授', research: '联邦学习、大模型可靠性、机器学习鲁棒性', url: 'https://cse.sysu.edu.cn/teacher/ChenChuan' },
  { unit: 'sysucs', name: '王甲海', role: '教授', research: '智能优化、机器学习', url: 'https://cse.sysu.edu.cn/teacher/WangJiahai' },
]

export const notices: Notice[] = [
  { unit: 'sysucs', title: '中山大学计算机学院关于接收2027年优秀应届本科毕业生推荐免试攻读研究生报名通知', category: '推免招生', published: '2026-07-15', deadline: '2026-08-12T23:59', url: 'https://cse.sysu.edu.cn/article/3587' },
  { unit: 'sysucs', title: '计算机学院2026年夏令营活动通知', category: '夏令营', published: '2026-06-12', deadline: '2026-06-28', summary: '截止日期适用于线下直博申请。线上宣讲的报名方式请查看原文。', url: 'https://cse.sysu.edu.cn/article/3565' },
]

export const details: Record<string, Partial<Notice>> = {
  'https://www.bza.edu.cn/detail/23frsm0mhud3z8hjjaiw1gxukrmd5rp7': { start: '2026-12-14T12:00', deadline: '2027-01-04T14:00', summary: '主要面向共建高校的 2027 级普博、硕转博、直博及其他在读博士生。要求具备 AI 或交叉专业基础，1 月 18 日至 22 日开营。' },
  'https://astro.tsinghua.edu.cn/info/1089/2319.htm': { deadline: '2026-12-30T09:00', summary: '面向全国大三学生，特别优秀的大二学生也可申请。由天文系教师指导，最多填报 3 个志愿。' },
  'https://env.ustc.edu.cn/2026/1208/c9571a762000/page.htm': { start: '2026-12-07', deadline: '2027-01-11', summary: '面向预计 2028 年毕业的相关专业本科生。计划 1 月下旬在合肥进行约一周的科研实践，提供食宿。' },
  'https://env.ustc.edu.cn/2026/0902/c9571a751849/page.htm': { deadline: '2026-09-10' },
  'https://env.ustc.edu.cn/2026/0703/c9571a746160/page.htm': { deadline: '2026-07-30' },
  'https://www.cs.sdu.edu.cn/info/1068/6891.htm': { start: '2026-09-01T09:00', deadline: '2026-09-11T17:00' },
  'https://www.cs.sdu.edu.cn/info/1068/6855.htm': { start: '2026-06-29', deadline: '2026-07-08' },
  'https://cs.pku.edu.cn/info/1051/5810.htm': { start: '2026-06-01', deadline: '2026-06-15T17:00' },
  'https://www.ict.ac.cn/yjsjy/zsxx/sszs/202608/t20260828_8266523.html': { deadline: '2026-09-02' },
  'https://www.ict.ac.cn/yjsjy/zsxx/sszs/202607/t20260702_8237097.html': { deadline: '2026-07-15T14:00' },
  'https://www.iscas.ac.cn/yjsjy/zsxx/202607/t20260716_8250354.html': { deadline: '2026-06-22' },
}
