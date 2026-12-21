import { isQuick } from '../diagnosis/quick.js'
import { defaultPlan } from '../simulation/forecast.js'
import { sample } from './sample.js'

export const blankProfile = {
  ...Object.fromEntries(Object.keys(sample).map(k => [k, Array.isArray(sample[k]) ? [] : ''])),
  ...defaultPlan, scale: 4.5,
}
export const labels = ['기본 정보', '학력 및 스펙', '활동 경험', '목표 설정']
export const experienceTypes = ['공모전','대외활동','인턴','프로젝트','동아리','아르바이트','봉사활동','기타']

export function completion(p) {
  const filled = (...keys) => keys.every(k => String(p[k] ?? '').trim())
  return [
    filled('name','region') && p.age > 0 && p.age <= 120 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(p.email),
    filled('school','major','graduation','grade') && p.grade >= 0 && +p.grade <= +p.scale &&
      p.languages.every(l => l.name.trim() && l.score.trim()) && p.certificates.every(c => c.name.trim() && c.date),
    p.experiences.length > 0,
    filled('scale','job','industry','size','salary','budget') && Number.isInteger(p.period) && p.period >= 1 && p.period <= 12
      && Number.isInteger(p.hours) && p.hours >= 1 && p.hours <= 40 && Number.isInteger(p.budget)
      && p.budget >= 0 && p.budget <= 2000000 && p.salary > 0,
  ]
}

export const isProfile = p => p && (p.quick === undefined || isQuick(p.quick)) && ['languages','certificates','experiences','skills'].every(k => Array.isArray(p[k])) &&
  ['name','school','major','job','email'].every(k => typeof p[k] === 'string') &&
  p.experiences.every(e => e && ['name','role','start','end','summary'].every(k => typeof e[k] === 'string')) &&
  p.skills.every(s => typeof s === 'string') && p.languages.every(l => typeof l?.name === 'string' && typeof l.score === 'string') &&
  p.certificates.every(c => typeof c?.name === 'string' && typeof c.date === 'string')
export const identity = p => [p.name, p.job.split(' / ')[0]].filter(Boolean).join(' · ')
