import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import { ErrorState, Spinner } from '../shared/feedback'
import { useResource } from '../shared/feedback/useResource'
import PageSkeleton from './PageSkeletons'
import { conditions, journey } from './journey'
import { fillExampleDocuments, trackRequest } from './exampleTrack'
import Profile from '../profile/Profile'
import { identity, blankProfile } from '../profile/model'
import { sample } from '../profile/sample'
import Diagnosis from '../diagnosis/Diagnosis'
import { quickReport } from '../diagnosis/quick'
import Companies from '../companies/Companies'
import { catalog, favorites } from '../companies/catalog'
import Simulation from '../simulation/Simulation'
import { defaultPlan } from '../simulation/forecast'
import Track from '../track/Track'
import { emptyProgress, finishDemo, statusFor } from '../track/progress'
import { Demo } from '../track/Dialogs'
import Report from '../report/Report'
import PersonalReport from './PersonalReport'
import Documents from '../documents/Documents'
import AccountDocuments from './AccountDocuments'
import { notifications } from '../shared/settings'
import { selectDemoAccount } from '../lib/demo'
import { Activity } from './Growth'
import './account.css'

export default function AccountPages(props) {
  const { api, me, title, path } = props
  const load = useCallback(() => Promise.all([api.catalog(), api.call('companies?growth=1')]), [api])
  const resource = useResource(load)
  useEffect(() => { selectDemoAccount(me.user_id) }, [me.user_id])
  if (!resource.data) return <div className="report-page"><main className="report">
    {resource.error ? <ErrorState error={resource.error} retry={resource.retry} /> : <PageSkeleton path={path} title={title} />}
  </main></div>
  return <Workspace {...props} records={resource.data} />
}

