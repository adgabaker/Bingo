declare interface Window {
  electronAPI?: {
    openScreen: (route: string) => void
    endSession: () => void
  }
}

declare const __APP_VERSION__: string
