import { createContext, useContext, useState } from 'react'
import { ChevronDown, Plus, X } from 'lucide-react'
import JobField from './JobField'
import { degrees, college, regions, states, sizes, roleSkills, careerFor } from './directory'
import { majors, schools } from './schools'
import { experienceTypes } from './model'

const year = new Date().getFullYear()
const InvalidField = createContext(null)
const hints = {
  email:'이메일 주소를 확인해 주세요.', grade:'기준 학점 이내로 입력해 주세요.',
  age:'1~120 사이로 입력해 주세요.', salary:'희망 연봉을 1만원 이상 입력해 주세요.',
}

function Field({ label, value, change, options, area, ...props }) {
  const invalid = useContext(InvalidField) === props.name && !!props.name
  const input = { 'aria-invalid':invalid || undefined, 'aria-describedby':invalid ? 'profile-error' : undefined, value, onChange: e => change(e.target.value), ...props }
  return <label>{label}
    {options ? <span className="profile-select">
      <select {...input}><option value="">선택</option>{options.map(o => <option key={o}>{o}</option>)}</select>
      <ChevronDown size={17} aria-hidden="true" />
    </span>
      : area ? <textarea rows={4} {...input} /> : <input {...input} />}
    {invalid && <span className="fb-field-error" id="profile-error" role="alert">{hints[props.name] || '필수 항목을 입력해 주세요.'}</span>}
  </label>
}

function Basic({ field, analyze, profile, patch }) {
  return <>
    <div className="profile-pair">{field('name','이름',{maxLength:16})}{profile.birthYear != null
      ? field('birthYear','출생연도',{ type:'number', min:year-120, max:year-1 })
      : field('age','나이',{ type:'number', min:1, max:120 })}</div>
    {field('region','거주 지역',{options:regions})}
    {field('email','이메일',{type:'email'})}
    {field('phone','연락처 (선택)',{type:'tel'})}
    {field('portfolio','포트폴리오 URL (선택)',{type:'url'})}
    {analyze && <div className="track-links">
      <button className="text-action" onClick={analyze}>김민지 이력서 불러오기</button>
      <button className="text-action" onClick={() => patch({ attachment:!profile.attachment })}>
        {profile.attachment ? '포트폴리오.pdf 삭제' : '포트폴리오 첨부'}</button>
    </div>}
  </>
}

function Multiple({ title, rows, change, certificate }) {
  const key = certificate ? 'date' : 'score'
  const group = certificate ? 'certificates' : 'languages'
  const update = (index, patch) => change(rows.map((r,i) => i === index ? { ...r, ...patch } : r))
  return <>
    <div className="section-heading"><h3>{title}</h3>
      <button className="text-action" onClick={() => change([...rows, { name:'', [key]:'' }])}><Plus size={14} />{title} 추가하기</button>
    </div>
    {rows.map((row,i) => <div key={i} className="profile-repeat">
      <Field name={group + i + 'name'} label={certificate ? '자격증명' : '시험 종류'} value={row.name} change={name => update(i,{name})} />
      <Field name={group + i + key} label={certificate ? '취득일' : '점수 또는 등급'} type={certificate ? 'date' : 'text'} value={row[key]} change={v => update(i,{[key]:v})} />
      <button aria-label={title + (i+1) + ' 삭제'} onClick={() => change(rows.filter((_,j) => i !== j))}><X size={17} /></button>
    </div>)}
  </>
}

function Education({ field, profile:p, patch }) {
  const [skill, setSkill] = useState('')
  function add() {
    if (skill.trim()) patch({ skills:[...new Set([...p.skills,skill.trim()])] })
    setSkill('')
  }
  return <>
    <Field label="최종 학력" name="degree" value={p.degree ?? ''} options={degrees} change={degree => degree && patch({
      degree:degree || undefined, ...(college(degree) ? {} : { grade:null, major:'', scale:4.5 }),
      ...(degree === '검정고시' ? { school:'검정고시', graduation:'졸업' } : p.degree === '검정고시' ? { school:'',graduation:'' } : {}),
    })} />
    {p.degree !== '검정고시' && <>
      {field('school','학교명',{list:college(p.degree) ? 'profile-schools' : undefined})}
      <datalist id="profile-schools">{schools.map(s => <option key={s.name}>{s.name}</option>)}</datalist>
      <div className="profile-pair">{college(p.degree) && field('major','전공',{list:'profile-majors'})}
        {field('graduation','졸업 상태',{options:states})}</div>
      <datalist id="profile-majors">{majors.map(m => <option key={m}>{m}</option>)}</datalist>
    </>}
    {college(p.degree) && <div className="profile-pair">{field('grade',p.degree ? '학점 (선택)' : '학점',{ type:'number',min:0,max:p.scale,step:0.01 })}{field('scale','기준 학점',{options:[4,4.3,4.5,5]})}</div>}
    <Multiple title="어학 성적" rows={p.languages} change={languages => patch({languages})} />
    <Multiple title="자격증" certificate rows={p.certificates} change={certificates => patch({certificates})} />
    <div className="profile-repeat">
      <Field label="보유 기술" value={skill} change={setSkill} placeholder="입력 후 Enter" onBlur={add}
        onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) add() }} />
      <button className="text-action" onClick={add}>기술 추가</button>
    </div>
    <div className="company-chips">{p.skills.map(s => <button key={s} onClick={() => patch({ skills:p.skills.filter(t => t !== s) })}>{s}<X size={14} /></button>)}</div>
  </>
}

