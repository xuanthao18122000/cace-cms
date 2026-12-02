import { Monitor, Moon, Sun } from 'lucide-react'
import { DropdownMenu, IconButton, MenuItem, type IconType } from '@/components/ui'
import { setTheme, useThemeChoice, type ThemeChoice } from './theme'

const CHOICES: { value: ThemeChoice; label: string; icon: IconType }[] = [
  { value: 'light', label: 'Sáng', icon: Sun },
  { value: 'dark', label: 'Tối', icon: Moon },
  { value: 'system', label: 'Theo hệ thống', icon: Monitor },
]

export function ThemeToggle() {
  const choice = useThemeChoice()
  const current = CHOICES.find((c) => c.value === choice) ?? CHOICES[2]
  return (
    <DropdownMenu
      label="Giao diện"
      trigger={({ open, toggle }) => <IconButton plain icon={current.icon} label="Giao diện sáng / tối" aria-haspopup="menu" aria-expanded={open} onClick={toggle} />}
    >
      {CHOICES.map((c) => (
        <MenuItem key={c.value} icon={c.icon} checked={c.value === choice} onSelect={() => setTheme(c.value)}>
          {c.label}
        </MenuItem>
      ))}
    </DropdownMenu>
  )
}
