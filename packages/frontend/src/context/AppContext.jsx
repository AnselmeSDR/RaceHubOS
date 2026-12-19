import { useState, useEffect, useCallback } from 'react'
import { SessionType } from '@racehubos/shared'

const KEYS = {
  theme: 'racehubos-theme',
  admin: 'racehubos-admin',
  sidebar: 'racehubos-sidebar',
  standings: 'racehubos-show-standings',
  freeTrack: 'racehubos-free-track',
  freeType: 'racehubos-free-type',
  balancingTrack: 'racehubos-balancing-track',
}

function loadBool(key, defaultValue) {
  const stored = localStorage.getItem(key)
  return stored !== null ? stored === 'true' : defaultValue
}

import { AppContext } from './AppContextValue.js'

export function AppProvider({ children }) {
  // Theme
  const [isDark, setIsDark] = useState(() => localStorage.getItem(KEYS.theme) === 'dark')
  const [isAdmin, setIsAdmin] = useState(() => loadBool(KEYS.admin, false))

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark')
      localStorage.setItem(KEYS.theme, 'dark')
    } else {
      document.documentElement.classList.remove('dark')
      localStorage.setItem(KEYS.theme, 'light')
    }
  }, [isDark])

  useEffect(() => {
    localStorage.setItem(KEYS.admin, isAdmin)
  }, [isAdmin])

  const toggleTheme = useCallback(() => setIsDark((prev) => !prev), [])
  const toggleAdmin = useCallback(() => setIsAdmin((prev) => !prev), [])

  // Sidebar
  const [sidebarPref, setSidebarPref] = useState(() => loadBool(KEYS.sidebar, true))

  const setSidebarOpen = useCallback(
    (value) => {
      const next = typeof value === 'function' ? value(sidebarPref) : value
      setSidebarPref(next)
      localStorage.setItem(KEYS.sidebar, next)
    },
    [sidebarPref]
  )

  // Standings
  const [standingsPref, setStandingsPref] = useState(() => loadBool(KEYS.standings, true))

  const toggleStandings = useCallback(() => {
    setStandingsPref((prev) => {
      const next = !prev
      localStorage.setItem(KEYS.standings, next)
      return next
    })
  }, [])

  // Free session preferences
  const [freeTrack, _setFreeTrack] = useState(() => localStorage.getItem(KEYS.freeTrack) || null)
  const [freeType, _setFreeType] = useState(() => localStorage.getItem(KEYS.freeType) || SessionType.PRACTICE)

  const setFreeTrack = useCallback((id) => {
    _setFreeTrack(id)
    if (id) localStorage.setItem(KEYS.freeTrack, id)
  }, [])

  const setFreeType = useCallback((type) => {
    _setFreeType(type)
    localStorage.setItem(KEYS.freeType, type)
  }, [])

  // Balancing session preferences
  const [balancingTrack, _setBalancingTrack] = useState(() => localStorage.getItem(KEYS.balancingTrack) || null)

  const setBalancingTrack = useCallback((id) => {
    _setBalancingTrack(id)
    if (id) localStorage.setItem(KEYS.balancingTrack, id)
  }, [])

  // Race override: SessionContext calls setSessionActive
  const [sessionActive, setSessionActive] = useState(false)
  const [previousActive, setPreviousActive] = useState(sessionActive)
  if (previousActive !== sessionActive) {
    setPreviousActive(sessionActive)
    setStandingsPref(!sessionActive)
  }
  const sidebarOpen = sessionActive ? false : sidebarPref
  const showStandings = standingsPref

  return (
    <AppContext.Provider
      value={{
        // Theme
        isDark,
        toggleTheme,
        isAdmin,
        toggleAdmin,
        // Sidebar
        sidebarOpen,
        setSidebarOpen,
        // Standings
        showStandings,
        toggleStandings,
        // Free session
        freeTrack,
        setFreeTrack,
        freeType,
        setFreeType,
        // Balancing session
        balancingTrack,
        setBalancingTrack,
        // Session active (called by SessionContext)
        setSessionActive,
      }}
    >
      {children}
    </AppContext.Provider>
  )
}
