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
