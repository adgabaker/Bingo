interface NetworkInfo {
  ok: boolean
  error?: string
  port?: number
  accessCode?: string
  addresses?: string[]
}

declare interface Window {
  electronAPI?: {
    openScreen: (route: string) => void
    endSession: () => void
    getNetworkInfo?: () => Promise<NetworkInfo>
  }
}

declare const __APP_VERSION__: string
