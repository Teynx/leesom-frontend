import test from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'vite'
import { fillExampleDocuments, trackRequest } from '../src/account/exampleTrack.js'
import { journey } from '../src/account/journey.js'
import { fromSaved } from '../src/account/savedDocuments.js'
import { sample } from '../src/profile/sample.js'
import { experienceRows } from '../src/documents/pagination.js'
import { emptyProgress, exampleRecord } from '../src/track/progress.js'
import { defaultPlan } from '../src/simulation/forecast.js'

test('production bundle includes original post-login pages, team matching and editor',async()=>{
  const bundle=await build({logLevel:'silent',build:{write:false}})
  const paths=bundle.output.flatMap(o=>Object.keys(o.modules??{}))
  for(const name of ['simulation/Simulation','track/Track','track/TeamMatching','track/Condition','track/ActivityRecord','companies/Companies','diagnosis/Diagnosis','documents/Documents','documents/Editor','documents/Review','report/Report','account/PersonalReport']){
    assert.ok(paths.some(path=>path.endsWith('/src/'+name+'.jsx')),name)
  }
})
const point={companies:0,jobs:0,fits:{}}
const market={rows:[],growth:{simulation:{schedule:[],demand:[]},baseline:{...point,competencies:[],representatives:[]},
  timeline:{history:Array(13).fill(point),forecasts:Array(13).fill(point)}}}
test('personal plans handle variable months, optional tasks and empty favorites',()=>{
  const me={favorites:[],profile:{...sample,job:'프론트엔드 개발자',experiences:[]},quick:{job:'프론트엔드 개발자'},quickReport:{score:55},activities:[]}
  for(const [period,total] of [[1,2],[4,6],[6,9],[12,15]]){
    const progress={...emptyProgress(),schedule:{contest:1},records:{contest:exampleRecord('contest',1)},moods:{1:[20,40,60,80,90]}}
    const model=journey(me,market,{contests:[]},{track:{...defaultPlan,period},periods:{[period]:progress}})
    assert.equal(model.status.total,total)
    assert.equal(model.history.length,period+1)
    assert.equal(model.current.score,61)
    assert.equal(model.projections[0].score,61)
    assert.equal(model.projections.length,13)
    assert.match(model.items.contest.name,/프론트엔드/)
    assert.deepEqual(model.history[1].mood,progress.moods[1])
    assert.equal(model.current.costs[3],20000)
  }
})
test('old resume converts dates and school without shifting fields',()=>{
  const items=fromSaved({...sample,degree:'대학교',projects:sample.experiences},0,{name:'가상',group:0,focus:['기획']},{title:'기획'})
  assert.match(items.find(r=>r.title==='학력').text,/^한국미래대학교 · 경영학과 · 졸업예정/)
  const row=experienceRows(items.find(r=>r.title==='대외활동').text)[0]
  assert.equal(row.period,'2025.03 ~ 2025.08')
})

const exampleMarket={...market,rows:[{id:'c01',name:'가상기업',industry:'정보기술',
  jobs:[{id:'j1',title:'개발자',role:'프론트엔드 개발자',requirements:{skills:['JavaScript']},fit:{score:63}}]}]}
const exampleMe={profile:{...sample,job:'프론트엔드 개발자',experiences:[]},isTestAccount:true,activities:[],favorites:[]}
const modelFor=me=>journey(me,exampleMarket,{contests:[]})

