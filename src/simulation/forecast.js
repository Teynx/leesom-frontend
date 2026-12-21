import { initial, months } from '../report/data.js'

export const recommended = 6
export const weeklyHours = [5, 10, 15, 20, 25, 30]
export const budgets = [200000, 300000, 400000, 500000, 600000, 800000, 1000000]
export const defaultPlan = { period: recommended, hours: 15, budget: 500000 }

export const periodLabel = period => period ? `${period}개월` : '현재'
export const won = amount => `${amount.toLocaleString('ko-KR')}원`

// 예측용 계획과 리포트의 실제 월별 기록은 구분한다. 비용 단위는 원.
const anchors = [
  { period: 0, ...initial, toeic: 720, cost: 0 },
  { period: 3, score: 76, rank: 30, companies: 24, jobs: 36, fit: [74, 68, 83, 72], toeic: 800, cost: 180000 },
  { period: 6, ...months[6], toeic: 850, cost: 420000 },
  { period: 12, score: 92, rank: 8, companies: 82, jobs: 124, fit: [95, 91, 96, 93], toeic: 900, cost: 780000 },
]

export const milestones = anchors.map(point => point.period)
export function comparisonPeriods(period) {
  return milestones.includes(period) ? milestones : [...milestones, period].sort((a, b) => a - b)
}

// 월별 필수 활동 ID. 공모전·자격증·인턴 횟수는 일정이 있는 달에만 증가한다.
export const roadmap = [
  { title: '기초 역량 강화', tasks: ['toeicCourse', 'basics'] },
  { title: '어학 및 실전 준비', tasks: ['toeic'] },
  { title: '프로젝트 경험 확보', tasks: ['contest', 'marketingCert'], contests: 1, certificates: 1 },
  { title: '직무 전문성 강화', tasks: ['analyticsCert'], certificates: 1 },
  { title: '실무 경험 확보', tasks: ['intern', 'conversion'], internships: 1 },
  { title: '지원 준비', tasks: ['portfolio'], contests: 1 },
  { title: '고객 분석', tasks: ['segment'] },
  { title: '데이터 활용', tasks: ['dataCert'], certificates: 1 },
  { title: '브랜드 전략', tasks: ['strategy'], contests: 1 },
  { title: '캠페인 기획', tasks: ['campaign'] },
  { title: '어학 보완', tasks: ['retest'] },
  { title: '최종 지원 준비', tasks: ['documents'], optional: 'extraIntern' },
]

export function forecast(period) {
  const end = anchors.find(point => point.period >= period)
  const start = anchors.findLast(point => point.period < period) ?? end
  const ratio = (period - start.period) / (end.period - start.period || 1)
  const between = (a, b) => Math.round(a + (b - a) * ratio)
  const value = key => between(start[key], end[key])
  const schedule = roadmap.slice(0, period)
  const count = key => schedule.reduce((sum, month) => sum + (month[key] ?? 0), 0)
  return {
    period, score: value('score'), rank: value('rank'), companies: value('companies'),
    jobs: value('jobs'), toeic: value('toeic'), cost: value('cost'),
    fit: start.fit.map((before, i) => between(before, end.fit[i])),
    contests: count('contests'), certificates: count('certificates'),
    internships: period === 12 ? '1~2' : count('internships'),
  }
}
