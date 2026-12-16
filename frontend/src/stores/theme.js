import { useColorScheme } from 'frappe-ui'

const { colorScheme, setColorScheme, toggleColorScheme } = useColorScheme()
export const theme = colorScheme

export function toggleTheme() {
  toggleColorScheme()
}

export function setTheme(value) {
  const schemes = ['light', 'dark', 'system']
  // No saved preference -> follow the OS colour scheme (same default as frappe-ui)
  const scheme = value || localStorage.getItem('theme') || 'system'
  setColorScheme(schemes.includes(scheme) ? scheme : 'system')
}
