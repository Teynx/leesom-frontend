import test from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'vite'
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