test('only test accounts with a selected duration of six months or more get examples',async()=>{
  const me={...exampleMe,growth:{exampleJobId:'j1',periods:{}}}
  for(let period=1;period<=12;period++){
    const draft={...defaultPlan,period}
    const model=modelFor(me)
    assert.deepEqual(trackRequest({...me,isTestAccount:false},model,draft),{track:draft,draft})
    const body=trackRequest(me,model,draft)
    assert.deepEqual(body.track,draft)
    assert.deepEqual(body.draft,draft)
    if(period<6){
      assert.deepEqual(body,{track:draft,draft})
      await fillExampleDocuments({call:()=>assert.fail('short track must not load or create documents')},me,{plan:draft})
      continue
    }
    assert.equal(body.period,period)
    assert.equal(Object.keys(body.progress.records).length,9)
    assert.deepEqual(Object.keys(body.progress.moods),['1','2','3','4','5','6'])
    const active=modelFor({...me,growth:{track:draft,periods:{[period]:body.progress}}})
    assert.equal(active.history.length,period+1)
    assert.equal(active.status.done,9)
    assert.ok(active.history.slice(7).every(m=>!m.mood && !m.activities.length))
  }
})

test('long tracks keep their own edits and leave rescheduled tasks after month six pending',()=>{
  const draft={...defaultPlan,period:12}
  const saved={...emptyProgress(),moods:{8:[1,2,3,4,5]},schedule:{contest:8}}
  const me={...exampleMe,growth:{track:defaultPlan,periods:{12:saved}}}
  const body=trackRequest(me,modelFor(me),draft)
  assert.equal(body.progress.records.contest,undefined)
  assert.equal(body.progress.schedule.contest,8)
  assert.deepEqual(body.progress.moods[8],saved.moods[8])
})

test('six-month test accounts fill missing data without replacing edits',()=>{
  const draft=defaultPlan
  const model=modelFor(exampleMe)
  const body=trackRequest(exampleMe,model,draft)
  assert.equal(body.track.period,6)
  assert.deepEqual(body.example,{jobId:'j1',companies:['c01']})
  const {records,moods}=body.progress
  assert.equal(Object.keys(records).length,9)
  assert.equal(Object.keys(moods).length,6)
  assert.match(records.contest.name,/프론트엔드/)
  assert.ok(Object.values(records).every(r=>r.solution && r.achievement && r.tools && r.summary && r.skills))
  assert.equal(body.progress.team,null)
  const saved={...body.progress,records:{contest:{...records.contest,content:'원래 기록'}},checks:{team:false},moods:{2:[1,2,3,4,5]}}
  const me={...exampleMe,growth:{track:draft,periods:{6:saved}}}
  const next=trackRequest(me,modelFor(me),draft)
  assert.equal(next.progress.records.contest.content,'원래 기록')
  assert.deepEqual(next.progress.moods[2],saved.moods[2])
  assert.deepEqual(next.progress.checks,saved.checks)
  assert.equal(Object.keys(saved.records).length,1)
})

test('report and three saved editions use completed activities, retries preserve existing versions',async()=>{
  const body=trackRequest(exampleMe,modelFor(exampleMe),defaultPlan)
  const me={...exampleMe,favorites:['c01'],growth:{track:body.track,periods:{6:body.progress},exampleJobId:'j1'}}
  const model=modelFor(me)
  assert.equal(model.status.done,9)
  assert.ok(model.history.slice(1).every(m=>m.mood.length===5 && m.activities.length))
  const docs=[]
  let fail=true
  const api={async call(path,input){
    assert.equal(path,'documents')
    if(!input) return docs
    if(fail && input.template==='cover_v1') throw Error('retry')
    docs.push({...input,job_id:input.jobId})
  }}
  await assert.rejects(fillExampleDocuments(api,me,model),/retry/)
  assert.equal(docs.length,2)
  docs[0].sections[0].text='내가 수정한 내용'
  fail=false
  await fillExampleDocuments(api,me,model)
  await fillExampleDocuments(api,me,model)
  assert.equal(docs.length,3)
  assert.equal(docs[0].sections[0].text,'내가 수정한 내용')
  const cover=docs.find(d=>d.template==='cover_v1').sections
  assert.equal(cover.length,6)
  assert.ok(cover.every(row=>row.text.length>100 && row.text.length<=500 && !row.text.includes('undefined')))
  assert.match(cover[3].text,/팀원 4명/)
})
