import { surveySteps } from '../profile/survey.js'
import { college } from '../profile/directory.js'
import { schoolInfo } from '../profile/schools.js'
import { defaultPlan } from '../simulation/forecast.js'

export const year = new Date().getFullYear()
export const signupSteps = (p, quick) => [
  ...(!quick ? ['job', ...surveySteps(p.answers).map(q => q.key)] : []), 'name','basic','degree',
  ...(p.degree === '검정고시' ? [] : ['school','graduation']),
  ...(college(p.degree) ? ['grade'] : []),
  'goal','salary','account',
]

export function signupProfile(p, quick) {
  const university = college(p.degree)
  const exam = p.degree === '검정고시'
  const school = p.school?.trim()
  return {
    ...defaultPlan, name:p.name.trim(), birthYear:+p.birthYear, age:year - p.birthYear,
    region:p.region, email:p.email.trim(), job:quick?.job ?? p.answers.job.trim(),
    degree:p.degree, school:exam ? '검정고시' : (university && schoolInfo(school)?.name || school),
    graduation:exam ? '졸업' : p.graduation, major:university ? p.major.trim() : '',
    grade:university && p.grade !== '' ? +p.grade : null, scale:university ? +p.scale : 4.5,
    industry:p.industry, size:p.size, salary:p.salary, skills:quick?.skills ?? [],
    certificates:[], languages:[], experiences:[],
  }
}
