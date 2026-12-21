// 간편 진단은 입력한 개수만 보관한다. 활동명, 자격증, 작업물은 상세 프로필에서 받는다.
export const experienceLabels = ['아직 없어요', '1개', '2~3개', '4개 이상']
export const outcomeLabels = ['아직 없어요', '1개', '2개 이상']
export const credentials = ['어학 성적', '직무 관련 자격증']
export const portfolioLabels = ['아직 없어요', '준비 중이에요', '바로 제출할 수 있어요']

export function skillsFor(job) {
  if (/개발|엔지니어|프로그래|백엔드|프론트/.test(job)) return ['Git', 'JavaScript', 'Python', 'Java', 'SQL', '클라우드']
  if (/디자인|디자이너|UI|UX/i.test(job)) return ['Figma', 'Photoshop', 'Illustrator', '프로토타이핑', '사용자 조사', '디자인 시스템']
  if (/데이터|퍼포먼스|분석/.test(job)) return ['SQL', 'Excel', 'Python', 'GA4', 'Tableau', 'A/B 테스트']
  if (/콘텐츠|SNS/i.test(job)) return ['SNS 운영', '카피라이팅', 'Photoshop', 'Figma', '영상 편집', 'GA4']
  if (/마케팅|기획|광고|브랜드/.test(job)) return ['시장 조사', '광고 운영', 'GA4', 'Excel', '콘텐츠 기획', 'Figma']
  return ['Excel', 'PowerPoint', '자료 조사', '문서 작성', '데이터 분석', '프로젝트 관리']
}

function validChoices(values, choices) {
  return Array.isArray(values) && new Set(values).size === values.length && values.every(v => choices.includes(v))
}

export function isQuick(q) {
  return typeof q?.job === 'string' && !!q.job.trim() &&
    Number.isInteger(q.experience) && !!experienceLabels[q.experience] &&
    Number.isInteger(q.outcome) && !!outcomeLabels[q.outcome] && q.outcome <= q.experience &&
    validChoices(q.skills, skillsFor(q.job)) && validChoices(q.credentials, credentials) &&
    Number.isInteger(q.portfolio) && !!portfolioLabels[q.portfolio]
}

export function quickReport(q, report) {
  const items = [
    { label: '직무 경험', max: 25, points: [0, 10, 20, 25][q.experience],
      detail: '관련 경험 ' + (q.experience ? experienceLabels[q.experience] : '없음'),
      tip: q.experience ? '맡은 역할이 달랐던 프로젝트를 한 건 더 정리해 보세요.' : '관심 공고의 주요 업무 한 가지를 골라 작은 프로젝트로 시작해 보세요.' },
    { label: '성과 기록', max: 20, points: q.outcome * 10,
      detail: q.outcome ? '성과를 설명할 수 있는 경험 ' + outcomeLabels[q.outcome] : '정리한 성과 없음',
      tip: '직접 맡은 일로 무엇이 달라졌는지 전후를 비교해 한 줄로 적어 보세요.' },
    { label: '기술 활용', max: 25, points: Math.min(5, q.skills.length) * 5,
      detail: q.skills.join(', ') || '선택한 기술 없음',
      tip: '관심 공고에서 자주 보이는 도구 한 가지로 작은 작업물을 만들어 보세요.' },
    { label: '어학·자격', max: 10, points: q.credentials.length * 5,
      detail: q.credentials.join(', ') || '보유한 어학 성적·자격증 없음',
      tip: '관심 공고에서 우대하는 자격이나 어학 기준을 확인해 보세요.' },
    { label: '포트폴리오', max: 20, points: q.portfolio * 10,
      detail: portfolioLabels[q.portfolio],
      tip: '대표 작업 하나를 골라 목표, 내 역할, 결과가 한눈에 보이도록 정리해 보세요.' },
  ]
  if (report) {
    for (const item of items) Object.assign(item, report.items.find(row => row.label === item.label))
  }
  const priorities = items.filter(item => item.points < item.max)
    .sort((a, b) => (b.max - b.points) - (a.max - a.points))
  return { score: report?.score ?? items.reduce((sum, item) => sum + item.points, 0), items, priorities }
}
