export const levels = ['적극 지원 추천', '지원 가능', '도전 가능', '성장 후 추천']
export const level = fit => levels[fit >= 90 ? 0 : fit >= 80 ? 1 : fit >= 70 ? 2 : 3]
export const filters = { job: '직무', region: '지역', size: '기업 규모', industry: '산업' }
export const tags = [['GA4','데이터 분석','광고 운영'], ['브랜딩','기획','시장 조사'], ['고객 분석','서비스 기획'], ['콘텐츠','SNS','기획']]
export const requirements = [
  ['마케팅 프로젝트', 40, [0,1,2,3]], ['데이터 분석', 45, [0,1,2,3]],
  ['어학 역량', 65, [0,1,2]], ['콘텐츠 기획', 70, [1,2,3]], ['디자인 도구', 60, [0,3]],
]
export function demand(selected, score) {
  return requirements.map(([skill, start, groups]) => {
    const ratio = Math.round(selected.filter(c => groups.includes(c.group)).length * 100 / selected.length) || 0
    const current = Math.min(100, start + Math.round((score - 68) * (start < 50 ? 2.4 : 1)))
    const priority = ratio === 100 && current < 70 ? '매우 높음' : ratio >= 75 ? '높음' : ratio >= 50 ? '보통' : '낮음'
    return { skill, ratio, current, priority }
  }).sort((a,b) => b.ratio - a.ratio)
}

export function projectedFit(company, frame) {
  if (company.index >= 0) return frame.fit[company.index]
  const delta = (company.end - company.start) * (frame.score - 68) / 17
  return Math.min(99, company.start + Math.round(delta))
}

export function matches(c, filters, keyword, job) {
  const text = [c.name, c.job, job, ...c.focus, ...tags[c.group]].join('').toLowerCase().replaceAll(' ', '')
  return text.includes(keyword.toLowerCase().replaceAll(' ', '')) &&
    Object.entries(filters).every(([key, value]) => !value || (key === 'level' ? level(c.fit) : c[key]) === value)
}
