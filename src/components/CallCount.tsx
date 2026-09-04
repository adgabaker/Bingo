interface Props {
  count: number
  total?: number
  size?: 'normal' | 'large'
}

export default function CallCount({ count, total = 90, size = 'normal' }: Props) {
  const isLarge = size === 'large'
  const valueStyle = isLarge
    ? { fontSize: 'clamp(4rem, 10vh, 8rem)', lineHeight: 1 }
    : { fontSize: '2.25rem', lineHeight: 1 }
  const totalStyle = isLarge
    ? { fontSize: 'clamp(2.5rem, 5.6vh, 4rem)' }
    : { fontSize: '1.25rem' }

  return (
    <div className="flex flex-col items-center">
      <div className="font-black text-white tabular-nums" style={valueStyle}>
        {count}
        <span className="text-gray-500" style={totalStyle}> / {total}</span>
      </div>
    </div>
  )
}
