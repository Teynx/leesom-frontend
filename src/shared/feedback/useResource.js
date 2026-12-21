import { useEffect, useState } from 'react'

export function useResource(load, revision) {
  const [result, setResult] = useState(null)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    const timer = setTimeout(async () => {
      try {
        const data = await load()
        if (active) setResult({ data, load, attempt, revision })
      } catch (error) {
        if (active) setResult(prev => ({ data:prev?.data, error, load, attempt, revision }))
      }
    }, 0)
    return () => { active = false; clearTimeout(timer) }
  }, [load, attempt, revision])

  const pending = result?.load !== load || result.attempt !== attempt || result.revision !== revision
  const retry = () => setAttempt(n => n + 1)
  return { data:result?.data, error:pending ? null : result?.error, pending, retry }
}
