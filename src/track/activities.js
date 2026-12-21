import { companies } from '../report/data.js'
import { forecast } from '../simulation/forecast.js'

// 시연용 활동별 증가분. 6개월 필수 활동 9건의 합계는 17점, 35곳, 50건이다.
export const activities = {
  toeicCourse: {
    name: 'TOEIC 목표 강의 수강', type: '인강', cost: 120000, score: 1, companies: 1, jobs: 1,
    skills: ['어학', '듣기'], example: '모의고사 오답을 유형별로 정리하고 듣기 문제를 반복해서 풀었습니다.',
  },
  basics: {
    name: '데이터 분석 기초 실습', type: '인강', cost: 0, score: 2, companies: 2, jobs: 3,
    skills: ['데이터 분석', 'Excel'], example: '브랜드별 고객 데이터를 표로 정리하고 연령대별 구매 비중을 비교했습니다.',
  },
  toeic: {
    name: 'TOEIC 응시 및 공모전 팀 구성', type: '어학', cost: 60000, score: 3, companies: 5, jobs: 7,
    skills: ['어학', '협업'], example: 'TOEIC에 응시하고 공모전 팀원과 함께 역할을 나눴습니다.',
  },
  contest: {
    name: '브랜드 마케팅 아이디어 공모전', type: '공모전', cost: 20000, score: 6, companies: 8, jobs: 11,
    skills: ['시장 조사', '데이터 분석', '전략 기획', '협업'], role: '마케팅 기획 및 시장 조사',
    example: '시장 조사하고 설문조사해서 마케팅 전략 짜고 발표 자료 만들었음.',
    summary: '소비자 설문조사와 시장 분석을 바탕으로 타깃 고객별 마케팅 전략을 수립했습니다. 팀 내 기획을 맡아 최종 발표 자료 제작에 참여했습니다.',
    tools: 'Excel, PPT, Google Forms', people: 4, weeks: 4, deadline: 12,
    host: '내잎마케팅연구소', rating: 96, related: [0, 1, 2],
    reason: '실무 프로젝트를 진행하며 소비자 데이터를 분석할 수 있어요. 완성한 제안서는 관심 기업 3곳에 제출할 포트폴리오에 활용해 보세요.',
  },
  marketingCert: {
    name: '마케팅 기초 자격증 취득', type: '자격증', cost: 30000, score: 1, companies: 2, jobs: 3,
    skills: ['마케팅 전략'], example: '브랜드별 마케팅 전략 사례를 정리하고 자격시험을 준비했습니다.',
  },
  analyticsCert: {
    name: '데이터 분석 자격증 취득', type: '자격증', cost: 30000, score: 1, companies: 3, jobs: 5,
    skills: ['데이터 분석', '통계'], example: '광고 성과 사례에 통계 기법을 적용하며 데이터 분석 시험을 준비했습니다.',
    host: '미래데이터교육원', rating: 91, related: [0, 2], weeks: 4, deadline: 8,
    reason: '광고 전환율을 해석하거나 고객을 분류할 때 필요한 통계 기초를 익힐 수 있어요.',
  },
  intern: {
    name: '단기 마케팅 인턴 참여', type: '인턴', cost: 0, score: 1, companies: 4, jobs: 6,
    skills: ['광고 운영', '협업'], role: '마케팅 인턴', example: '채널별 광고 성과를 비교해 다음 캠페인의 예산 배분안을 작성했습니다.',
    host: '브릿지미디어', rating: 89, related: [0, 3], weeks: 4, deadline: 5,
    reason: '실제 광고를 운영하는 팀에서 채널별 성과를 비교하고 개선안을 제안해 볼 수 있어요.',
  },
  conversion: {
    name: '광고 전환율 분석 프로젝트', type: '프로젝트', cost: 90000, score: 1, companies: 4, jobs: 6,
    skills: ['데이터 분석', '광고 운영'], example: '유입 경로별 전환율을 비교하고 광고 문구 개선안을 제안했습니다.',
  },
  portfolio: {
    name: '광고 기획 공모전 출품 및 포트폴리오 정리', type: '공모전', cost: 70000, feeNote: '공모전 20,000원 · 어학 재응시 50,000원', score: 1, companies: 6, jobs: 8,
    skills: ['광고 기획', '콘텐츠 기획'], example: '공모전 출품작과 프로젝트 결과를 직무별 포트폴리오로 정리했습니다.',
  },
  outreach: {
    name: '마케팅 서포터즈', type: '대외활동', cost: 0, score: 2, companies: 3, jobs: 4,
    skills: ['SNS 운영', '콘텐츠 기획'], example: '브랜드 소식을 카드 뉴스로 제작하고 게시물 반응을 분석했습니다.',
    host: '모닝그레인', rating: 88, related: [1, 3], weeks: 4, deadline: 3,
    reason: '직접 기획한 콘텐츠의 반응을 확인하고 다음 게시물에 반영한 경험을 쌓을 수 있어요.',
  },
  lecture: {
    name: '실무자를 위한 데이터 분석 기초', type: '인강', cost: 0, score: 2, companies: 3, jobs: 4,
    skills: ['데이터 분석', 'Excel'], example: 'Excel로 고객군별 매출을 비교하고 차이를 그래프로 표현했습니다.',
    host: '오픈러닝아카데미', rating: 92, related: [0, 2], weeks: 4, hours: 3,
    reason: '무료 강의로 Excel을 익히고 공모전에 필요한 고객 설문 분석을 연습할 수 있어요.',
  },
  speaking: {
    name: '영어 발표 스터디', type: '어학', cost: 0, score: 1, companies: 2, jobs: 3,
    skills: ['어학', '발표'], example: '해외 브랜드 사례를 영어로 소개하고 발표 피드백을 정리했습니다.',
    host: '미래어학연구회', rating: 85, related: [1, 2], weeks: 3, hours: 2, deadline: 7,
    reason: '해외 마케팅 사례를 발표하며 어학 실력과 전달력을 함께 높일 수 있어요.',
  },
}

