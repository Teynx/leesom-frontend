import Resource from './Resource'
import { useResource } from '../shared/feedback/useResource'
import { EmptyState, ErrorState, LoadingButton, Spinner } from '../shared/feedback'
import { useAction } from '../shared/feedback/useAction'
import { useCallback, useState } from 'react'
import Section from '../report/Section'
import Resume from '../documents/Resume'

const templates = { resume_v1:'이력서', cover_v1:'자기소개서', portfolio_v1:'포트폴리오' }
const join = (...parts) => parts.filter(Boolean).join(' · ')

function preview(fields, title) {
  if (fields.answers) return fields.answers.map(a => ({ title:a.question, text:a.text }))
  return [
    ['기본 정보', [join(fields.name, fields.headline || title), join(fields.email, fields.phone)].join('\n')],
    ['학력', join(fields.degree, fields.school, fields.major, fields.graduation, fields.scale && fields.grade + ' / ' + fields.scale)],
    ['핵심 보유 역량', join(...fields.skills)],
    ['직무 관련 경험', fields.projects.map(p => [join(p.name, p.role), p.start + ' ~ ' + p.end, p.summary, p.achievement, p.solution, p.tools].filter(Boolean).join('\n')).join('\n\n')],
    ['자격증 및 어학 성적', [...(fields.certificates ?? []), ...(fields.languages ?? [])].map(v => join(v.name, v.date || v.score)).join('\n')],
    ['포트폴리오', fields.portfolio],
  ].filter(([,text]) => text).map(([title,text]) => ({ title, text }))
}

function Editor({ fields, change, busy }) {
  const list = fields.answers ?? fields.projects
  const key = fields.answers ? 'answers' : 'projects'
  const property = fields.answers ? 'text' : 'summary'
  return <div className="profile-fields" id="paper-fields">
    {Object.entries({ name:'이름', email:'이메일', phone:'연락처', portfolio:'포트폴리오 URL', headline:'제목', school:'학교', major:'전공' })
      .filter(([k]) => Object.hasOwn(fields,k)).map(([k,label]) =>
        <label key={k}>{label}<input disabled={busy} value={fields[k]} maxLength={500} onChange={e => change({ ...fields, [k]:e.target.value })} /></label>)}
    {list.map((row,i) => <label key={i}>{row.question || row.name}
      <textarea rows={4} disabled={busy} maxLength={fields.answers ? 5000 : 3000} value={row[property]}
        onChange={e => change({ ...fields, [key]:list.map((r,n) => n === i ? { ...r, [property]:e.target.value } : r) })} />
      {fields.answers && <small>{row.text.length} / 500자 권장</small>}
    </label>)}
  </div>
}

export default function Papers({ api, title, ...props }) {
  const load = useCallback(() => Promise.all([api.call('companies'), api.call('documents')]), [api])
  const loadHistory = useCallback(() => api.call('applications'), [api])
  const history = useResource(loadHistory)
  return <Resource path="/documents" title={title} load={load}>{data =>
    <Workspace {...props} api={api} data={data} history={history} />}
  </Resource>
}

