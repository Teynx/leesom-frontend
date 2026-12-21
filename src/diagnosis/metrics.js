import { initial, months } from '../report/data.js'
import { forecast } from '../simulation/forecast.js'

// 개별 활동의 점수는 트랙에서 집계한다. 원문에 없는 중간 순위와 적합도는 점수로 보간한다.
export function metrics(status) {
  const { score, companies, jobs } = status ?? initial
  const final = months[6]
  const target = score > final.score ? forecast(12) : final
  const from = score > final.score ? final : initial
  const fraction = Math.min(1, (score - from.score) / (target.score - from.score))
  const between = (a, b) => Math.round(a + (b - a) * fraction)
  const completed = status?.tasks.filter(t => t.record) ?? []
  const has = id => completed.some(t => t.id === id)
  const other = Math.min(1, (score - initial.score - (has('contest') ? 6 : 0)) / 11)
  const skills = initial.skills.map((n, i) => {
    const bonus = [0, 0, 0, 15, 0, 10][i]
    return Math.round(n + (has('contest') ? bonus : 0) + (final.skills[i] - n - bonus) * other)
  })
  return { score, companies, jobs, rank: between(from.rank, target.rank), skills,
    fit: from.fit.map((n, i) => between(n, target.fit[i])), completed }
}

export const samplePicks = [
  ['브릿지미디어', '콘텐츠 마케팅', 94],
  ['모먼트랩', '브랜드 기획', 86],
  ['노바커머스', '디지털 마케팅', 75],
]
