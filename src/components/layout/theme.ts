import { useSyncExternalStore } from 'react'

export type ThemeChoice = 'light' | 'dark' | 'system'

/** Trùng với script đặt chế độ trước khi vẽ trong index.html */
const THEME_KEY = 'cace.cms.theme'
const media = window.matchMedia('(prefers-color-scheme: dark)')
const listeners = new Set<() => void>()

function read(): ThemeChoice {
  try {
    const v = localStorage.getItem(THEME_KEY)
    return v === 'light' || v === 'dark' ? v : 'system'
  } catch {
    return 'system'
  }
}

let choice = read()

function apply() {
  const root = document.documentElement
  const theme = choice === 'system' ? (media.matches ? 'dark' : 'light') : choice
  if (root.dataset.theme !== theme) {
    root.classList.add('theme-switching')
    root.dataset.theme = theme
    root.style.colorScheme = theme
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('theme-switching')))
  }
  // Thanh trình duyệt trên điện thoại cùng màu topbar
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', getComputedStyle(root).getPropertyValue('--card').trim())
}

apply()
media.addEventListener('change', apply)
window.addEventListener('storage', (e) => {
  // Đổi ở tab khác
  if (e.key !== THEME_KEY && e.key !== null) return
  choice = read()
  apply()
  listeners.forEach((l) => l())
})

export function setTheme(next: ThemeChoice) {
  choice = next
  try {
    if (next === 'system') localStorage.removeItem(THEME_KEY)
    else localStorage.setItem(THEME_KEY, next)
  } catch {
    // Không lưu được (chế độ riêng tư): vẫn đổi cho phiên này
  }
  apply()
  listeners.forEach((l) => l())
}

export function useThemeChoice() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => choice,
  )
}
