import { useCallback, useEffect, useState } from 'react'
import { themes, type Theme } from '../config/themes'

const KEY = 'terminalcv-theme'

function initial(): Theme {
  try {
    const saved = localStorage.getItem(KEY)
    const found = themes.find((t) => t.id === saved)
    if (found) return found
  } catch {
    /* storage blocked: fall back to default */
  }
  return themes[0]
}

/** Current theme + a function that cycles to the next one. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(initial)

  useEffect(() => {
    document.documentElement.dataset.theme = theme.id
    try {
      localStorage.setItem(KEY, theme.id)
    } catch {
      /* ignore */
    }
  }, [theme])

  const cycle = useCallback(() => {
    setTheme((t) => themes[(themes.indexOf(t) + 1) % themes.length])
  }, [])

  return { theme, cycle }
}
