import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'

function ConnectionCheck() {
  const [status, setStatus] = useState('Supabase 연결 확인 중...')

  useEffect(() => {
    // 존재하지 않는 테이블을 조회해서 서버 응답을 확인한다.
    // PGRST205(테이블 없음)가 오면 URL과 키가 정상이라는 뜻이다.
    supabase
      .from('__connection_test__')
      .select('*')
      .then(({ error }) => {
        if (!error || error.code === 'PGRST205') {
          setStatus('✅ Supabase 연결 성공')
        } else {
          setStatus(`❌ 연결 실패: ${error.message}`)
        }
      })
  }, [])

  return (
    <main>
      <h1>Hello, React!</h1>
      <p>기본 페이지입니다.</p>
      <p>{status}</p>
    </main>
  )
}

export default ConnectionCheck
