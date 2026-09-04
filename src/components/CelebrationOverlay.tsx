import { useEffect, useRef, useState } from 'react'
import { useGameStore } from '../store/useGameStore'

/* ── Types ─────────────────────────────────────────────────────── */
type Kind =
  | 'confetti' | 'balloons' | 'fireworks' | 'stars' | 'bingoBalls'
  | 'autumnLeaves' | 'springFlowers' | 'easterEggs' | 'christmasSnow'
  | 'moneyRain' | 'sparkleBurst' | 'cardSuits'
  | 'trophyShower' | 'luckyCloves' | 'butterflies' | 'musicNotes'
  | 'partyPoppers' | 'discoBall' | 'bubblyCelebration'

/* ── All kinds (used in preview grid) ──────────────────────────── */
export const ALL_KINDS: Kind[] = [
  'confetti', 'balloons', 'fireworks', 'stars', 'bingoBalls',
  'moneyRain', 'sparkleBurst', 'cardSuits',
  'trophyShower', 'luckyCloves', 'butterflies', 'musicNotes',
  'partyPoppers', 'discoBall', 'bubblyCelebration',
  'autumnLeaves', 'springFlowers', 'easterEggs', 'christmasSnow',
]

export const KIND_LABELS: Record<Kind, string> = {
  confetti:      '🎊 Confetti',
  balloons:      '🎈 Balloons',
  fireworks:     '🎆 Fireworks',
  stars:         '★ Star Shower',
  bingoBalls:    '🎱 Bingo Balls',
  moneyRain:     '💰 Money Rain',
  sparkleBurst:  '✨ Sparkle Burst',
  cardSuits:     '🃏 Card Suits',
  trophyShower:  '🏆 Trophy Shower',
  luckyCloves:   '🍀 Lucky Clovers',
  butterflies:   '🦋 Butterflies',
  musicNotes:    '🎵 Music Notes',
  partyPoppers:  '🎉 Party Poppers',
  discoBall:     '🪩 Disco Ball',
  bubblyCelebration: '🍾 Bubbly Celebration',
  autumnLeaves:  '🍂 Autumn Leaves',
  springFlowers: '🌸 Spring Flowers',
  easterEggs:    '🐰 Easter Eggs & Bunnies',
  christmasSnow: '❄ Christmas Snow & Santa',
}

/* ── Seasonal pool (live game — random selection) ───────────────── */
function buildKindPool(): Kind[] {
  const m = new Date().getMonth() + 1
  const pool: Kind[] = [
    'confetti', 'balloons', 'fireworks', 'stars', 'bingoBalls',
    'moneyRain', 'sparkleBurst', 'cardSuits',
    'trophyShower', 'luckyCloves', 'butterflies', 'musicNotes',
    'partyPoppers', 'discoBall', 'bubblyCelebration',
  ]
  const add = (k: Kind, n = 1) => { for (let i = 0; i < n; i++) pool.push(k) }
  if (m >= 3 && m <= 5)        add('springFlowers', 2)
  else if (m === 2 || m === 6) add('springFlowers', 1)
  if (m === 3 || m === 4) add('easterEggs', 2)
  if (m >= 9 && m <= 11)        add('autumnLeaves', 2)
  else if (m === 8 || m === 12) add('autumnLeaves', 1)
  if (m === 12 || m === 1) add('christmasSnow', 2)
  else if (m === 11)        add('christmasSnow', 1)
  return pool
}
const KIND_POOL = buildKindPool()

/* ── Duration ──────────────────────────────────────────────────── */
const DURATION_MS = 15_000

