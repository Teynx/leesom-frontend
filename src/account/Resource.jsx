import { useEffect, useState } from 'react'

// Discard obsolete responses when the user changes screens or saves a new revision.
export default function Resource({ load, children }) {
  const [result, setResult] = useState(null)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    const timer = setTimeout(() => {
      load().then(data => { if (active) setResult({ data }) })
        .catch(e => { if (active) setResult({ error: e.message }) })
    }, 0)
    return () => { active = false; clearTimeout(timer) }
  }, [load, attempt])
  if (!result) return <p className="fit-note" role="status">기록을 불러오고 있어요.</p>
  if (result.error) return <div role="alert">{result.error}
    <button className="text-action" onClick={() => { setResult(null); setAttempt(attempt + 1) }}>다시 시도</button>
  </div>
  return children(result.data)
}
