import { quickReport } from './quick.js'

// 이력에 적힌 근거를 항목별로 합산한다. 개인 신상과 학벌, 희망 연봉은 평가하지 않는다.
export function profileReport(p) {
  if (p.quick) return quickReport(p.quick)
  const activities = p.experiences
  const results = activities.filter(e => e.achievement?.trim())
  const tools = activities.filter(e => e.tools?.trim())
  const credentials = [...p.languages, ...p.certificates].map(item => item.name.trim()).filter(Boolean)
  const skills = [...new Set(p.skills.map(s => s.trim()).filter(Boolean))]
  const items = [
    {
      label: '활동 경험', max: 25, points: Math.min(25, activities.length * 15),
      detail: activities.map(e => [e.name, e.role].join(' · ')).join(', ') || '등록한 활동이 없어요.',
      tip: '직접 맡은 역할이 다른 활동을 한 건 더 기록해 보세요.',
    },
    {
      label: '성과 기록', max: 20, points: activities.length ? Math.round(20 * results.length / activities.length) : 0,
      detail: `활동 ${activities.length}건 중 ${results.length}건에 성과를 적었어요.`,
      tip: '활동 전과 비교해 무엇이 달라졌는지 주요 성과에 적어 보세요.',
    },
    {
      label: '기술 활용', max: 20, points: Math.min(10, skills.length * 5) + (tools.length ? 10 : 0),
      detail: `보유 기술 ${skills.length}개 · 사용 도구를 적은 활동 ${tools.length}건`,
      tip: tools.length ? '활동에 쓴 기술을 보유 기술에 추가해 보세요.' : '활동에 어떤 도구를 썼는지 기록해 보세요.',
    },
    {
      label: '어학·자격', max: 10, points: Math.min(10, new Set(credentials).size * 5),
      detail: credentials.join(', ') || '등록한 어학 성적과 자격증이 없어요.',
      tip: '공고의 우대 조건에 해당하는 어학 성적이나 자격증이 있다면 추가해 보세요.',
    },
    {
      label: '작업물', max: 10, points: p.portfolio?.trim() || p.attachment ? 10 : 0,
      detail: p.portfolio?.trim() || p.attachment ? '포트폴리오를 등록했어요.' : '등록한 포트폴리오가 없어요.',
      tip: '직접 만든 작업물을 볼 수 있는 링크를 프로필에 넣어 보세요.',
    },
    {
      label: '지원 목표', max: 15, points: [p.job, p.industry, p.size].filter(v => v?.trim()).length * 5,
      detail: [p.job, p.industry, p.size].filter(Boolean).join(' · '),
      tip: '희망 직무와 산업, 기업 규모를 정해 보세요.',
    },
  ]
  const score = items.reduce((sum, item) => sum + item.points, 0)
  const priorities = items.filter(item => item.points < item.max)
    .sort((a,b) => (b.max - b.points) - (a.max - a.points))
  return { score, items, priorities }
}
