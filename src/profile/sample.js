import { defaultPlan } from '../simulation/forecast.js'

export const sample = {
  name: '김민지', age: 24, region: '서울특별시', email: 'minji@example.com', phone: '', portfolio: '',
  school: '한국미래대학교', major: '경영학과', graduation: '졸업예정', grade: 3.8, scale: 4.5,
  languages: [{ name: 'TOEIC', score: '720' }],
  certificates: [{ name: '컴퓨터활용능력 2급', date: '2025-02-10' }],
  skills: ['PPT', 'Excel', '콘텐츠 기획'],
  experiences: [
    { type: '대외활동', name: '대학생 마케팅 서포터즈', start: '2025-03', end: '2025-08', role: '콘텐츠 기획', tags: ['콘텐츠 기획'],
      summary: 'SNS 콘텐츠를 기획하고 브랜드 홍보 활동을 진행했습니다.', tools: 'PPT', achievement: '' },
    { type: '동아리', name: '교내 마케팅 동아리', start: '2024-03', end: '2024-12', role: '시장 조사', tags: ['시장 조사', 'Excel', '발표'],
      summary: '팀원들과 소비자 조사 결과를 정리하고 발표했습니다.', tools: 'Excel', achievement: '' },
  ],
  job: '마케팅 / 브랜드 기획', industry: '디지털 광고', size: '중견기업', salary: 3800, ...defaultPlan,
}
