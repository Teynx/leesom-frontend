import { credentials, experienceLabels, outcomeLabels, portfolioLabels, proofLabel } from '../diagnosis/quick.js'

const none = '해당 없음'
export const initial = { job: '', skills: [], credentials: [] }

export function responses(answers) {
  return { ...answers, skills: answers.skills.filter(s => s !== none),
    credentials: answers.credentials.filter(s => s !== none) }
}

export const questions = [
  { key: 'experience', label: '직무 경험', title: '직무 관련 경험이 몇 개 있나요?', options: experienceLabels },
  { key: 'outcome', label: '성과 기록', title: '성과를 설명할 수 있는 경험은 몇 개인가요?', options: outcomeLabels },
  { key: 'skills', label: '기술 활용', title: '어떤 기술과 도구를 다룰 수 있나요?', multiple: true },
  { key: 'credentials', label: '어학·자격', title: '어학 성적이나 자격증이 있나요?', options: credentials, multiple: true },
  { key: 'portfolio', label: '포트폴리오', title: '포트폴리오를 제출할 수 있나요?', options: portfolioLabels },
]

const withoutOutcome = questions.filter(q => q.key !== 'outcome')

export const surveySteps = answers => answers.experience === 0 ? withoutOutcome : questions

export function answerPatch(answers, key, value) {
  const patch = { [key]: value }
  if (key === 'experience' && value !== answers.experience) patch.outcome = value ? undefined : 0
  if (key === 'job' && value !== answers.job) Object.assign(patch, { skills:[], portfolio:undefined })
  return patch
}

export function questionFor(step, job) {
  return step?.key === 'portfolio' && proofLabel(job) === '경험 증빙'
    ? { ...step, title:'실습 기록이나 업무 결과를 보여 줄 자료가 있나요?' }
    : step
}