/* ── Colour palettes ───────────────────────────────────────────── */
const CONFETTI_COLOURS = ['#f43f5e','#fb923c','#fde047','#4ade80','#38bdf8','#818cf8','#e879f9','#f472b6','#a3e635','#fb7185']
const BALLOON_COLOURS  = ['#f43f5e','#fb923c','#fde047','#4ade80','#38bdf8','#c084fc','#f472b6','#60a5fa']
const SPARK_COLOURS    = ['#fde047','#f43f5e','#38bdf8','#4ade80','#fb923c','#c084fc','#f472b6','#a3e635','#60a5fa']
const EGG_COLOURS      = ['#f43f5e','#fb923c','#fde047','#4ade80','#38bdf8','#c084fc','#f472b6','#60a5fa','#a3e635','#34d399']
const SNOW_COLOURS     = ['#ffffff','#e0f2fe','#bfdbfe','#dbeafe','#f0f9ff']
const SNOW_CHARS       = ['❄','❄','❅','❅','✦','⋆']
const LEAF_EMOJI       = ['🍂','🍂','🍁','🍁','🍃']
const FLOWER_EMOJI     = ['🌸','🌸','🌺','🌼','🌻','🌷']
const MONEY_CHARS      = ['£','£','£','🪙','💷']
const MONEY_COLOURS    = ['#fde047','#fbbf24','#f59e0b','#facc15','#a3e635']
const SPARKLE_CHARS    = ['✨','⭐','✦','💫','★','✶']
const MUSIC_CHARS      = ['🎵','🎶','🎵','🎶','🎸','🎷','🎺','🎹']

function ballColour(n: number): string {
  return ['#fde047','#38bdf8','#f87171','#4ade80','#fb923c','#c084fc','#f472b6','#a78bfa','#6ee7b7'][Math.min(Math.floor((n-1)/10),8)]
}

/* ── Utilities ─────────────────────────────────────────────────── */
function rnd(min: number, max: number)    { return Math.random()*(max-min)+min }
function rndInt(min: number, max: number) { return Math.floor(rnd(min,max+1)) }
function pick<T>(arr: T[]): T            { return arr[Math.floor(Math.random()*arr.length)] }

/* ══════════════════════════════════════════════════════════════════
   YEAR-ROUND EFFECTS
   ══════════════════════════════════════════════════════════════════ */

function Confetti() {
  const pieces = Array.from({length:130},(_,i)=>({id:i,x:rnd(0,100),w:rnd(13,26),h:rnd(13,34),colour:pick(CONFETTI_COLOURS),delay:rnd(0,3),dur:rnd(2.5,5),rot:rnd(0,360)}))
  return <>{pieces.map(p=><div key={p.id} style={{position:'absolute',top:-30,left:`${p.x}%`,width:p.w,height:p.h,background:p.colour,borderRadius:3,transform:`rotate(${p.rot}deg)`,animation:`confettiFall ${p.dur}s ${p.delay}s ease-in infinite both`}}/>)}</>
}

function Balloons() {
  const balloons = Array.from({length:22},(_,i)=>({id:i,x:rnd(2,96),size:rnd(42,76),colour:pick(BALLOON_COLOURS),delay:rnd(0,2),dur:rnd(3.5,6)}))
  return (
    <>
      {balloons.map(b=>(
        <div key={b.id} style={{position:'absolute',bottom:-80,left:`${b.x}%`,animation:`balloonRise ${b.dur}s ${b.delay}s ease-in-out infinite both`}}>
          <div style={{width:b.size,height:b.size*1.15,background:b.colour,borderRadius:'50% 50% 50% 50% / 55% 55% 45% 45%',boxShadow:`inset -6px -8px 14px rgba(0,0,0,0.18),inset 5px 5px 10px rgba(255,255,255,0.28)`,position:'relative'}}>
            <div style={{position:'absolute',top:'14%',left:'18%',width:'30%',height:'18%',background:'rgba(255,255,255,0.45)',borderRadius:'50%',transform:'rotate(-30deg)'}}/>
          </div>
          <div style={{width:1,height:b.size*0.85,background:'rgba(255,255,255,0.5)',margin:'0 auto'}}/>
        </div>
      ))}
    </>
  )
}

/* ── Fireworks — rocket launch + dual-ring burst ───────────────── */
const ROCKET_DUR = 0.5

