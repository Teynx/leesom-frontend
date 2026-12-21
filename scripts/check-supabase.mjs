// No account creation. Origin is sent only to Supabase, never fetched.
import assert from 'node:assert/strict'
import { loadEnv } from 'vite'
import { endpoint } from '../src/lib/supabase.js'

const { VITE_SUPABASE_URL } = loadEnv('production', process.cwd())
const url = VITE_SUPABASE_URL?.trim() ? VITE_SUPABASE_URL.trim().replace(/\/+$/, '') + '/functions/v1/naeip/' : endpoint
for (const origin of ['http://localhost:5173', 'https://leesom-frontend.vercel.app']) {
  async function check(path, method, extra = {}, body) {
    const response = await fetch(url + path, {
      method, headers:{ Origin:origin, ...extra }, body:JSON.stringify(body), redirect:'error', signal:AbortSignal.timeout(30000),
    })
    assert.ok(['*',origin].includes(response.headers.get('access-control-allow-origin')))
    assert.equal(response.status, method === 'OPTIONS' ? 204 : 200, path)
    return response
  }
  const preflight = await check('profile','OPTIONS',{
    'Access-Control-Request-Method':'PUT', 'Access-Control-Request-Headers':'authorization,content-type',
  })
  assert.match(preflight.headers.get('access-control-allow-methods'),/PUT/i)
  for (const header of ['authorization','content-type']) {
    assert.ok(preflight.headers.get('access-control-allow-headers').toLowerCase().includes(header))
  }
  assert.equal((await (await check('health','GET')).json()).version,1)
  const quick = { job:'콘텐츠 마케팅', experience:2, outcome:1, skills:['GA4','Figma'], credentials:['어학 성적'], portfolio:1 }
  const preview = await check('preview','POST',{ 'Content-Type':'application/json' },{ quick })
  assert.equal((await preview.json()).score,55)
  console.log(origin, 'Supabase health, CORS, preview OK')
}

const headers = { 'Content-Type':'application/json' }
async function preview(body) {
  const res = await fetch(url + 'preview', { method:'POST', headers, body:JSON.stringify(body), redirect:'error', signal:AbortSignal.timeout(30000) })
  assert.equal(res.status,200)
  return res.json()
}
const job = '반도체 공정 엔지니어'
const quick = { job, experience:0, outcome:0, skills:['식각'], credentials:[], portfolio:1 }
assert.equal((await preview({quick})).score,15)
const profile = {
  name:'테스트', job, degree:'대학교', birthYear:2000, school:'가상대학교', major:'전자공학과', region:'서울',
  grade:3.4, scale:4.5, graduation:'졸업예정', industry:'제조·반도체', size:'중견기업', salary:null,
  skills:quick.skills, languages:[], certificates:[], hours:15, period:6, budget:500000,
  experiences:[{name:'공정 실습', type:'프로젝트', role:'실험', start:'2025-01', end:'2025-02', summary:'식각 실습', tags:['식각']}],
}
assert.equal((await preview({profile})).companies,2)
assert.equal((await preview({profile:{...profile,grade:2.5}})).companies,1)
console.log('Supabase specialty, profile, GPA criteria OK')
