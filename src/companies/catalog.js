import { companies, initial, months } from '../report/data.js'
import { metrics, samplePicks } from '../diagnosis/metrics.js'
import { newCompanies } from '../track/activities.js'

export const favorites = companies.map(([name]) => name)
const roles = ['퍼포먼스 마케팅', '브랜드 마케팅', '플랫폼 마케팅', '콘텐츠 기획']
const strengths = [
  ['광고 전략', '데이터 분석', '광고 캠페인 기획'], ['브랜드 기획', '시장 조사', '소비자 설문'],
  ['사용자 분석', '서비스 기획', '데이터 분석'], ['콘텐츠 기획', '협업', 'SNS 운영'],
]
const base = [...samplePicks, ...companies.map(([name], i) => [name, roles[i], initial.fit[i]]),
  ['리프마켓','브랜드 기획',74], ['보담스토어','디지털 마케팅',72], ['에이콘기획','광고 기획',71],
  ['소담콘텐츠','콘텐츠 기획',70], ['시드플랜','플랫폼 마케팅',70]]
export const jobOptions = [...new Set(base.map(([, job]) => job))]
const counts = [2, 3, 1, 2, 1, 1, 1, 1, 1, 1, 2, 2]
const industries = ['콘텐츠 제작','소비재 브랜드','전자상거래','디지털 광고','IT 플랫폼']
const addedNames = Object.values(newCompanies).flat().map(([name]) => name)
const sizes = ['중소기업','중견기업','스타트업','중견기업','대기업']

export function catalog(status) {
  const current = metrics(status)
  function item([name, job, start], i, count) {
    const index = favorites.indexOf(name)
    const group = index >= 0 ? index : [3, 1, 0, 2][i % 4]
    const industry = companies[index]?.[1] ?? industries[i % industries.length]
    const focus = strengths[group]
    const fit = current.fit[index] ?? Math.min(99, start + Math.round((current.score - 68) / 2))
    return { name, job, start, fit, index, group, industry, focus, isNew: i >= base.length,
      strategy: companies[index]?.[2] ?? `${job} 업무에 ${focus.join(', ')} 경험을 어떻게 활용할지 소개하세요.`,
      end: months[6].fit[index] ?? Math.min(start + 9, 99),
      region: ['서울', '서울', '경기', '서울', '인천', '부산'][i % 6], size: sizes[i % 5],
      jobs: Array.from({ length: count }, (_, j) => ({
        title: j ? ['마케팅 운영 인턴', '콘텐츠 에디터 채용'][j - 1] :
          '신입 ' + (index === 0 ? '퍼포먼스 마케터' : job) + ' 채용',
        deadline: 12 + j * 2, type: j === 1 ? '인턴' : '정규직',
      })),
    }
  }
  const list = base.map((row, i) => item(row, i, counts[i]))
  for (const task of current.completed) {
    if (status.score !== status.combined.score && !task.required) continue
    newCompanies[task.id].forEach(([name, role], i) => {
      const company = item([name, role, 71 + i * 2], base.length + addedNames.indexOf(name), i < task.activity.jobs - task.activity.companies ? 2 : 1)
      list.push({ ...company, activity: task.id })
    })
  }
  return list
}