function Workspace({ api, me, setMe, path, title, navigate, query, logout, Sidebar, Header, open, setMenu, records }) {
  const [dictionary, initialMarket] = records
  const [market,setMarket] = useState(initialMarket)
  const [profile,setProfile] = useState(() => ({ ...blankProfile, job:me.quick?.job ?? '', skills:me.quick?.skills ?? [], ...me.profile }))
  const [draft,setDraft] = useState(me.growth?.draft ?? conditions(profile))
  const [example,setExample] = useState(null)
  const [demo,setDemo] = useState(false)
  const [toast,notify] = useState('')
  const [pending,setPending] = useState('')
  const [failure,setFailure] = useState(null)
  const [reload,setReload] = useState(false)
  const [sessionDrafts] = useState(() => new Map())
  const lock = useRef(false)
  const personal = useMemo(() => journey(me, market, dictionary), [me, market, dictionary])
  const practice = !!example
  const person = example?.profile ?? me.profile ?? profile
  const caption = identity(person)
  const { plan, progress, status, list, selected } = example ? demoModel(example) : personal
  const simulation = example?.draft ?? draft
  const busy = !!pending || reload
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => notify(''),2600)
    return () => clearTimeout(timer)
  },[toast])

  async function refresh(afterRefresh) {
    setReload(true)
    try {
      const [latest,rows] = await Promise.all([api.call('me'), api.call('companies?growth=1')])
      setMarket(rows)
      setMe(latest)
      setFailure(null)
      if (typeof afterRefresh === 'function') await afterRefresh(latest,rows)
      return true
    } catch(error) { setFailure({ error, retry:()=>refresh(afterRefresh) }); return false }
    finally { setReload(false) }
  }
  async function commit(key, route, body, after, sync = true) {
    if (lock.current || reload) return false
    lock.current = true
    setPending(key)
    setFailure(null)
    try {
      const result = await api.call(route, { ...body, revision:me.revision })
      if (sync && !(await refresh((latest,rows)=>after?.(result,latest,rows)))) return false
      if (!sync) {
        setMe(prev => ({ ...prev, revision:result.revision, growth:{ ...prev.growth, ...body } }))
        after?.(result)
      }
      return true
    } catch (error) {
      setFailure({ error, retry:error.status === 409 ? refresh : () => commit(key,route,body,after,sync) })
      return false
    } finally { lock.current = false; setPending('') }
  }
  const saveDraft = useEffectEvent(() => commit('draft','growth',{draft},null,false))
  // Debounce range changes. Track creation also sends the draft in the same revision.
  useEffect(() => {
    if (practice || !me.profile || busy || failure || draft === me.growth?.draft) return
    const saved = me.growth?.draft ?? conditions(me.profile)
    if (['period','hours','budget'].every(k => saved[k] === draft[k])) return
    const timer = setTimeout(saveDraft,650)
    return () => clearTimeout(timer)
  },[draft,practice,busy,me,failure])

  function stage(key) {
    if (key === 'logout') return logout()
    if (key === 'restore') { setExample(null); navigate(personal.plan ? '/track' : '/diagnosis'); return }
    if (key === 'finish') { setDemo(true); return }
    setExample(exampleState(key === 'created' ? defaultPlan : null))
    navigate(key === 'sample' ? '/profile' : key === 'initial' ? '/diagnosis' : '/track')
  }
  function update(next) {
    if (practice) { setExample({ ...example, progress:next }); return true }
    const payload = { track:plan, period:plan.period, progress:next }
    return commit('progress','growth',payload)
  }
  function toggle(name) {
    if (practice) {
      const liked = example.interests
      setExample({ ...example, interests:liked.includes(name) ? liked.filter(n=>n!==name) : [...liked,name] })
      return
    }
    const id = list.find(c=>c.name===name).id
    commit('favorite','favorite',{ id, selected:!me.favorites.includes(id) })
  }
  function save(next) {
    const back = query.get('returnTo')
    const done = () => {
      if (window.location.pathname !== '/profile') return
      if (back) navigate('/documents',{ name:back, job:query.get('job'), edit:1, contact:1 })
      else navigate('/diagnosis',{ analyze:1, detail:1 })
    }
    if (practice) { setExample({ ...example, profile:next, draft:conditions(next) }); done(); return }
    commit('profile','profile',{ profile:next }, result => {
      setProfile({ ...blankProfile,...result.profile })
      setDraft(conditions(result.profile))
      done()
    })
  }
  function createTrack() {
    const done = () => { if (window.location.pathname === '/simulation') navigate('/track') }
    if (practice) {
      setExample({ ...example, plan:simulation, progress:plan?.period === simulation.period ? progress : emptyProgress() })
      done()
      return
    }
    const body = trackRequest(me, personal, draft)
    if (!body.example) return commit('track','growth',body,done)
    commit('track','growth',body,async (_,latest,rows)=>{
      setDraft(latest.growth.draft)
      if (window.location.pathname === '/simulation') navigate('/report')
      await fillExampleDocuments(api,latest,journey(latest,rows,dictionary))
    })
  }
  const seen = example?.seen ?? me.growth?.seen ?? []
  const items = notifications(status,progress)
  const alerts = { items, seen, unread:items.some(i=>!seen.includes(i.id)), mark(ids) {
    const next = [...new Set([...seen,...ids])]
    if (practice) setExample({ ...example, seen:next })
    else if (me.profile) commit('seen','growth',{ seen:next },null,false)
  } }
  function content() {
    const common = { navigate, query, caption, notify, status, list, selected }
    if (path === '/profile') return <Profile profile={practice ? person : profile} quick={practice ? null : me.quick}
      returning={query.has('returnTo')} save={practice ? value=>setExample({...example,profile:value}) : setProfile}
      finish={save} busy={busy} saving={pending==='profile'} tags={practice ? null : dictionary.tags} />
    if (!practice && path === '/diagnosis' && me.quick && (query.has('quick') || !me.profile)) return <>
      {me.profile && <div className="account-return"><button className="text-action" onClick={()=>navigate('/diagnosis')}>상세 진단 보기</button></div>}
      <Diagnosis profile={{ ...person, education:me.education, quick:me.quick, readiness:true }} report={quickReport(me.quick,me.quickReport)} navigate={navigate} />
    </>
    if (path === '/companies') return <Companies {...common} api={practice ? null : api} toggle={toggle} score={status?.score ?? personal.current?.score ?? 0} />
    if (!practice && !me.profile) return <main className="report fit-page"><h1>{title}</h1><button className="text-action" onClick={()=>navigate('/profile')}>상세 프로필 작성하기</button></main>
    if (path === '/diagnosis') return <Diagnosis {...common} profile={person} analyze={query.has('analyze')}
      account={practice ? null : personal} quick={me.quick} />
    if (path === '/simulation') return <Simulation {...common} plan={simulation} createTrack={createTrack}
      testAccount={!practice && me.isTestAccount}
      busy={busy} projections={practice ? undefined : personal.projections}
      setPlan={practice ? next=>setExample({ ...example,draft:next }) : setDraft} />
    if (path === '/track') return <Track {...common} practice={practice} person={person} plan={plan} progress={progress}
      update={update} setDemo={setDemo} edit={() => {
        if (plan) { if (practice) setExample({ ...example,draft:plan }); else setDraft(plan) }
        navigate('/simulation')
      }} legacy={!practice && me.activities.length > 0 && <details className="account-page"><summary>기존 주차별 일정 관리</summary>
        {me.activities.map(a => <Activity key={a.id} activity={a} contest={dictionary.contests.find(c=>c.id===a.id)}
          busy={busy} action={{ pending,errorFor:()=>null }} update={(route,body,key)=>commit(key,route,body)} />)}
      </details>} saveLegacy={(a,r,close)=>commit('activity','activity',{ id:a.id,week:a.week,record:{
        start:r.start.slice(0,7), end:r.end.slice(0,7),role:r.role,summary:r.summary,achievement:r.achievement,
        tags:dictionary.contests.find(c=>c.id===a.id).tags.filter(tag=>r.skills.split(/[,、]/).some(s=>s.trim()===tag)), contribution:r.contribution, solution:r.solution, tools:r.tools,
      }},close)} />
    if (path === '/report') return practice ? <Report notify={()=>navigate('/documents')} /> :
      <PersonalReport model={personal} profile={person} navigate={navigate} />
    if (path === '/documents') {
      const props = { ...common, profile:person, interests:selected.map(c=>c.name),
        exampleJobId:!practice && me.isTestAccount && me.growth?.exampleJobId }
      return practice ? <Documents {...props} /> : <AccountDocuments {...props} api={api} cache={sessionDrafts} current={personal.current} baseline={personal.initial} />
    }
  }
  return <div className="report-page" onKeyDown={event=>{ if(event.key==='Escape') setMenu(false) }}>
    <Sidebar path={path} navigate={navigate} track={plan && {...plan,job:person.job,example:practice}} status={status}
      open={open} close={()=>setMenu(false)} notify={notify} />
    <Header key={path} practice={practice} alerts={alerts} navigate={navigate} action={stage} person={person} title={title} openSidebar={()=>setMenu(true)} />
    {practice && <div className="account-return">예시 화면 · 내 계정 기록과 분리돼요.<button className="text-action" onClick={()=>stage('restore')}>내 계정으로 돌아가기</button></div>}
    {!practice && me.isTestAccount && me.growth?.exampleJobId && ['/report','/track','/documents'].includes(path) &&
      <div className="account-return">테스트 계정 · 6개월 활동과 지원 서류에 예시 데이터가 포함돼요.</div>}
    {failure && <div className="account-error"><ErrorState inline {...failure} /></div>}
    {pending && <div className="saving-account"><Spinner size={18} label="계정에 저장 중" /></div>}
    <div style={{display:'contents'}} inert={busy && (pending!=='draft' || path!=='/simulation') || undefined} key={String(practice)+path+query.toString()}>{content()}</div>
    {demo && <div className="report track-page menu-overlay"><Demo name={sample.name} close={()=>setDemo(false)} finish={()=>{
      const source = example?.plan?.period === 6 ? example : exampleState(defaultPlan)
      setExample({ ...source,progress:finishDemo(source.progress) })
      setDemo(false)
      navigate('/report')
    }} /></div>}
    {toast && <div role="status" className="toast">{toast}</div>}
  </div>
}

function exampleState(plan) {
  return { profile:sample, seen:[], interests:favorites, draft:defaultPlan, plan, progress:emptyProgress() }
}
function demoModel(example) {
  const {plan,progress} = example
  const status = plan && statusFor(plan.period,progress)
  const list = catalog(status)
  return { plan,progress,status,list,selected:example.interests.map(n=>list.find(c=>c.name===n)).filter(Boolean) }
}
