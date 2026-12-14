import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { useNetStatus } from '../lib/netSync'

// Setup-screen panel (laptop only): how to open the Caller screen on a tablet.
export default function TabletControlPanel() {
  const mode = useNetStatus((s) => s.mode)
  const remotes = useNetStatus((s) => s.remotes)
  const [info, setInfo] = useState<NetworkInfo | null>(null)
  const [qrSvg, setQrSvg] = useState<string>('')

  // Ask the laptop app for its network address; retry until the server is up.
  useEffect(() => {
    if (mode !== 'host') return
    let cancelled = false
    let timer: ReturnType<typeof setTimeout>
    const load = async () => {
      const next = (await window.electronAPI?.getNetworkInfo?.()) ?? null
      if (cancelled) return
      setInfo(next)
      // Re-check now and then: the laptop may join a different Wi-Fi network.
      timer = setTimeout(load, next?.ok ? 15000 : 2000)
    }
    void load()
    return () => { cancelled = true; clearTimeout(timer) }
  }, [mode])

  const address = info?.ok ? info.addresses?.[0] : undefined
  const url = address && info?.port ? `http://${address}:${info.port}/?key=${info.accessCode}#/caller` : ''

  useEffect(() => {
    if (!url) return
    let cancelled = false
    QRCode.toString(url, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#000000', light: '#ffffff' } })
      .then((svg) => { if (!cancelled) setQrSvg(svg) })
      .catch(() => { if (!cancelled) setQrSvg('') })
    return () => { cancelled = true }
  }, [url])

  if (mode !== 'host') return null

  return (
    <section className="rounded-xl p-5 mb-5 shrink-0" style={{ background: 'rgba(0,0,0,0.20)', border: '1px solid rgba(255,255,255,0.12)' }}>
      <div className="flex items-baseline justify-between gap-3 mb-3">
        <h2 className="text-lg font-bold text-amber-300 uppercase tracking-wider">Tablet Control</h2>
        <span className={`text-sm font-semibold ${remotes > 0 ? 'text-emerald-300' : 'text-gray-400'}`}>
          {remotes > 0 ? `● ${remotes} tablet${remotes === 1 ? '' : 's'} connected` : '○ No tablet connected'}
        </span>
      </div>

      {!info?.ok ? (
        <p className="text-sm text-rose-200/90">
          {info?.error && info.error !== 'Starting…'
            ? `Tablet control isn't available: ${info.error}. The laptop screens still work as normal.`
            : 'Starting…'}
        </p>
      ) : !address ? (
        <p className="text-sm text-rose-200/90">
          This laptop doesn't seem to be on a network. Connect it to the same Wi-Fi as the tablet — this panel updates by itself.
        </p>
      ) : (
        <div className="flex gap-6 items-start flex-wrap">
          <div
            className="rounded-lg overflow-hidden bg-white p-2 shrink-0"
            style={{ width: 200, height: 200 }}
            // SVG generated locally by the qrcode library from our own URL
            dangerouslySetInnerHTML={{ __html: qrSvg }}
          />
          <div className="flex-1 min-w-[280px] text-sm text-green-100/90 space-y-2">
            <p><b>To run the game from a tablet:</b> connect the tablet to the same Wi-Fi as this laptop, then scan this code with the tablet's camera (or type the address into Chrome).</p>
            <div className="rounded-lg px-3 py-2 font-mono text-base text-white break-all" style={{ background: 'rgba(0,0,0,0.30)' }}>
              {url}
            </div>
            <p>Access code: <span className="font-mono text-lg font-bold text-amber-200 tracking-widest">{info.accessCode}</span> (already included in the code above)</p>
            <p className="text-green-200/60 text-xs">
              The tablet gets the Caller screen; keep this laptop running the Player screen. The first time, Windows may ask
              whether Bingo Caller can use the network — choose <b>Allow</b> (private networks). If the tablet loses Wi-Fi it
              covers its screen until it's back; the game stays safe here and you can keep calling from the laptop.
            </p>
            {(info.addresses?.length ?? 0) > 1 && (
              <p className="text-green-200/50 text-xs">Other addresses for this laptop: {info.addresses!.slice(1).map((a) => `${a}:${info.port}`).join(', ')}</p>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
