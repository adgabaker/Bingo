import { useEffect, useRef, useState } from 'react'

function generateCode(): string {
  return String(Math.floor(Math.random() * 90) + 10)
}

interface Props {
  onConfirm: () => void
  onCancel: () => void
}

export default function HouseConfirmModal({ onConfirm, onCancel }: Props) {
  const [code] = useState(generateCode)
  const [value, setValue] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const matches = value.trim() === code

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onCancel])

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center px-[3vw]"
      style={{ background: 'rgba(2,6,23,0.92)', animation: 'overlayFade 180ms ease-out' }}
    >
      <div
        className="w-[min(90vw,560px)] rounded-2xl px-10 py-9 text-center"
        style={{ background: '#1c1410', border: '1px solid rgba(234,179,8,0.50)', boxShadow: '0 0 80px rgba(234,179,8,0.18)' }}
      >
        <div className="text-yellow-300 font-black uppercase tracking-widest" style={{ fontSize: '1.8rem' }}>
          ⚠ Confirm House Win
        </div>
        <div className="text-gray-300 mt-3" style={{ fontSize: '1.15rem' }}>
          This ends the game and cannot be undone.
        </div>

        {/* Prominent code display */}
        <div className="mt-6 mb-1 text-gray-400 uppercase tracking-widest" style={{ fontSize: '0.85rem' }}>
          Type this number to confirm
        </div>
        <div
          className="tabular-nums font-black text-yellow-300 leading-none"
          style={{
            fontSize: '5rem',
            letterSpacing: '0.25em',
            textShadow: '0 0 40px rgba(253,224,71,0.55), 0 0 80px rgba(253,224,71,0.20)',
          }}
        >
          {code}
        </div>

        <input
          ref={inputRef}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={2}
          value={value}
          onChange={(e) => setValue(e.target.value.replace(/\D/g, ''))}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && matches) onConfirm()
          }}
          autoComplete="off"
          spellCheck={false}
          placeholder="···"
          className="mt-4 w-40 text-center rounded-xl px-4 py-3 font-black tracking-[0.4em] outline-none"
          style={{
            background: 'rgba(0,0,0,0.45)',
            border: matches ? '2px solid rgba(74,222,128,0.80)' : '2px solid rgba(234,179,8,0.45)',
            color: matches ? '#86efac' : '#fde68a',
            fontSize: '2rem',
            boxShadow: matches ? '0 0 20px rgba(74,222,128,0.25)' : 'none',
            transition: 'border-color 120ms, color 120ms, box-shadow 120ms',
          }}
        />

        <div className="mt-6 flex justify-center gap-3">
          <button
            onClick={onCancel}
            className="px-5 py-2.5 rounded-lg bg-gray-700 hover:bg-rose-700 text-gray-200 font-semibold transition-colors"
            style={{ fontSize: '1rem' }}
          >
            ✗ Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={!matches}
            className="px-5 py-2.5 rounded-lg font-black transition-colors disabled:opacity-35 disabled:cursor-not-allowed bg-yellow-500 hover:bg-yellow-400 text-gray-900"
            style={{ fontSize: '1rem' }}
          >
            ✓ Confirm House
          </button>
        </div>
      </div>
    </div>
  )
}