function Fireworks() {
  // 12 dramatic bursts spread over first 9s so none fire during the fade-out
  const bursts = Array.from({length:12},(_,i)=>{
    const colour = SPARK_COLOURS[i % SPARK_COLOURS.length]
    const rocketDelay = i * 0.78
    return {
      id: i,
      cx: rnd(12,88), cy: rnd(6,50),
      colour,
      delay: rocketDelay + ROCKET_DUR,
      rocketDelay,
      primary: Array.from({length:26},(_,pi)=>{ const a=(pi/26)*2*Math.PI, d=rnd(95,165); return {id:pi,tx:`${Math.round(Math.cos(a)*d)}px`,ty:`${Math.round(Math.sin(a)*d)}px`} }),
      secondary: Array.from({length:14},(_,pi)=>{ const a=(pi/14)*2*Math.PI+Math.PI/14, d=rnd(42,72); return {id:pi,tx:`${Math.round(Math.cos(a)*d)}px`,ty:`${Math.round(Math.sin(a)*d)}px`} }),
    }
  })
  return (
    <>
      {bursts.map(b=>(
        <div key={b.id}>
          {/* Rocket trail */}
          <div style={{position:'absolute',left:`${b.cx}%`,top:`${b.cy}%`,marginLeft:-3,width:6,height:28,background:`linear-gradient(to top,transparent,rgba(255,255,255,0.85),${b.colour})`,borderRadius:4,boxShadow:`0 0 8px ${b.colour}`,animation:`rocketLaunch ${ROCKET_DUR}s ${b.rocketDelay}s ease-in both`}}/>
          {/* Flash */}
          <div style={{position:'absolute',left:`${b.cx}%`,top:`${b.cy}%`,width:54,height:54,borderRadius:'50%',background:`radial-gradient(circle,#fff 0%,${b.colour} 55%)`,transform:'translate(-50%,-50%)',animation:`fireworkFlash 700ms ${b.delay}s ease-out both`}}/>
          {/* Primary ring */}
          {b.primary.map(p=><div key={p.id} style={{position:'absolute',left:`${b.cx}%`,top:`${b.cy}%`,width:8,height:8,borderRadius:'50%',background:b.colour,boxShadow:`0 0 5px ${b.colour}`,transform:'translate(-50%,-50%)','--tx':p.tx,'--ty':p.ty,animation:`fireworkOut 1300ms ${b.delay}s ease-out both`} as React.CSSProperties}/>)}
          {/* Secondary white sparkles */}
          {b.secondary.map(p=><div key={p.id} style={{position:'absolute',left:`${b.cx}%`,top:`${b.cy}%`,width:5,height:5,borderRadius:'50%',background:'#ffffff',transform:'translate(-50%,-50%)','--tx':p.tx,'--ty':p.ty,animation:`fireworkOut 850ms ${b.delay+0.06}s ease-out both`} as React.CSSProperties}/>)}
        </div>
      ))}
    </>
  )
}

function StarShower() {
  const stars = Array.from({length:90},(_,i)=>({id:i,x:rnd(0,100),size:rnd(48,104),colour:pick(CONFETTI_COLOURS),delay:rnd(0,4),dur:rnd(2,4.5)}))
  return <>{stars.map(s=><span key={s.id} style={{position:'absolute',top:-30,left:`${s.x}%`,fontSize:s.size,color:s.colour,lineHeight:1,animation:`starFall ${s.dur}s ${s.delay}s ease-in infinite both`,userSelect:'none'}}>★</span>)}</>
}

function BingoBalls({numbers}:{numbers:number[]}) {
  const shuffled = [...numbers].sort(()=>Math.random()-0.5).slice(0,30)
  return <>{shuffled.map((n,i)=><div key={i} style={{position:'absolute',top:-65,left:`${rnd(1,94)}%`,width:54,height:54,borderRadius:'50%',background:`radial-gradient(circle at 35% 32%,#fff 0%,${ballColour(n)} 65%)`,boxShadow:'0 5px 14px rgba(0,0,0,0.45),inset 0 -3px 6px rgba(0,0,0,0.2)',display:'flex',alignItems:'center',justifyContent:'center',fontWeight:900,fontSize:n>=10?18:22,color:'#111827',animation:`ballDrop ${rnd(2,4)}s ${rnd(0,3)}s ease-in infinite both`,userSelect:'none'}}>{n}</div>)}</>
}

