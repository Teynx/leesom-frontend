import { questions, answerPatch, questionFor } from '../profile/survey'
import Question from '../profile/Question'
import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { college, degrees, regions, sizes, states } from '../profile/directory'
import { majors, schoolMatches } from '../profile/schools'
import JobField from '../profile/JobField'
import { year } from './signup'

const industries = ['IT 플랫폼','제조·반도체','금융','건설·건축','바이오·의료','디지털 광고','소비재 브랜드','전자상거래','콘텐츠 제작','교육','공공기관','모빌리티','여행','환경','문화예술','물류·유통','서비스','상관없음']
const titles = {
  job:'어떤 일을 하고 싶으세요?', name:'프로필에 쓸 정보를 알려 주세요', basic:'출생연도와 거주 지역을 알려 주세요',
  degree:'최종 학력을 선택해 주세요', school:'어느 학교에서 공부하셨나요?',
  graduation:'현재 학적 상태는 어떤가요?', grade:'학점은 어떻게 되나요?',
  goal:'어떤 기업에서 일하고 싶으세요?', salary:'희망 연봉은 얼마인가요?',
  account:'로그인 정보를 설정해 주세요',
}
export function Progress({ step, steps, title }) {
  const index = steps.indexOf(step) + 1
  return <div className="signup-progress">
    <small>회원가입　{index} / {steps.length}</small>
    <progress value={index} max={steps.length} aria-label="가입 진행률" />
    <h3 tabIndex={-1}>{title ?? titles[step]}</h3>
  </div>
}

export default function SignupSteps({ p, patch, step, steps, back, next, login }) {
  const form = useRef(null)
  useEffect(() => {
    form.current.closest('dialog').scrollTop = 0
    form.current.querySelector('h3').focus({ preventScroll:true })
  }, [step])
  function input(key, label, attrs={}) {
    return <label>{label}
      <input name={key} value={p[key] ?? ''} required maxLength={150}
        onChange={e => patch({ [key]:e.target.value })} {...attrs} />
    </label>
  }
  function select(key, label, options) {
    return <label>{label}
      <select name={key} required value={p[key] ?? ''} onChange={e => patch({ [key]:e.target.value })}>
        <option value="">선택</option>{options.map(v => <option key={v}>{v}</option>)}
      </select>
    </label>
  }
  const choices = { degree:degrees, graduation:states, salary:[3000,3500,4000,4500,5000,6000,null] }[step]
  const matches = step === 'school' && college(p.degree) ? schoolMatches(p.school ?? '') : []
  function advance(event) {
    event.preventDefault()
    const empty = Array.from(form.current.elements).find(el => el.required && !el.value.trim())
    if (empty) {
      empty.setCustomValidity('공백만 입력할 수 없어요.')
      empty.reportValidity()
      empty.setCustomValidity('')
      return
    }
    next()
  }
  const question = questionFor(questions.find(item => item.key === step), p.answers.job)
  function answer(key, value) {
    patch({ answers:{ ...p.answers, ...answerPatch(p.answers, key, value) } })
  }
  if (question) return <div ref={form} className="signup-steps">
    <Progress step={step} steps={steps} title={question.title} />
    <Question key={step} compact question={question} answers={p.answers} back={back} next={next}
      choose={value => { answer(step, value); if (!question.multiple) next() }} />
  </div>
  return <form ref={form} className="auth-form signup-steps" onSubmit={advance}>
    <Progress step={step} steps={steps} />
    <div className="signup-fields" key={step}>
      {step === 'job' && <JobField value={p.answers.job} change={job => answer('job', job)} />}
      {step === 'name' && <>
        {input('name','이름',{ autoComplete:'name',maxLength:16,placeholder:'이력서에 쓸 이름' })}
        {input('email','이메일',{ type:'email',autoComplete:'email',maxLength:254,pattern:'.+@.+[.].+',placeholder:'name@example.com' })}
        <small>이름과 이메일은 내 프로필과 지원 서류에 사용해요.</small>
      </>}
      {step === 'basic' && <>
        {input('birthYear','출생연도',{ type:'number',inputMode:'numeric',min:year-120,max:year-1,placeholder:'예) 2002',autoComplete:'bday-year' })}
        {select('region','거주 지역',regions)}
      </>}
      {choices && <div className="signup-choices">{choices.map(value =>
        <button type="button" key={value ?? 'any'} aria-pressed={p[step] === value}
          onClick={() => {
            const reset = step === 'degree' && value !== p.degree ? { school:'',major:'',grade:'',graduation:'',scale:4.5 } : {}
            patch({ ...reset, [step]:value })
            next()
          }}>
          {step === 'salary' ? value ? value.toLocaleString() + '만원 이상' : '아직 미정이에요' : value}
          {p[step] === value && <Check size={16} />}
        </button>)}</div>}
      {step === 'school' && <>
        {input('school','학교명',{ placeholder:'검색 또는 직접 입력',autoComplete:'off' })}
        {matches.length > 0 && !matches.includes(p.school) && <div className="school-options">
          {matches.map(name => <button key={name} type="button" onClick={() => patch({ school:name })}>{name}</button>)}
        </div>}
        {college(p.degree) && <>
          {input('major','전공',{ list:'major-list',placeholder:'학과 검색 또는 직접 입력' })}
          <datalist id="major-list">{majors.map(m => <option key={m}>{m}</option>)}</datalist>
        </>}
      </>}
      {step === 'grade' && <>
        <div className="signup-grade">
          {input('grade','평균 학점',{ type:'number',inputMode:'decimal',step:0.01,min:0,max:p.scale,placeholder:'예) 3.8' })}
          {select('scale','만점 기준',[4.5,4.3,4,5])}
        </div>
        <button type="button" className="text-action" onClick={() => { patch({ grade:'' }); next() }}>아직 성적이 없어요</button>
      </>}
      {step === 'goal' && <>{select('industry','관심 산업',industries)}{select('size','기업 규모',sizes)}</>}
    </div>
    <div className="visit-nav">
      <button type="button" onClick={back}><ArrowLeft size={16} />이전</button>
      {!choices && <button className="visit-primary">다음<ArrowRight size={16} /></button>}
    </div>
    <button type="button" className="auth-switch" onClick={login}>이미 계정이 있어요</button>
  </form>
}
