import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createApi, endpoint } from '../src/lib/supabase.js'
import { quickReport } from '../src/diagnosis/quick.js'
import { demoKey, selectDemoAccount } from '../src/lib/demo.js'

const quick = { job:'콘텐츠 마케팅', experience:2, outcome:1, skills:['GA4','Figma'], credentials:['어학 성적'], portfolio:1 }
const pair = { access_token:'one', refresh_token:'two', expires_in:3600 }
const json = (data, status = 200) => Response.json(data, { status })
const denied = () => json({ error:'unauthorized' }, 401)
function setup(handler) {
  const records = new Map()
  const storage = { getItem:k => records.get(k), setItem:(k,v) => records.set(k,v), removeItem:k => records.delete(k) }
  const calls = []
  async function request(url, options) {
    assert.equal(options.credentials, 'omit')
    assert.ok(url.startsWith(endpoint))
    const path = url.slice(endpoint.length)
    const { method, headers, body } = options
    const entry = { path, method, token:headers.Authorization, data:body && JSON.parse(body) }
    calls.push(entry)
    if (path === 'login') return json(pair)
    if (path === 'me' && !handler) return json({ revision:3 })
    if (path === 'logout') return json({ loggedOut:true })
    return handler(entry)
  }
  return { calls, records, storage, request }
}

test('공개 요청은 키 없이 보내고 인증 후 서버 revision으로 간편 진단을 저장한다', async () => {
  const config = setup(({ path, data }) => {
    if (path === 'me') return json({ revision:3, profile:{ name:'가상' } })
    if (path === 'quick') return json({ revision:4, quick:data.quick, quickReport:quickReport(data.quick) })
    return json({})
  })
  const api = createApi(config)
  await api.preview(quick)
  await api.signup({ handle:'mock_user', password:'example!' })
  const me = await api.login({ handle:'mock_user', password:'example!' }, quick)
  assert.equal(me.revision,4)
  assert.equal(me.profile.name,'가상')
  assert.equal(me.quickReport.score,55)
  assert.deepEqual(config.calls.slice(0,3).map(c => c.token),[undefined,undefined,undefined])
  assert.deepEqual(config.calls.at(-1), { path:'quick', method:'PUT', data:{ revision:3, quick }, token:'Bearer one' })
  assert.deepEqual(JSON.parse([...config.records.values()][0]),{ access_token:'one',refresh_token:'two' })
  const restored = createApi(config)
  assert.equal((await restored.call('me')).revision,3)
  await restored.logout()
  assert.equal(config.records.size,0)
  await assert.rejects(restored.call('me'),{status:401})
})

test('동시 만료는 토큰을 한 번만 교체하고 두 요청을 재시도한다', async () => {
  const config = setup(async ({ path, token }) => {
    if (path === 'me') return json({})
    if (path === 'refresh') return json({ access_token:'new',refresh_token:'rotated' })
    return token === 'Bearer new' ? json(path) : denied()
  })
  const api = createApi(config)
  await api.login({})
  assert.deepEqual(await Promise.all(['companies','documents'].map(p => api.call(p))),['companies','documents'])
  assert.equal(config.calls.filter(c => c.path === 'refresh').length,1)
  assert.equal(JSON.parse([...config.records.values()][0]).refresh_token,'rotated')
})

test('수정 충돌은 자동으로 덮어쓰지 않고 만료된 세션은 지운다', async () => {
  let expired = 0
  const config = setup(({ path }) => path === 'me' ? json({}) : path === 'favorite' ?
    json({ error:'revision_conflict' },409) : denied())
  const api = createApi({ ...config, expired:() => expired++ })
  await api.login({})
  await assert.rejects(api.call('favorite',{ revision:1, id:'c001', selected:true }),{ status:409, code:'revision_conflict' })
  assert.equal(config.calls.filter(c => c.path === 'favorite').length,1)
  assert.equal(api.hasSession(),true)
  await assert.rejects(api.call('report'),{status:401})
  assert.equal(expired,1)
  assert.equal(config.records.size,0)
})

test('이전 계정에서 늦게 받은 오류로 새 계정에 쓰기를 재시도하지 않는다', async () => {
  let respond
  const config = setup(({ path }) => path === 'me' ? json({}) : new Promise(resolve => { respond = resolve }))
  const api = createApi(config)
  await api.login({})
  const save = api.call('profile',{ revision:0 })
  await api.logout()
  await api.login({})
  respond(denied())
  await assert.rejects(save,{status:401})
  assert.equal(api.hasSession(),true)
  assert.equal(config.calls.filter(c => c.path === 'profile').length,1)
})

test('네트워크 실패를 로그인 성공으로 간주하지 않는다', async () => {
  const api = createApi({ request:async () => { throw new Error('offline') } })
  await assert.rejects(api.login({}),{code:'network'})
  assert.equal(api.hasSession(),false)
})

test('화면에 표시하는 점수와 보완 순서는 서버 결과를 따른다', () => {
  const report = quickReport(quick,{ score:60, items:[{label:'기술 활용',points:15,max:25}] })
  assert.equal(report.score,60)
  assert.equal(report.items[2].points,15)
  assert.equal(report.priorities[0].label,'성과 기록')
  assert.equal(report.items[2].detail,'GA4, Figma')
})

test('예시 화면은 계정별로 분리하고 기존 로그인 표시를 인증으로 사용하지 않는다', () => {
  selectDemoAccount('a')
  const key = demoKey('naeipfit.profile.v1')
  selectDemoAccount('b')
  assert.notEqual(demoKey('naeipfit.profile.v1'), key)
  assert.equal(createApi({ storage:{ getItem:() => 'true' } }).hasSession(),false)
})

test('시간 초과와 잘못된 서버 응답을 네트워크 오류와 구분한다', async () => {
  const timeout = createApi({ request:async () => { throw new DOMException('timeout', 'TimeoutError') } })
  await assert.rejects(timeout.catalog(), { code:'timeout' })
  for (const response of [new Response('<html></html>', { status:502 }), json(null)]) {
    const api = createApi({ request:async () => response })
    await assert.rejects(api.catalog(), { code:'invalid_response', status:response.status })
  }
})

test('서류 저장 충돌 시 오류 코드를 유지하고 자동 재저장하지 않는다', async () => {
  const config = setup(({ path }) => path === 'me' ? json({}) : json({ error:'version_conflict' },409))
  const api = createApi(config)
  await api.login({})
  await assert.rejects(api.call('documents',{ version:1 }), { code:'version_conflict', status:409 })
  assert.equal(config.calls.filter(c => c.path === 'documents').length,1)
  assert.ok(api.hasSession())
})

test('가입 시 초기 저장을 놓치면 인증 후 빈 계정에만 재시도한다', async () => {
  const profile = { name:'가상', job:quick.job }
  const config = setup(({path,data}) => {
    if (path === 'me') return json({revision:0,profile:null})
    if (path === 'profile') return json({revision:1,profile:data.profile})
    if (path === 'quick') return json({revision:2,quick:data.quick})
  })
  const api = createApi(config)
  const me = await api.login({},undefined,{profile,quick})
  assert.deepEqual(me,{profile,quick,revision:2})
  assert.equal(config.calls.at(-1).data.revision,1)
  const existing = setup(() => json({revision:1,profile,quick}))
  await createApi(existing).login({},undefined,{profile,quick})
  assert.deepEqual(existing.calls.map(c=>c.path),['login','me'])
})
