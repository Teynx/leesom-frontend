import { useCallback, useRef, useState } from 'react'
import { useResource } from '../shared/feedback/useResource'
import { ErrorState, Spinner } from '../shared/feedback'
import Documents from '../documents/Documents'
import { draftKey, generate, material, keys, types } from '../documents/generate'
import { fromSaved } from './savedDocuments'

const contentKey = rows => JSON.stringify(rows.map(r=>[r.title,r.text,r.selected,r.contribution]))
const templates = ['resume_v1','cover_v1','portfolio_v1']
export default function AccountDocuments(props) {
  const { api } = props
  const load = useCallback(()=>Promise.all([api.call('documents'),api.call('applications')]),[api])
  const { data, error, retry } = useResource(load)
  if (!data) return <main className="report"><h1>지원 서류</h1>{error ? <ErrorState error={error} retry={retry} /> : <Spinner label="지원 서류 불러오는 중" />}</main>
  return <Editions {...props} documents={data[0]} applications={data[1]} />
}

function Editions({ api, documents, applications, cache, ...props }) {
  const { list, profile, status, query } = props
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState(null)
  const editions = useRef([...documents])
  const lock = useRef(false)
  const [initial] = useState(() => {
    const jobs = new Map(list.flatMap(c=>c.jobs.map(j=>[j.id,[c,j]])))
    const versions = {}
    for (const d of documents.toReversed()) {
      const pair = jobs.get(d.job_id)
      if (!pair) continue
      const [company, job] = pair
      const key = draftKey(company,job)
      const index = templates.indexOf(d.template)
      if (index < 0) continue
      const version = versions[key] ??= { ...generate(material(profile,status,company),company,job),selected:[] }
      if (!version.selected.includes(index)) version.selected.push(index)
      version[keys[index]] = d.fields.sections ?? fromSaved(d.fields,index,company,job)
    }
    for (const [key,draft] of cache) versions[key] = draft
    if (query.has('contact')) {
      const c = list.find(c=>c.name===query.get('name'))
      const j = c?.jobs[Number(query.get('job'))]
      const key = j && draftKey(c,j)
      if (versions[key]) {
        const info = generate(material(profile,status,c),c,j).resume[0]
        versions[key] = { ...versions[key],resume:[info,...versions[key].resume.slice(1)] }
        cache.set(key,versions[key])
      }
    }
    const history = applications.toReversed().map(a=>{
      const [company, job] = jobs.get(a.job_id) ?? []
      return { jobId:a.job_id, name:company?.name ?? '마감 공고', job:job?.title, date:new Date(a.created_at).toLocaleDateString('ko-KR'),
        files:a.documents.map(ref=>types[templates.indexOf(documents.find(d=>d.document_id===ref.id && d.version===ref.version)?.template)] ?? '저장본') }
    })
    return { versions, history }
  })

  async function persist(job, draft, apply = false) {
    if (lock.current) return false
    lock.current = true
    setBusy(true)
    setError(null)
    try {
      const refs = []
      for (const i of draft.selected) {
        const template = templates[i]
        const latest = editions.current.find(d=>d.job_id===job.id && d.template===template)
        const sections = draft[keys[i]]
        if (latest?.fields.sections && contentKey(latest.fields.sections) === contentKey(sections)) {
          refs.push({ id:latest.document_id,version:latest.version })
          continue
        }
        const result = await api.call('documents',{ jobId:job.id, template, sections,
          id:latest?.document_id, version:latest?.version ?? 0 })
        editions.current.unshift({ job_id:job.id,template,document_id:result.id,...result })
        refs.push({ id:result.id,version:result.version })
      }
      if (apply) await api.call('applications',{jobId:job.id,documents:refs})
      return true
    } catch(e) { setError(e); return false }
    finally { lock.current=false; setBusy(false) }
  }
  return <>
    <ErrorState inline error={error} />
    {busy && <div className="saving-account"><Spinner label="서류 저장 중" /></div>}
    <Documents {...props} account={{ ...initial, cache, persist, busy, error }} />
  </>
}
