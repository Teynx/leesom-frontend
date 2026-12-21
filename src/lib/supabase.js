// The public naeip gateway handles Auth itself. Never bundle a service key.
export const endpoint = (import.meta.env?.VITE_SUPABASE_URL?.trim() ||
  'https://zeoowamwwdeuugupsgtn.supabase.co').replace(/\/+$/, '') + '/functions/v1/naeip/'

const messages = {
  network: '서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.',
  timeout: '응답 시간이 길어졌어요. 잠시 후 다시 시도해 주세요.',
  invalid_response: '서버 응답을 확인할 수 없어요. 잠시 후 다시 시도해 주세요.',
  handle: '아이디는 영문, 숫자, 밑줄로 4~24자까지 입력해 주세요.',
  credentials_format: '비밀번호는 8자 이상, 최대 72바이트까지 입력해 주세요.',
  handle_unavailable: '이미 사용 중인 아이디예요.',
  invalid_credentials: '아이디와 비밀번호를 확인해 주세요.',
  unauthorized: '로그인이 만료됐어요. 다시 로그인해 주세요.',
  too_many_requests: '요청이 많아요. 잠시 후 다시 시도해 주세요.',
  quick_job: '직무는 150자 이내로 입력해 주세요.',
  experience_dates: '활동 기간을 확인해 주세요. 이번 달까지 등록할 수 있어요.',
  experience_fields: '활동명과 역할은 150자, 내용은 3,000자 이내로 입력해 주세요.',
  education: '나이, 학점과 희망 연봉을 확인해 주세요.',
  existing_period: '기존 활동이 끝나는 시점까지 기간을 늘려 주세요.',
  existing_eligibility: '등록된 활동의 재학 조건과 팀 인원을 확인해 주세요.',
  existing_limits: '등록된 활동에 필요한 주간 시간이나 예산이 부족해요.',
  contest_conditions: '공모전의 마감일과 참가 조건을 확인해 주세요.',
  plan: '준비 기간과 시간, 예산을 확인해 주세요.',
  profile_required: '먼저 상세 프로필을 저장해 주세요.',
  conflict: '이미 저장된 기록이에요. 새로고침해 확인해 주세요.',
  revision_conflict: '다른 곳에서 기록이 변경됐어요. 최신 기록을 확인한 뒤 수정 내용을 반영해 주세요.',
  version_conflict: '다른 곳에서 서류가 변경됐어요. 이 화면의 수정 내용은 그대로 남아 있어요.',
  already_completed: '이미 완료한 활동이에요. 새로고침해 확인해 주세요.',
}

export class ApiError extends Error {
  constructor(status, code) {
    super(messages[code] || (status === 400 ? '입력 항목과 길이를 확인해 주세요.' : '서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.'))
    this.status = status
    this.code = code
  }
}

export function createApi({ storage, request = fetch, expired = () => {} } = {}) {
  const key = 'naeipfit.session.' + endpoint
  let session, refreshing
  let generation = 0
  try {
    const saved = JSON.parse(storage?.getItem(key) ?? 'null')
    if (saved?.access_token && saved.refresh_token) session = saved
  } catch { /* 브라우저 저장이 차단된 경우 메모리만 사용한다. */ }

  function remember(tokens) {
    session = tokens && { access_token: tokens.access_token, refresh_token: tokens.refresh_token }
    try {
      if (session) storage?.setItem(key, JSON.stringify(session))
      else storage?.removeItem(key)
    } catch { /* 탭을 새로 열면 다시 로그인한다. */ }
  }

  async function send(path, body, token) {
    const method = body === undefined ? 'GET' : ['profile', 'favorite', 'quick', 'activity'].includes(path) ? 'PUT' : 'POST'
    try {
      const response = await request(endpoint + path, {
        method, credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(20000),
        headers: {
          ...(body !== undefined && { 'Content-Type': 'application/json' }),
          ...(token && { Authorization: 'Bearer ' + token }),
        },
        body: JSON.stringify(body),
      })
      let data
      try { data = await response.json() }
      catch (error) {
        if (error.name !== 'SyntaxError') throw error
        throw new ApiError(response.status, 'invalid_response')
      }
      if (!response.ok) throw new ApiError(response.status, data?.error)
      if (data == null) throw new ApiError(response.status, 'invalid_response')
      return data
    } catch (error) {
      if (error instanceof ApiError) throw error
      throw new ApiError(0, error.name === 'TimeoutError' ? 'timeout' : 'network')
    }
  }

  function clear() {
    generation++
    refreshing = null
    remember(null)
  }

  async function call(path, body) {
    const account = generation
    const before = session
    if (!before) throw new ApiError(401, 'unauthorized')
    try {
      const result = await send(path, body, before.access_token)
      if (account !== generation) throw new ApiError(401, 'unauthorized')
      return result
    } catch (error) {
      if (account !== generation || error.status !== 401) throw error
    }
    // Concurrent requests can receive 401 together. Rotate the pair once.
    try {
      if (session === before) {
        refreshing ??= send('refresh', { refresh_token: before.refresh_token })
          .then(tokens => { if (session === before) remember(tokens) })
          .finally(() => { if (account === generation) refreshing = null })
        await refreshing
      }
      if (!session || account !== generation) throw new ApiError(401, 'unauthorized')
      const result = await send(path, body, session.access_token)
      if (account !== generation) throw new ApiError(401, 'unauthorized')
      return result
    } catch (error) {
      if (account !== generation || error.status !== 401) throw error
      clear()
      expired()
      throw new ApiError(401, 'unauthorized')
    }
  }

  return {
    hasSession: () => !!session,
    preview: quick => send('preview', { quick }),
    catalog: () => send('catalog'),
    async signup(credentials) {
      await send('signup', credentials)
    },
    async login(credentials, quick, registration) {
      const tokens = await send('login', credentials)
      clear()
      remember(tokens)
      try {
        const me = await call('me')
        if (registration && !me.profile && me.revision === 0) {
          const saved = await call('profile', { profile:registration.profile, revision:0 })
          Object.assign(me, { profile:saved.profile, revision:saved.revision })
        }
        if (registration?.quick && !me.quick) quick = registration.quick
        if (quick) Object.assign(me, await call('quick', { quick, revision: me.revision }))
        return me
      } catch (error) {
        clear()
        throw error
      }
    },
    async logout() {
      try { if (session) await call('logout', {}) }
      finally { clear() }
    },
    call,
  }
}