/* ══════════════════════════════════════════════════════════════════
   NEW EFFECTS
   ══════════════════════════════════════════════════════════════════ */

function MoneyRain() {
  const items = Array.from({length:85},(_,i)=>({id:i,x:rnd(0,96),char:pick(MONEY_CHARS),size:rnd(32,64),colour:pick(MONEY_COLOURS),delay:rnd(0,3.5),dur:rnd(1.5,3),spin:`${Math.floor(rnd(-360,360))}deg`}))
  return <>{items.map(m=><div key={m.id} style={{position:'absolute',top:-70,left:`${m.x}%`,fontSize:m.size,color:m.char==='£'?m.colour:undefined,fontWeight:900,'--spin':m.spin,animation:`spinFall ${m.dur}s ${m.delay}s ease-in infinite both`,userSelect:'none',lineHeight:1} as React.CSSProperties}>{m.char}</div>)}</>
}

function SparkleBurst() {
  const particles = Array.from({length:3*18},(_,i)=>{
    const wave=Math.floor(i/18), pos=i%18, angle=(pos/18)*2*Math.PI
    return {id:i,char:pick(SPARKLE_CHARS),size:rnd(66,132),sx:`${(Math.cos(angle)*rnd(20,44)).toFixed(1)}vw`,sy:`${(Math.sin(angle)*rnd(18,42)).toFixed(1)}vh`,delay:wave*0.55+rnd(0,0.12),dur:rnd(1.1,1.8)}
  })
  return <>{particles.map(p=><span key={p.id} style={{position:'absolute',left:'50%',top:'50%',fontSize:p.size,'--sx':p.sx,'--sy':p.sy,animation:`sparkleOut ${p.dur}s ${p.delay}s ease-out infinite both`,userSelect:'none',pointerEvents:'none'} as React.CSSProperties}>{p.char}</span>)}</>
}

function CardSuits() {
  const suits=[{char:'♠',colour:'#f1f5f9'},{char:'♣',colour:'#cbd5e1'},{char:'♥',colour:'#f87171'},{char:'♦',colour:'#fb923c'}]
  const pieces=Array.from({length:60},(_,i)=>({id:i,x:rnd(0,96),suit:suits[i%4],size:rnd(96,174),delay:rnd(0,4),dur:rnd(2,4.5),spin:`${Math.floor(rnd(-720,720))}deg`}))
  return <>{pieces.map(p=><span key={p.id} style={{position:'absolute',top:-60,left:`${p.x}%`,fontSize:p.size,color:p.suit.colour,'--spin':p.spin,animation:`spinFall ${p.dur}s ${p.delay}s ease-in infinite both`,userSelect:'none',lineHeight:1,textShadow:'0 2px 4px rgba(0,0,0,0.45)'} as React.CSSProperties}>{p.suit.char}</span>)}</>
}

function TrophyShower() {
  const emojis=['🏆','🥇','🎖️','🏅']
  const items=Array.from({length:28},(_,i)=>({id:i,x:rnd(1,93),emoji:emojis[i%emojis.length],size:rnd(34,62),delay:rnd(0,3.5),dur:rnd(2,4),spin:`${Math.floor(rnd(-360,360))}deg`}))
  return <>{items.map(t=><span key={t.id} style={{position:'absolute',top:-70,left:`${t.x}%`,fontSize:t.size,'--spin':t.spin,animation:`spinFall ${t.dur}s ${t.delay}s ease-in infinite both`,userSelect:'none'} as React.CSSProperties}>{t.emoji}</span>)}</>
}

