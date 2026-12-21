import { college } from './directory.js'
import { isQuick } from '../diagnosis/quick.js'
import { defaultPlan } from '../simulation/forecast.js'
import { sample } from './sample.js'

export const blankProfile = {
  ...Object.fromEntries(Object.keys(sample).map(k => [k, Array.isArray(sample[k]) ? [] : ''])),
  ...defaultPlan, scale: 4.5,
}
export const labels = ['기본 정보', '학력 및 스펙', '활동 경험', '목표 설정']
export const experienceTypes = ['공모전','대외활동','인턴','프로젝트','동아리','아르바이트','봉사활동','기타']

// Keep step progress and the first invalid field in agreement.
export function profileIssues(p) {
  const missing = key => !String(p[key] ?? '').trim()
  const range = (key,min,max) => !Number.isInteger(p[key]) || p[key] < min || p[key] > max
  const repeat = (key, other) => {
    const i = p[key].findIndex(row => !row.name.trim() || !row[other]?.trim())
    if (i !== -1) return key + i + (p[key][i].name.trim() ? other : 'name')
  }
  return [
    (missing('name') && 'name') || (p.birthYear != null
      ? (!(p.birthYear < new Date().getFullYear() && p.birthYear >= new Date().getFullYear()-120) && 'birthYear')
      : (!(p.age > 0 && p.age <= 120) && 'age')) ||
      (missing('region') && 'region') || (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(p.email) && 'email'),
    (college(p.degree) ? ['school','major','graduation'] : ['school','graduation']).find(missing) ||
      (!(p.degree && p.grade === null) && (missing('grade') || !(p.grade >= 0 && +p.grade <= +p.scale)) && 'grade') ||
      repeat('languages','score') || repeat('certificates','date'),
    !p.experiences.length && 'experiences',
    ['scale','job','industry','size'].find(missing) || (p.salary !== null && !(p.salary > 0) && 'salary') ||
      (range('period',1,12) && 'period') || (range('hours',1,40) && 'hours') ||
      (range('budget',0,2000000) && 'budget'),
  ]
}

export function completion(p) {
  return profileIssues(p).map(issue => !issue)
}

export const isProfile = p => p && (p.quick === undefined || isQuick(p.quick)) && ['languages','certificates','experiences','skills'].every(k => Array.isArray(p[k])) &&
  ['name','school','major','job','email'].every(k => typeof p[k] === 'string') &&
  p.experiences.every(e => e && ['name','role','start','end','summary'].every(k => typeof e[k] === 'string')) &&
  p.skills.every(s => typeof s === 'string') && p.languages.every(l => typeof l?.name === 'string' && typeof l.score === 'string') &&
  p.certificates.every(c => typeof c?.name === 'string' && typeof c.date === 'string')
export const identity = p => [p.name, p.job.split(' / ')[0]].filter(Boolean).join(' · ')