function Workspace({ api, data:[market, documents], history, query, me, navigate }) {
  const { run, pending, errorFor, clear, busy } = useAction()
  const jobs = market.rows.flatMap(c => c.jobs.map(j => ({ ...j, name: c.name, favorite:me.favorites.includes(c.id) })))
    .sort((a,b) => Number(b.favorite) - Number(a.favorite) || (b.fit?.score ?? -1) - (a.fit?.score ?? -1))
  const [jobId, setJob] = useState(() => jobs.find(j => j.id === query.get('job'))?.id ?? jobs[0]?.id)
  const [template, setTemplate] = useState(() => Object.hasOwn(templates, query.get('template')) ? query.get('template') : 'resume_v1')
  const latestUrl = '/documents?' + new URLSearchParams({ job:jobId, template })
  const [versions, setVersions] = useState(documents)
  const [added, setAdded] = useState([])
  const sent = [...added, ...(history.data ?? [])]
  const [draft, setDraft] = useState(null)
  const [selected, setSelected] = useState([])
  const job = jobs.find(j => j.id === jobId)
  const saved = versions.filter(d => d.job_id === jobId)
  const latest = Object.keys(templates).map(t => saved.find(d => d.template === t)).filter(Boolean)
  const current = latest.find(d => d.template === template)
  const fields = draft ?? current?.fields
  const submitted = sent.find(a => a.job_id === jobId)
  const description = j => j ? join(j.name, j.title) : '마감 공고'

  function switchPaper(id, next) {
    if (draft && !window.confirm('저장하지 않은 수정 내용을 지우고 이동할까요?')) return
    clear()
    setDraft(null)
    if (id !== jobId) setSelected([])
    setJob(id)
    setTemplate(next)
  }
  function generate(source) {
    if (draft && !window.confirm('편집 중인 내용을 새 초안으로 바꿀까요?')) return
    run(source, async () => setDraft((await api.call('documents/draft', { jobId, template })).fields))
  }
  function save() {
    run('save', async () => {
      const response = await api.call('documents', { jobId, template, fields, id:current?.document_id, version:current?.version ?? 0 })
      setVersions([{ job_id:jobId, template, document_id:response.id, version:response.version, fields:response.fields }, ...versions])
      setDraft(null)
    })
  }
  function apply() {
    const refs = latest.filter(d => selected.includes(d.template)).map(d => ({ id:d.document_id, version:d.version }))
    if (!window.confirm(description(job) + '에 선택한 서류를 모의 지원 내역으로 저장할까요? 기업에 전송되지 않아요.')) return
    run('apply', async () => {
      const result = await api.call('applications', { jobId, documents:refs })
      setAdded([{ job_id:jobId, documents:result.documents }, ...added])
    })
  }
  if (!job) return <EmptyState action="기업 탐색하기" onAction={() => navigate('/companies')}>작성 가능한 공고가 없어요.</EmptyState>
  const items = fields ? preview(fields, job.title) : []
  return <div className="documents">
    <div className="doc-select">
      <label>기업 · 공고<select disabled={busy} value={jobId} onChange={e => switchPaper(e.target.value,template)}>
        {jobs.map(j => <option key={j.id} value={j.id}>{description(j)}</option>)}</select></label>
      <label>서류 종류<select disabled={busy} value={template} onChange={e => switchPaper(jobId,e.target.value)}>
        {Object.entries(templates).map(([id,name]) => <option key={id} value={id}>{name}</option>)}</select></label>
      <div className="actions"><LoadingButton disabled={busy} loading={pending === 'draft'} onClick={() => generate('draft')}>{fields ? '새 초안 만들기' : '초안 만들기'}</LoadingButton></div>
    </div>
    <ErrorState inline error={errorFor('draft')} />
    <div className="report-grid doc-grid">
      <Section title={templates[template]} extra={<small>{draft ? '저장 전' : current && current.version + '판 저장됨'}</small>}>
        {fields && <>
          <div className="actions"><LoadingButton loading={pending === 'save'} disabled={!draft || busy} onClick={save}>서류 저장</LoadingButton>
            <button className="secondary" onClick={() => window.print()}>인쇄 / PDF</button></div>
          <ErrorState inline error={errorFor('save')} latestUrl={latestUrl} />
          {fields.projects && <p className="fit-note">{fields.skills.join(' · ')}<br />
            {fields.projects.map(p => p.name).join(' · ')}</p>}
          <Editor fields={fields} change={setDraft} busy={busy} />
        </>}
        {history.pending ? <Spinner label="지원 내역 불러오는 중" /> :
          history.error ? <ErrorState inline title="지원 내역을 불러오지 못했어요." error={history.error} retry={history.retry} /> :
          <>
            <div className="account-row">
              <h3>모의 지원</h3>
              {submitted ? <p>지원 내역에 추가했어요.</p> : <>
                <small>저장한 서류를 선택하세요. 기업으로 전송되지 않아요.</small>
                {latest.map(d => <label className="account-check" key={d.template}>
                  <input type="checkbox" disabled={busy} checked={selected.includes(d.template)} onChange={e => setSelected(e.target.checked
                    ? [...selected,d.template] : selected.filter(t => t !== d.template))} />
                  {templates[d.template]} {d.version}판</label>)}
                <div className="actions"><LoadingButton loading={pending === 'apply'} disabled={!selected.length || !!draft || busy} onClick={apply}>지원 내역에 추가</LoadingButton></div>
                <ErrorState inline error={errorFor('apply')} latestUrl={latestUrl} />
              </>}
            </div>
            <h3>지원 내역 {sent.length}건</h3>
            {!sent.length && <EmptyState action="서류 작성하기" onAction={() => document.querySelector('.doc-select select')?.focus()}>아직 지원한 내역이 없어요.</EmptyState>}
            {sent.map(a => <div className="account-row" key={a.job_id}>{description(jobs.find(j => j.id === a.job_id))}
              <small>{a.documents.map(ref => {
                const doc = versions.find(d => d.document_id === ref.id && d.version === ref.version)
                return templates[doc?.template] + ' ' + ref.version + '판'
              }).join(' · ')}</small>
            </div>)}
          </>}
      </Section>
      <Section title="미리보기">
        {!fields ? <>
          <EmptyState action="초안 만들기" disabled={busy} loading={pending === 'preview'} onAction={() => generate('preview')}>
            아직 작성한 서류가 없어요.
          </EmptyState>
          <ErrorState inline error={errorFor('preview')} />
        </> :
          template === 'resume_v1' ? <Resume items={items} cover={[]} zoom={100}
            edit={() => document.querySelector('#paper-fields input')?.focus()} /> :
          items.map((item,i) => <div className="doc-block" key={i}><h3>{item.title}</h3><p>{item.text}</p></div>)}
      </Section>
    </div>
  </div>
}