function LuckyCloves() {
  const items=Array.from({length:95},(_,i)=>({id:i,x:rnd(-5,100),size:rnd(66,138),delay:rnd(0,4),dur:rnd(3.5,7)}))
  return <>{items.map(l=><span key={l.id} style={{position:'absolute',top:-40,left:`${l.x}%`,fontSize:l.size,animation:`petalDrift ${l.dur}s ${l.delay}s ease-in infinite both`,userSelect:'none'}}>🍀</span>)}</>
}

/* Vivid hues cycled per butterfly — boosted saturation/brightness reads much
   brighter than the native emoji's muted default colouring. */
const BUTTERFLY_HUES = [320, 190, 95, 45, 265, 10, 160]

function Butterflies() {
  const butterflies=Array.from({length:16},(_,i)=>{const durX=rnd(3.5,6.5),durY=rnd(0.9,1.5);return{id:i,y:rnd(8,85),size:rnd(64,116),delay:rnd(0,4),durX,durY,flip:i%3===0,hue:BUTTERFLY_HUES[i%BUTTERFLY_HUES.length]}})
  return (
    <>
      {butterflies.map(b=>(
        <div key={b.id} style={{position:'absolute',top:`${b.y}%`,left:0,animation:`butterflyX ${b.durX}s ${b.delay}s linear both`}}>
          <div style={{transform:b.flip?'scaleX(-1)':undefined}}>
            <span
              style={{
                display:'block',
                fontSize:b.size,
                animation:`butterflyBob ${b.durY}s ${b.delay}s ease-in-out infinite alternate`,
                userSelect:'none',
                filter:`saturate(2.2) brightness(1.35) hue-rotate(${b.hue}deg) drop-shadow(0 0 6px rgba(255,255,255,0.45))`,
              }}
            >🦋</span>
          </div>
        </div>
      ))}
    </>
  )
}

function MusicNotes() {
  const notes=Array.from({length:55},(_,i)=>({id:i,x:rnd(2,96),char:pick(MUSIC_CHARS),size:rnd(56,104),delay:rnd(0,5),dur:rnd(2.5,5)}))
  return <>{notes.map(n=><span key={n.id} style={{position:'absolute',top:'110%',left:`${n.x}%`,fontSize:n.size,animation:`floatUp ${n.dur}s ${n.delay}s ease-out infinite both`,userSelect:'none'}}>{n.char}</span>)}</>
}

const STREAMER_COLOURS = ['#f43f5e','#fb923c','#fde047','#4ade80','#38bdf8','#818cf8','#e879f9','#f472b6']

/* Streamers burst diagonally inward from both bottom corners, plus a popper
   emoji at each corner. */
function PartyPoppers() {
  const makeStreamers = (fromLeft: boolean) =>
    Array.from({length:45},(_,i)=>{
      const angle = fromLeft ? rnd(-80,-10) : rnd(190,260)
      const dist = rnd(220,520)
      const rad = angle*Math.PI/180
      return {
        id:`${fromLeft?'l':'r'}-${i}`,
        fromLeft,
        w:rnd(32,68), h:rnd(10,20),
        colour:pick(STREAMER_COLOURS),
        rot:Math.floor(rnd(0,360)),
        tx:`${Math.round(Math.cos(rad)*dist)}px`,
        ty:`${Math.round(Math.sin(rad)*dist)}px`,
        delay:rnd(0,0.6),
        dur:rnd(1.6,2.6),
      }
    })
  const streamers = [...makeStreamers(true), ...makeStreamers(false)]
  return (
    <>
      {streamers.map(s=>(
        <div key={s.id} style={{
          position:'absolute', bottom:0,
          left: s.fromLeft ? 0 : undefined, right: s.fromLeft ? undefined : 0,
          width:s.w, height:s.h, background:s.colour, borderRadius:2,
          '--tx':s.tx, '--ty':s.ty, '--rot0':`${s.rot}deg`,
          animation:`streamerBurst ${s.dur}s ${s.delay}s cubic-bezier(0.15,0.7,0.3,1) infinite both`,
        } as React.CSSProperties}/>
      ))}
      <span style={{position:'absolute',bottom:0,left:0,fontSize:128,animation:'popperPop 700ms ease-out infinite alternate',userSelect:'none'}}>🎉</span>
      <span style={{position:'absolute',bottom:0,right:0,fontSize:128,animation:'popperPop 700ms 120ms ease-out infinite alternate',userSelect:'none',transform:'scaleX(-1)'}}>🎉</span>
    </>
  )
}

