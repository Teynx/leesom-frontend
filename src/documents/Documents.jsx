import { useState } from 'react'
import { ArrowRight, Download } from 'lucide-react'
import Section from '../report/Section'
import { initial } from '../report/data'
import { catalog, favorites } from '../companies/catalog'
import { Panel, Steps } from '../track/Dialogs'
import { identity } from '../profile/model'
import { sample } from '../profile/sample'
import { readDemo, saveDemo } from '../lib/demo'
import { draftKey, generate, keys, material, types } from './generate'
import Editor from './Editor'
import { Receipt, Review } from './Review'
import './documents.css'

const validDrafts = value => value && Object.values(value).every(draft =>
  draft?.selected?.length && draft.selected.every(i => types[i]) &&
  keys.every(k => Array.isArray(draft[k]) && draft[k].every(item => typeof item.text === 'string')))

export default function Documents({ account, list:market, current, baseline, reportExample, query, navigate, status, profile = sample, notify, interests = favorites, exampleJobId }) {
  const source = reportExample ? { source:'report' } : {}
  const list = market ?? catalog(status)
  const example = exampleJobId && !query.has('name') && !query.has('job') && account?.versions[exampleJobId]?.selected.includes(1)
  const jobId = example ? exampleJobId : query.get('job')
  const linked = list.find(c=>c.jobs.some(j=>j.id===jobId))
  const [name, setName] = useState(linked?.name || query.get('name') || interests[0] || favorites[0])
  const [posting, setPosting] = useState(linked ? linked.jobs.findIndex(j=>j.id===jobId) : Number(query.get('job')) || 0)
  const [selected, setSelected] = useState([0,1,2])
  const [versions, setVersions] = useState(() => account?.versions ?? readDemo('documents', {}, validDrafts))
  const [history, setHistory] = useState(() => account?.history ?? readDemo('applications', [], a => Array.isArray(a) && a.every(r => Array.isArray(r?.files))))
  const [editing, setEditing] = useState(query.has('edit') || !!linked)
  const [dialog, setDialog] = useState(null)
  const [type, setType] = useState(example ? 1 : 0)
  const [change, setChange] = useState('')
  const [receipt, setReceipt] = useState(!account && query.has('complete') ? history.at(-1) : null)
  const firm = list.find(c => c.name === name) ?? list[0]
  const job = firm.jobs[posting] || firm.jobs[0]
  const company = job.id ? { ...firm, job:job.title, fit:job.fit?.score ?? 0, pending:job.fit?.score == null,
    focus:[...new Set([...Object.values(job.requirements).flat(),...firm.focus])], strategy:job.description } : firm
  const data = material(profile, status, company)
  const id = draftKey(company, job, reportExample)
  const saved = versions[id]
  const draft = editing ? saved : null
  const active = draft?.selected.includes(type) ? type : draft?.selected[0]
  const close = () => setDialog(null)

  function store(next, key = id, explicit = false) {
    const updated = { ...versions, [key]: next }
    setVersions(updated)
    if (account) {
      account.cache.set(key,next)
      if (explicit) account.persist(job,next).then(ok => { if (ok) notify('저장했어요.') })
    } else if (saveDemo('documents', updated, notify) && explicit) notify('저장했어요.')
  }

  function switchTo(next, index) {
    setName(next.name)
    setPosting(index)
    const nextJob = next.jobs[index]
    const key = draftKey(next, nextJob, reportExample)
    if (draft) {
      const source = material(profile, status, next)
      const version = versions[key] ?? { ...generate(source, next, nextJob), selected: draft.selected }
      if (!versions[key]) store(version, key)
      setChange(versions[key] ? `${next.name} · 저장한 수정본` :
        `지원 동기 · ${next.focus.join(', ')} / 첫 프로젝트 · ${version.portfolio.find(p => p.title === '프로젝트 01')?.text.split('\n')[0] ?? '미등록'}`)
    } else {
      setSelected(versions[key]?.selected ?? [0,1,2])
    }
    window.history.replaceState(null, '', '/documents?' + new URLSearchParams({ ...source, name: next.name, job: index, ...(draft ? { edit: 1 } : {}) }))
  }

  function view(index) {
    close()
    setType(index)
    setEditing(true)
    window.scrollTo({ top: 0 })
  }

  function finish() {
    const chosen = draft ? draft.selected : selected
    store({ ...generate(data, company, job, !saved?.alternate && Boolean(saved)), selected: chosen })
    setChange('')
    window.history.replaceState(null, '', '/documents?' + new URLSearchParams({ ...source, name:company.name, job:posting, edit:1 }))
    view(chosen[0])
  }

  async function submit() {
    if (account && !(await account.persist(job,draft,true))) return
    const entry = { name: company.name, job: job.title, jobId:job.id, score: current?.score ?? status?.score ?? initial.score,
      companies: current?.companies ?? status?.companies ?? initial.companies, done: data.records.length,
      files: draft.selected.map(i => types[i]), date: new Date().toLocaleDateString('ko-KR') }
    const next = [...history, entry]
    setHistory(next)
    if (!account) saveDemo('applications', next, notify)
    setReceipt(entry)
    window.history.replaceState(null, '', '/documents?' + new URLSearchParams({ ...source, complete:1, name:company.name }))
    close()
    window.scrollTo({ top: 0 })
  }

  const selectors = <>
    <label>지원 기업<select value={company.name} onChange={e => switchTo(list.find(c => c.name === e.target.value), 0)}>
      {list.map(c => <option key={c.name} value={c.name}>{c.name} · {c.pending ? '평가 전' : c.fit+'%'}</option>)}
    </select></label>
    <label>채용 공고<select value={company.jobs.indexOf(job)} onChange={e => switchTo(company, Number(e.target.value))}>
      {company.jobs.map((j,i) => <option key={j.title} value={i}>{j.title}</option>)}
    </select></label>
  </>

  return <main className="report fit-page documents" inert={account?.busy || undefined}>
    {receipt ? <Receipt baseline={baseline} receipt={receipt} report={() => navigate('/report')} again={() => {
      setReceipt(null)
      setEditing(false)
      setChange('')
      setName(list.find(c => c.name !== company.name && interests.includes(c.name))?.name ?? list[0].name)
      setPosting(0)
      window.history.replaceState(null, '', reportExample ? '/documents?source=report' : '/documents')
    }} /> : <>
      <div className="page-title">
        <div><h1>지원 서류</h1><p>{identity(profile)}{reportExample && ' · 성장 리포트'}</p></div>
        <div className="actions">
          {draft ? <>
            <button className="secondary" onClick={() => store(draft, id, true)}>저장</button>
            <button onClick={() => window.print()}><Download size={16} />PDF 다운로드</button>
          </> : <>
            {saved && <button className="secondary" onClick={() => view(saved.selected[0])}>저장한 서류 열기</button>}
            {profile.quick && !profile.name.trim()
              ? <button onClick={() => navigate('/profile', { ...source, returnTo:company.name, job:posting })}>프로필 작성하기<ArrowRight size={16} /></button>
              : <button disabled={!selected.length} onClick={() => setDialog(saved ? 'confirm' : 'loading')}>AI 맞춤 서류 생성하기</button>}
          </>}
        </div>
      </div>
      {draft ? <>
        <div className="doc-select">{selectors}</div>
        <Editor key={id} company={company} job={job} data={data} type={active} setType={setType} draft={draft}
          update={store} regenerate={() => setDialog('confirm')} change={change} />
        <div className="actions doc-end">
          <button className="secondary" onClick={() => {
            setSelected(draft.selected)
            setEditing(false)
            window.history.replaceState(null, '', '/documents?' + new URLSearchParams({ ...source, name:company.name, job:posting }))
            window.scrollTo({top:0}) }}>다른 기업 서류 만들기</button>
          <button disabled={account && history.some(h=>h.jobId===job.id)} onClick={() => setDialog('review')}>{account && history.some(h=>h.jobId===job.id) ? '지원 완료' : '지원서 최종 검토'}<ArrowRight size={16} /></button>
        </div>
      </> : <div className="report-grid">
        <Section title="활용할 수 있는 경험" extra={<small>{reportExample ? '6개월 활동 기록' : '프로필과 완료 기록 기준'}</small>}>
          <dl className="track-facts">
            <div><dt>활동 경험</dt><dd>{data.records.length}개 완료 · 프로필 {profile.experiences.length}개</dd></div>
            <div><dt>프로젝트</dt><dd>{data.projects.length}개</dd></div>
            <div><dt>자격증</dt><dd>{data.certificates.length}개</dd></div>
            <div><dt>어학</dt><dd>{data.languages.join(', ') || '미등록'}</dd></div>
          </dl>
          <small>{[profile.school, data.experiences.some(e => e.type === '인턴') && '인턴 경험',
            data.projects.some(e => e.evidence) && '공모전 결과물', ...data.skills].filter(Boolean).join(' · ')}</small>
          {!data.records.length && <button className="text-action" onClick={() => navigate('/track')}>첫 활동 기록하기<ArrowRight size={16} /></button>}
        </Section>
        <Section title="지원할 기업과 공고">
          <div className="doc-select">{selectors}</div>
          {interests.slice(0,4).map(n => list.find(c => c.name === n)).filter(Boolean).map(c =>
            <button className="doc-company" key={c.name} aria-pressed={company.name === c.name} onClick={() => switchTo(c, 0)}>
              {c.name}<small>{c.job}</small><b>{c.pending ? '평가 전' : c.fit+'%'}</b></button>)}
        </Section>
        <Section title="생성할 서류 선택" className="wide">
          <div className="doc-choices">{types.map((t,i) => <label className="track-consent" key={t}>
            <input type="checkbox" checked={selected.includes(i)} onChange={() => setSelected(selected.includes(i)
              ? selected.filter(k => k !== i) : [...selected, i].sort())} />
            {t}<small>{['학력 및 활동 이력', '기업별 맞춤 문항', '프로젝트와 성과'][i]}</small>
          </label>)}</div>
        </Section>
        {!!history.length && <Section title="지원 내역" className="wide">
          {history.toReversed().map((r,i) => <p key={i}>{r.date} · {r.name} · {r.job} · {r.files.join(', ')}</p>)}
        </Section>}
      </div>}
      {dialog === 'confirm' && <Panel title="새 초안으로 바꿀까요?" close={close} className="fit-modal">
        <p>새 초안이 기존 수정본을 덮어써요.</p>
        <div className="actions track-buttons"><button className="secondary" onClick={close}>취소</button>
          <button onClick={() => setDialog('loading')}>새로 생성</button></div>
      </Panel>}
      {dialog === 'loading' && <Panel title={company.name + '에 맞는 서류를 만들고 있어요'} className="fit-modal" close={close}>
        <Steps analysis interval={525} finish={finish} labels={['기업 주요 사업 분석', '채용 공고 요구 역량 분석',
          `활동 경험 ${data.records.length}개 분석`, '직무 관련 프로젝트 선별', '기업별 맞춤 문장 구성', '제출 서류 구성']} />
      </Panel>}
      {dialog === 'review' && <Review account={account} company={company} job={job} profile={profile} selected={draft.selected}
        edit={() => navigate('/profile', { ...source, returnTo: company.name, job: posting })} preview={view} close={close} submit={submit} />}
    </>}
  </main>
}
