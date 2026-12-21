// 최초 진단과 각 월말의 누적 시연 데이터
export const months = [
  { score: 68, rank: 42, companies: 12, jobs: 18, fit: [63, 52, 71, 58], skills: [80, 60, 55, 40, 70, 65], mood: [72, 58, 82, 78, 65], costs: [0, 0, 0, 0], activities: [] },
  { score: 71, rank: 39, companies: 15, jobs: 22, fit: [66, 56, 74, 60], skills: [80, 64, 62, 44, 70, 66], mood: [68, 63, 84, 75, 69], costs: [120000, 0, 0, 0],
    title: '기초 학습 완료', activities: [['마케팅 기초 강의 수료', '브랜드별 고객 분석 노트']] },
  { score: 74, rank: 35, companies: 20, jobs: 29, fit: [70, 61, 77, 64], skills: [80, 85, 64, 46, 70, 69], mood: [63, 67, 85, 70, 72], costs: [120000, 110000, 0, 0],
    title: 'TOEIC 850점', activities: [['TOEIC 850점 달성', '어학 성적표']] },
  { score: 76, rank: 32, companies: 24, jobs: 36, fit: [76, 68, 81, 71], skills: [80, 85, 70, 58, 80, 79], mood: [66, 71, 81, 72, 77], costs: [210000, 110000, 0, 40000],
    title: '마케팅 공모전', activities: [['브랜드 마케팅 공모전 참가', '소비자 설문 기반 브랜드 전략 제안서'], ['데이터 분석 강의 수료', '고객 세분화 실습 노트']] },
  { score: 78, rank: 28, companies: 30, jobs: 44, fit: [80, 72, 85, 75], skills: [80, 85, 78, 65, 90, 82], mood: [58, 76, 83, 64, 82], costs: [210000, 110000, 60000, 40000],
    title: '자격증 취득', activities: [['데이터 분석 자격증 취득', 'ADsP 자격증'], ['마케팅 대외활동', 'SNS 콘텐츠 운영 보고서']] },
  { score: 82, rank: 23, companies: 38, jobs: 56, fit: [85, 78, 89, 80], skills: [80, 85, 85, 81, 90, 86], mood: [51, 81, 86, 58, 86], costs: [210000, 110000, 60000, 40000],
    title: '인턴 프로젝트', activities: [['마케팅 인턴십 수료', '디지털 광고 캠페인 기획안'], ['데이터 분석 프로젝트 완료', '광고 전환율 분석 보고서']] },
  { score: 85, rank: 18, companies: 47, jobs: 68, fit: [89, 82, 92, 85], skills: [80, 85, 88, 85, 90, 88], mood: [45, 86, 88, 52, 91], costs: [210000, 110000, 60000, 40000],
    title: '지원 준비 완료', activities: [['직무 포트폴리오 완성', '브랜드 마케팅 포트폴리오']] },
]

export const companies = [
  ['픽셀웨이브', '디지털 광고', '광고 캠페인의 목표 설정과 전환율 분석 과정을 구체적인 수치와 함께 소개하세요.'],
  ['모닝그레인', '소비재 브랜드', '소비자 설문에서 발견한 요구를 브랜드 전략에 어떻게 반영했는지 설명하세요.'],
  ['루프랩', 'IT 플랫폼', '고객을 유형별로 분류하고 각 유형에 맞는 서비스 개선안을 제안해 보세요.'],
  ['스튜디오온', '콘텐츠 제작', 'SNS 콘텐츠 기획 과정과 팀원들과 역할을 나눈 경험을 강조하세요.'],
]

export const skillNames = ['학업 역량', '어학 역량', '직무 전문성', '실무 경험', '대외활동', '협업 경험']
export const costNames = ['인터넷 강의', '어학 시험', '자격증 및 교재', '공모전 활동비']
export const moodNames = ['취업 스트레스', '취업 자신감', '학습 의욕', '활동 부담도', '준비 만족도']
export const initial = months[0]
export const activityCount = (period) => months.slice(1, period + 1).flatMap(month => month.activities).length
export const averageFit = month => Math.round(month.fit.reduce((sum, value) => sum + value, 0) / month.fit.length)