const DISCO_BALL_SIZE = 280

/* Spinning mirror ball on a string, a slow rotating colour-wash sweep behind
   it, and glitter falling from above. */
function DiscoBall() {
  const glitter = Array.from({length:70},(_,i)=>({id:i,x:rnd(0,100),size:rnd(12,28),delay:rnd(0,4),dur:rnd(2.5,5),colour:pick(SPARK_COLOURS)}))
  return (
    <>
      <div style={{position:'absolute',top:'-50%',left:'-50%',width:'200%',height:'200%',
        background:'conic-gradient(rgba(244,63,94,0.28), rgba(251,191,36,0.28), rgba(74,222,128,0.28), rgba(56,189,248,0.28), rgba(168,85,247,0.28), rgba(244,63,94,0.28))',
        animation:'discoSweep 6s linear infinite', mixBlendMode:'screen', opacity:0.55}}/>
      <div style={{position:'absolute',top:0,left:'50%',width:2,height:'14vh',background:'rgba(255,255,255,0.35)',transform:'translateX(-50%)'}}/>
      <div style={{position:'absolute',top:'14vh',left:'50%',width:DISCO_BALL_SIZE,height:DISCO_BALL_SIZE,marginLeft:-DISCO_BALL_SIZE/2,borderRadius:'50%',
        background:'repeating-conic-gradient(from 0deg, #e2e8f0 0deg 6deg, #64748b 6deg 12deg)',
        boxShadow:'0 0 60px 10px rgba(255,255,255,0.35), inset -10px -10px 30px rgba(0,0,0,0.5), inset 10px 10px 30px rgba(255,255,255,0.4)',
        animation:'discoSpin 3.2s linear infinite'}}/>
      {glitter.map(g=><span key={g.id} style={{position:'absolute',top:-20,left:`${g.x}%`,fontSize:g.size,color:g.colour,animation:`confettiFall ${g.dur}s ${g.delay}s linear infinite both`,userSelect:'none'}}>✦</span>)}
    </>
  )
}

/* A popping champagne bottle at the bottom, with bubbles rising past it. */
function BubblyCelebration() {
  const bubbles = Array.from({length:70},(_,i)=>({id:i,x:rnd(2,96),size:rnd(24,66),delay:rnd(0,5),dur:rnd(3,6),wobble:`${Math.round(rnd(-40,40))}px`}))
  return (
    <>
      <span style={{position:'absolute',bottom:'2vh',left:'50%',transform:'translateX(-50%)',fontSize:288,animation:'bottlePop 900ms ease-out both',userSelect:'none',filter:'drop-shadow(0 6px 14px rgba(0,0,0,0.4))'}}>🍾</span>
      {bubbles.map(b=>(
        <div key={b.id} style={{
          position:'absolute', bottom:'-4vh', left:`${b.x}%`, width:b.size, height:b.size, borderRadius:'50%',
          background:'radial-gradient(circle at 32% 28%, rgba(255,255,255,0.95) 0%, rgba(253,224,71,0.55) 45%, rgba(253,224,71,0.15) 75%, transparent 100%)',
          boxShadow:'0 0 6px rgba(253,224,71,0.4)',
          '--wobble':b.wobble,
          animation:`bubbleRise ${b.dur}s ${b.delay}s ease-in infinite both`,
        } as React.CSSProperties}/>
      ))}
    </>
  )
}

/* ══════════════════════════════════════════════════════════════════
   SEASONAL EFFECTS
   ══════════════════════════════════════════════════════════════════ */