const blank = { type:'공모전',name:'',start:'',end:'',role:'',summary:'',achievement:'',tools:'' }

function Experiences({ job, tags, rows, change, draft, setDraft }) {
  const { item, index } = draft ?? {}
  const [search, setSearch] = useState('')
  const group = careerFor(job)
  const suggested = new Set([...roleSkills(job),group?.duty,group?.output])
  const matches = tags?.filter(tag => tag.toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a,b) => Number(suggested.has(b)) - Number(suggested.has(a))) ?? []
  const patch = update => setDraft({ index, item:{...item,...update} })
  const field = (key,label,options) => <Field label={label} value={item[key] ?? ''} change={v => patch({ [key]:v })} {...options} />
  return <>
    {rows.map((r,i) => <div className="profile-experience" key={i}>
      <small>{r.type} · {r.start} ~ {r.end}</small>
      <h3>{r.name}</h3><p>{r.summary}</p>
      {tags && <small>{r.tags?.join(' · ') || '수정에서 직접 수행한 항목을 선택해 주세요.'}</small>}
      <div className="track-links">
        <button className="text-action" onClick={() => setDraft({ item:r, index:i })}>수정</button>
        <button className="text-action" onClick={() => { change(rows.filter((_,j) => j !== i)); setDraft(null) }}>삭제</button>
      </div>
    </div>)}
    <div className="switch">{experienceTypes.map(type => <button key={type} aria-pressed={item?.type === type}
      onClick={() => setDraft({ index, item:{...(item ?? blank), type} })}>{type}</button>)}</div>
    {item && <>
      {field('name',item.type + ' 활동명')}
      <div className="profile-pair">{field('start','시작 월',{type:'month'})}{field('end','종료 월',{type:'month',min:item.start})}</div>
      {field('role','담당 역할')}{field('summary','활동 내용',{area:true})}
      {tags && <>
        <strong>직접 수행한 항목</strong>
        <Field label="수행 항목 검색" type="search" value={search} change={setSearch} placeholder="예) 공정 개선, 고객 분석" />
        <div className="company-chips">{[...new Set([...(item.tags ?? []), ...matches.slice(0,18)])].map(tag => {
          const selected = item.tags ?? []
          return <button key={tag} aria-pressed={selected.includes(tag)} onClick={() => patch({
            tags: selected.includes(tag) ? selected.filter(t => t !== tag) : [...selected, tag],
          })}>{tag}</button>
        })}</div>
        {matches.length > 18 && <small>일치하는 항목 {matches.length}개 중 18개를 표시해요. 검색어를 입력해 범위를 좁혀 보세요.</small>}
        {!matches.length && <small>검색어와 일치하는 항목이 없어요.</small>}
      </>}
      {field('achievement','주요 성과 (선택)')}{field('tools','사용 도구 (선택)')}
      <div className="track-links">
        <button className="text-action" disabled={![item.name,item.role,item.summary,item.start,item.end].every(v => v.trim()) || item.start > item.end}
          onClick={() => { change(index == null ? [...rows,item] : rows.map((r,i) => i === index ? item : r)); setDraft(null) }}>
          {index == null ? '활동 등록' : '수정 완료'}</button>
        <button className="text-action" onClick={() => setDraft(null)}>취소</button>
      </div>
    </>}
  </>
}

function Goals({ field, profile, patch }) {
  const invalid = useContext(InvalidField)
  return <>
    <JobField error={invalid === 'job' ? '희망 직무를 선택하거나 입력해 주세요.' : ''} value={profile.job} change={job => patch({job})} />
    {field('industry','관심 산업')}
    <div className="profile-pair">
      {field('size','선호 기업 규모',{options:sizes})}
      {field('salary','희망 연봉 (만원)',{type:'number', min:1,placeholder:'미정'})}
    </div>
    {[
      ['period','취업 준비 기간','개월',1,12,1],
      ['hours','주간 투자 시간','시간',1,40,1],
      ['budget','총 준비 예산','원',0,2000000,10000],
    ].map(([key,label,unit,min,max,step]) => {
      const value = profile[key]
      const change = e => patch({[key]:e.target.value === '' ? '' : Number(e.target.value)})
      return <div className="profile-range" key={key}>
        <label>{label} ({unit})<input name={key} aria-invalid={invalid === key || undefined} type="number" min={min} max={max} value={value} onChange={change} />
          {invalid === key && <span className="fb-field-error" role="alert">{min}~{max} 사이로 입력해 주세요.</span>}</label>
        <input type="range" min={min} max={max} step={step} value={value} aria-label={label + ' 조절'} onChange={change} />
      </div>
    })}
  </>
}

export function ProfileFields({ invalid, step, profile: p, save, draft, setDraft, analyze, tags }) {
  const patch = values => save({ ...p, ...values })
  const field = (key,label,options) => <Field label={label} name={key} value={p[key] ?? ''} change={v => patch({[key]:v === '' && (key === 'salary' || (key === 'grade' && p.degree)) ? null : v})} {...options} />
  return <InvalidField.Provider value={invalid}><div className="profile-fields">
    {step === 0 && <Basic field={field} profile={p} patch={patch} analyze={analyze} />}
    {step === 1 && <Education field={field} profile={p} patch={patch} />}
    {step === 2 && <Experiences job={p.job} tags={tags} rows={p.experiences} change={experiences => patch({ experiences })} draft={draft} setDraft={setDraft} />}
    {step === 3 && <Goals field={field} profile={p} patch={patch} />}
  </div></InvalidField.Provider>
}