// 장기 과정은 6개월 이후의 예측 증가분을 매월 한 번씩 반영한다.
const extended = [
  ['segment', '고객 세분화 실습', '프로젝트', '고객 분석'],
  ['dataCert', '데이터 활용 자격증 취득', '자격증', '데이터 분석'],
  ['strategy', '브랜드 전략 공모전 참가', '공모전', '브랜드 기획'],
  ['campaign', '디지털 광고 캠페인 설계', '프로젝트', '광고 기획'],
  ['retest', 'TOEIC 재응시', '어학', '어학'],
  ['documents', '기업별 지원 서류 완성', '지원 준비', '문서 작성'],
]
extended.forEach(([id, name, type, skill], i) => {
  const from = forecast(i + 6)
  const to = forecast(i + 7)
  const delta = key => to[key] - from[key]
  activities[id] = { name, type, skills: [skill], cost: delta('cost'), score: delta('score'),
    companies: delta('companies'), jobs: delta('jobs'), example: `${skill} 역량을 키우기 위해 ${name} 과정을 마쳤습니다.` }
})
activities.extraIntern = { ...activities.intern, name: '추가 인턴 참여' }

export const recommendations = ['contest', 'lecture', 'analyticsCert', 'intern', 'outreach', 'speaking']
export const relatedNames = activity => activity.related.map(index => companies[index][0])
const contestCompanies = [
  ['그로우픽', '퍼포먼스 마케팅'], ['소이브랜드', '브랜드 기획'], ['바인미디어', '콘텐츠 마케팅'],
  ['데일리빈', '브랜드 마케팅'], ['오브커머스', '디지털 마케팅'], ['스텝업', '플랫폼 마케팅'],
  ['마크스튜디오', '콘텐츠 기획'], ['비트랩', '광고 기획'],
]

// 활동별 추천 기업을 고정해 완료 순서가 달라도 같은 기업을 다시 집계하지 않는다.
const brands = ['유니', '메이', '라이트', '스프링', '위크', '코지', '오렌지', '데이', '블루', '에코', '플랜', '그린', '크림']
const industries = [
  ['랩', '브랜드 기획'], ['미디어', '콘텐츠 마케팅'], ['커머스', '디지털 마케팅'],
  ['웍스', '플랫폼 마케팅'], ['스튜디오', '콘텐츠 기획'], ['애드', '광고 기획'],
]
const pool = brands.flatMap(brand => industries.map(([suffix, role]) => [brand + suffix, role]))
export const newCompanies = { contest: contestCompanies }
for (const [id, activity] of Object.entries(activities)) {
  if (id !== 'contest') newCompanies[id] = pool.splice(0, activity.companies)
}
