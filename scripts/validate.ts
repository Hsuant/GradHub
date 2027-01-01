import { units, type Snapshot } from '../src/domain/catalog.ts'
import { validDate } from '../src/domain/manual.ts'

function httpsUrl(value: string) {
  if (!URL.canParse(value)) return false
  const url = new URL(value)
  return url.protocol === 'https:' && !url.username && !url.password
}

/**
 * 自动快照写入磁盘前的最后一道校验。与离线数据测试使用同一组不变量，
 * 失败记录单独隔离，不让一条脏数据阻断整轮有效更新。
 */
export function sanitizeSnapshot(snapshot: Snapshot) {
  const rejected: string[] = []
  const notices = []
  const noticeUrls = new Set<string>()
  for (const notice of snapshot.notices) {
    const problem =
      !Object.hasOwn(units, notice.unit) ? '未知单位'
        : !httpsUrl(notice.url) ? '非官方 HTTPS 地址'
          : !validDate(notice.published) ? '发布日期无效'
            : notice.start !== undefined && !validDate(notice.start, true) ? '开始时间无效'
              : notice.deadline !== undefined && !validDate(notice.deadline, true) ? '截止时间无效'
                : notice.deadline !== undefined && notice.deadline < (notice.start || notice.published) ? '截止时间早于开始或发布日期'
                  : noticeUrls.has(notice.url) ? '原文链接重复' : undefined
    if (problem) {
      rejected.push(`公告 ${notice.url}：${problem}`)
      continue
    }
    noticeUrls.add(notice.url)
    notices.push(notice)
  }

  const teachers = []
  const teacherKeys = new Set<string>()
  for (const teacher of snapshot.teachers) {
    const key = [teacher.unit, teacher.url, teacher.name].join('/')
    const problem =
      !Object.hasOwn(units, teacher.unit) ? '未知单位'
        : !httpsUrl(teacher.url) ? '非官方 HTTPS 地址'
          : /邮箱|电子邮件|联系方式|@|\d{8}|联系电话/.test(teacher.name + teacher.role + teacher.research + (teacher.department || '')) ? '包含联系方式'
            : teacherKeys.has(key) ? '教师记录重复' : undefined
    if (problem) {
      rejected.push(`教师 ${teacher.unit}/${teacher.name}：${problem}`)
      continue
    }
    teacherKeys.add(key)
    teachers.push(teacher)
  }
  return { notices, teachers, rejected }
}
