import { test } from 'node:test'
import assert from 'node:assert/strict'
import { allJobs, careers, roleSkills, searchJobs } from '../src/profile/directory.js'
import { signupSteps, signupProfile } from '../src/account/signup.js'
import { schoolInfo, schoolMatches } from '../src/profile/schools.js'
import { completion } from '../src/profile/model.js'
import { initial, answerPatch, questionFor, questions } from '../src/profile/survey.js'

const quick = { job:'반도체 공정 엔지니어', experience:0, outcome:0, skills:['식각'], credentials:[], portfolio:0 }
const form = { name:'테스트', email:'user@example.org', birthYear:2000, region:'서울특별시', degree:'대학교', school:'부산대',
  major:'전자공학과', graduation:'졸업예정', grade:'3.8', scale:'4.5', industry:'제조·반도체', size:'중견기업', salary:null }

test('직군별 검색과 선택지, 직무 변경 시 응답 초기화', () => {
  assert.equal(careers.length,17)
  assert.equal(new Set(allJobs).size,130)
  assert.ok(searchJobs('ai 연구').includes('AI 연구원'))
  assert.ok(searchJobs('반도체공정').includes(quick.job))
  assert.ok(roleSkills(quick.job).includes('식각'))
  assert.equal(questionFor(questions.at(-1),quick.job).title.includes('실습'),true)
  assert.deepEqual(answerPatch(quick,'job','간호사'),{job:'간호사',skills:[],portfolio:undefined})
})

test('기존 진단 응답을 다시 묻지 않고 가입 직후 세 영역을 완성한다', () => {
  const steps = signupSteps(form, quick)
  assert.ok(!steps.includes('job') && !steps.includes('skills'))
  assert.ok(!signupSteps({answers:{...initial, experience:0}}).includes('outcome'))
  const profile = signupProfile(form,quick)
  assert.equal(profile.school,'부산대학교')
  assert.deepEqual(profile.skills,['식각'])
  assert.deepEqual(completion(profile),[true,true,false,true])
  assert.deepEqual(profile.experiences,[])
  assert.equal(profile.salary,null)
})

test('학력별 분기에서 대학 정보가 남지 않고 미입력과 0점을 구분한다', () => {
  for (const degree of ['고등학교','검정고시','기타']) {
    const data = {...form,degree}
    assert.ok(!signupSteps(data,quick).includes('grade'))
    const result = signupProfile(data,quick)
    assert.equal(result.grade,null)
    assert.equal(result.major,'')
    if (degree === '검정고시') assert.equal(result.school,degree)
    assert.ok(completion(result)[1])
  }
  assert.equal(signupProfile({...form,grade:''},quick).grade,null)
  assert.equal(signupProfile({...form,grade:'0'},quick).grade,0)
})

test('학교 약칭, 복수 그룹과 미등록 학교 직접 입력', () => {
  assert.equal(schoolMatches('서울대')[0],'서울대학교')
  assert.deepEqual(schoolInfo('서울대').groups,['SKY','거점국립대'])
  assert.equal(schoolInfo('연세대').ownership,'사립')
  assert.equal(schoolInfo('강원대').ownership,'국립')
  assert.equal(schoolInfo('KAIST').type,'과학기술원')
  assert.equal(schoolInfo('가상대학교'),undefined)
})
