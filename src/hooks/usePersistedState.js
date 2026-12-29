import { useState, useEffect } from 'react'

const STORAGE_KEY = 'kol-monitor-state'

export function persist(key, value) {
  try {
    const stored = sessionStorage.getItem(STORAGE_KEY)
    const obj = stored ? JSON.parse(stored) : {}
    obj[key] = value
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(obj))
  } catch { /* storage unavailable */ }
}

export default function usePersistedState(key, defaultValue) {
  const [value, setValue] = useState(() => {
    try {
      const stored = sessionStorage.getItem(STORAGE_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        if (key in parsed) return parsed[key]
      }
    } catch { /* storage unavailable */ }
    return defaultValue
  })

  useEffect(() => { persist(key, value) }, [key, value])

  return [value, setValue]
}