function AutumnLeaves() {
  const leaves=Array.from({length:80},(_,i)=>({id:i,x:rnd(-5,100),size:rnd(102,192),emoji:pick(LEAF_EMOJI),delay:rnd(0,4),dur:rnd(3.5,6.5)}))
  return <>{leaves.map(l=><span key={l.id} style={{position:'absolute',top:-40,left:`${l.x}%`,fontSize:l.size,animation:`leafFall ${l.dur}s ${l.delay}s ease-in infinite both`,userSelect:'none'}}>{l.emoji}</span>)}</>
}

function SpringFlowers() {
  const petals=Array.from({length:100},(_,i)=>({id:i,x:rnd(-5,100),size:rnd(56,112),emoji:pick(FLOWER_EMOJI),delay:rnd(0,4),dur:rnd(3.5,7)}))
  return <>{petals.map(p=><span key={p.id} style={{position:'absolute',top:-40,left:`${p.x}%`,fontSize:p.size,animation:`petalDrift ${p.dur}s ${p.delay}s ease-in infinite both`,userSelect:'none'}}>{p.emoji}</span>)}</>
}

function EasterEggs() {
  const eggs=Array.from({length:28},(_,i)=>{const s=rnd(0.7,1.35);return{id:i,x:rnd(1,93),colour:pick(EGG_COLOURS),stripe:pick(EGG_COLOURS),w:72*s,h:100*s,delay:rnd(0,3),dur:rnd(2,4)}})
  const bunnies=Array.from({length:5},(_,i)=>{const durX=rnd(3.5,5.5),durY=rnd(0.45,0.65);return{id:i,y:rnd(65,88),size:rnd(64,104),delay:rnd(0,1.5),hops:Math.ceil(durX/durY),durX,durY}})
  return (
    <>
      {eggs.map(e=><div key={e.id} style={{position:'absolute',top:-60,left:`${e.x}%`,width:e.w,height:e.h,background:e.colour,borderRadius:'50% 50% 50% 50% / 60% 60% 40% 40%',boxShadow:'inset -4px -4px 8px rgba(0,0,0,0.2),0 4px 10px rgba(0,0,0,0.35)',overflow:'hidden',animation:`ballDrop ${e.dur}s ${e.delay}s ease-in infinite both`}}><div style={{position:'absolute',top:'38%',left:0,right:0,height:'20%',background:e.stripe,opacity:0.55}}/></div>)}
      {bunnies.map(b=><div key={`bunny-${b.id}`} style={{position:'absolute',top:`${b.y}%`,left:0,animation:`bunnyHopX ${b.durX}s ${b.delay}s linear both`}}><span style={{display:'block',fontSize:b.size,animation:`bunnyHopY ${b.durY}s ${b.delay}s ease-in-out ${b.hops} alternate`,userSelect:'none'}}>🐰</span></div>)}
    </>
  )
}

function ChristmasSnow() {
  const flakes=Array.from({length:80},(_,i)=>({id:i,x:rnd(0,100),size:rnd(36,84),char:pick(SNOW_CHARS),colour:pick(SNOW_COLOURS),delay:rnd(0,4),dur:rnd(4,8)}))
  return (
    <>
      {flakes.map(f=><span key={f.id} style={{position:'absolute',top:-30,left:`${f.x}%`,fontSize:f.size,color:f.colour,lineHeight:1,animation:`confettiFall ${f.dur}s ${f.delay}s linear infinite both`,userSelect:'none',textShadow:'0 0 8px rgba(180,220,255,0.9)'}}>{f.char}</span>)}
      <div style={{position:'absolute',top:'10%',left:0,whiteSpace:'nowrap',animation:'sleighFlyX 4.5s 0.4s ease-in-out both'}}>
        <span style={{display:'block',fontSize:'clamp(6rem,15vh,11.4rem)',animation:'sleighFlyY 1.3s 0.4s ease-in-out infinite alternate',userSelect:'none',filter:'drop-shadow(0 4px 10px rgba(0,0,0,0.55))'}}>🦌🦌🦌🛷🎅</span>
      </div>
    </>
  )
}

/* ══════════════════════════════════════════════════════════════════
   MAIN OVERLAY
   ══════════════════════════════════════════════════════════════════ */
