interface Props {
  numbers: number[]
}

export default function LastFiveStrip({ numbers }: Props) {
  const last5 = numbers.slice(-6, -1).reverse()
  if (last5.length === 0) return null

  return (
    <div className="flex items-center gap-3">
      <div
        className="text-gray-400 uppercase tracking-wider mr-1 font-semibold"
        style={{ fontSize: 'clamp(0.85rem, 1.6vh, 1.15rem)' }}
      >
        Previous
      </div>
      {last5.map((n, idx) => (
        <div
          key={`${n}-${idx}`}
          className="flex-none rounded-lg flex items-center justify-center font-black tabular-nums bg-gray-700 text-gray-100 border border-gray-600"
          style={{
            width: 'clamp(3rem, 7vh, 5.5rem)',
            height: 'clamp(3rem, 7vh, 5.5rem)',
            fontSize: 'clamp(1.5rem, 3.5vh, 2.75rem)',
          }}
        >
          {n}
        </div>
      ))}
    </div>
  )
}
