import { useEffect, useRef, useState } from 'react'
import { daylight } from '../lib/daylight'

function applyTheme(dark: boolean) {
  const mode = dark ? 'dark' : 'light'
  document.documentElement.setAttribute('data-theme', mode)
  document.documentElement.setAttribute('data-mode', mode)
}

export interface Theme {
  /** The displayed mode (true = dark). Starts from local daylight, then follows
   *  the user once they toggle it. */
  dark: boolean
  /** Flip the mode by hand (the sun chip). Stops the automatic daylight flip. */
  toggle: () => void
}

/**
 * Theme control. Opens in the mode local daylight suggests (dark from sunset to
 * sunrise) and, until the user intervenes, flips itself live at each sunrise/
 * sunset. Clicking the sun chip toggles the mode by hand and from then on the
 * choice sticks — daylight no longer overrides it. Honours the ?sun= preview
 * seam for the opening mode.
 */
export function useTheme(): Theme {
  const [dark, setDark] = useState(() => daylight().night)
  const overridden = useRef(false)

  useEffect(() => {
    applyTheme(dark)
  }, [dark])

  useEffect(() => {
    let timer: number
    const tick = () => {
      const d = daylight()
      // Only auto-follow the sun while the user hasn't taken manual control.
      if (!overridden.current) setDark(d.night)
      // +1s past the transition so the recheck lands on the other side
      const wait = Math.max(d.nextChange.getTime() - Date.now(), 0) + 1000
      timer = window.setTimeout(tick, Math.min(wait, 2 ** 31 - 1))
    }
    tick()
    return () => clearTimeout(timer)
  }, [])

  const toggle = () => {
    overridden.current = true
    setDark(d => !d)
  }

  return { dark, toggle }
}
