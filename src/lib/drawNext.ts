export function drawNext(called: number[]): number | null {
  const remaining: number[] = []
  for (let i = 1; i <= 90; i++) {
    if (!called.includes(i)) remaining.push(i)
  }
  if (remaining.length === 0) return null
  return remaining[Math.floor(Math.random() * remaining.length)]
}
