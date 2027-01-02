import { create } from 'zustand'

type Theme = 'dark' | 'light' | 'system'

const themeKey = 'pulse-theme'

function readTheme(): Theme {
  try {
    const theme = localStorage.getItem(themeKey)
    if (theme === 'dark' || theme === 'light' || theme === 'system') return theme
  } catch {
    // Storage can be disabled by browser privacy or sandbox settings.
  }
  return 'dark'
}

interface UIState {
  sidebarCollapsed: boolean
  toggleSidebar: () => void
  mobileOpen: boolean
  setMobileOpen: (open: boolean) => void
  theme: Theme
  setTheme: (theme: Theme) => void
}

export const useUIStore = create<UIState>((set) => ({
  sidebarCollapsed: false,
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  mobileOpen: false,
  setMobileOpen: (open) => set({ mobileOpen: open }),
  theme: readTheme(),
  setTheme: (theme) => {
    set({ theme })
    try {
      localStorage.setItem(themeKey, theme)
    } catch {
      // Keep the chosen theme for this session even if persistence fails.
    }
  },
}))
