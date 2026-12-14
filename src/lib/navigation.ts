// Open another screen. In the laptop app each screen is its own window; on the
// tablet (plain browser) there's only one tab, so switch page within it instead.
export function openScreen(route: string) {
  if (window.electronAPI) {
    window.electronAPI.openScreen(route)
  } else {
    window.location.hash = route.startsWith('/') ? route : `/${route}`
  }
}

export const isTablet = () => !window.electronAPI