interface CelebrationOverlayProps {
  winId: string | null
  calledNumbers: number[]
  previewTrigger?: { kind: string; id: string } | null
}

export default function CelebrationOverlay({ winId, calledNumbers, previewTrigger }: CelebrationOverlayProps) {
  const currentHouse      = useGameStore(s => s.currentHouse)
  const initialWinRef     = useRef(winId)
  const initialPreviewRef = useRef(previewTrigger?.id ?? null)
  const prevHouseRef      = useRef(currentHouse)
  const isLiveWinRef      = useRef(false)
  const [activeKind, setActiveKind] = useState<Kind | null>(null)
  const [mountKey, setMountKey]     = useState(0)
  const [showFade, setShowFade]     = useState(false)

  const showPreview = (kind: Kind) => {
    isLiveWinRef.current = false
    setShowFade(true)
    setActiveKind(kind)
    setMountKey(k => k + 1)
    const t = setTimeout(() => setActiveKind(null), DURATION_MS)
    return t
  }

  const showLive = (kind: Kind) => {
    isLiveWinRef.current = true
    setShowFade(false)
    setActiveKind(kind)
    setMountKey(k => k + 1)
  }

  // Live game win → random selection, persists until next house starts
  useEffect(() => {
    if (winId === null || winId === initialWinRef.current) return
    initialWinRef.current = winId
    showLive(KIND_POOL[rndInt(0, KIND_POOL.length - 1)])
  }, [winId]) // eslint-disable-line react-hooks/exhaustive-deps

  // Clear live celebration when the next house starts (null → non-null)
  useEffect(() => {
    const wasNull = prevHouseRef.current === null
    prevHouseRef.current = currentHouse
    if (wasNull && currentHouse !== null && isLiveWinRef.current) {
      setActiveKind(null)
      isLiveWinRef.current = false
    }
  }, [currentHouse]) // eslint-disable-line react-hooks/exhaustive-deps

  // Direct preview click — auto-dismisses after DURATION_MS
  useEffect(() => {
    if (!previewTrigger || previewTrigger.id === initialPreviewRef.current) return
    initialPreviewRef.current = previewTrigger.id
    const kind = previewTrigger.kind as Kind
    if (!ALL_KINDS.includes(kind)) return
    const t = showPreview(kind)
    return () => clearTimeout(t)
  }, [previewTrigger]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!activeKind) return null

  return (
    <div key={mountKey} style={{position:'fixed',inset:0,pointerEvents:'none',overflow:'hidden',zIndex:9998,animation:showFade?`celebrationFade ${DURATION_MS}ms ease-out both`:undefined}}>
      {activeKind === 'confetti'      && <Confetti />}
      {activeKind === 'balloons'      && <Balloons />}
      {activeKind === 'fireworks'     && <Fireworks />}
      {activeKind === 'stars'         && <StarShower />}
      {activeKind === 'bingoBalls'    && <BingoBalls numbers={calledNumbers} />}
      {activeKind === 'moneyRain'     && <MoneyRain />}
      {activeKind === 'sparkleBurst'  && <SparkleBurst />}
      {activeKind === 'cardSuits'     && <CardSuits />}
      {activeKind === 'trophyShower'  && <TrophyShower />}
      {activeKind === 'luckyCloves'   && <LuckyCloves />}
      {activeKind === 'butterflies'   && <Butterflies />}
      {activeKind === 'musicNotes'    && <MusicNotes />}
      {activeKind === 'partyPoppers'  && <PartyPoppers />}
      {activeKind === 'discoBall'     && <DiscoBall />}
      {activeKind === 'bubblyCelebration' && <BubblyCelebration />}
      {activeKind === 'autumnLeaves'  && <AutumnLeaves />}
      {activeKind === 'springFlowers' && <SpringFlowers />}
      {activeKind === 'easterEggs'    && <EasterEggs />}
      {activeKind === 'christmasSnow' && <ChristmasSnow />}
    </div>
  )
}
