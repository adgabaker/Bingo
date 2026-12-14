import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import CallerScreen from './routes/CallerScreen'
import PlayerScreen from './routes/PlayerScreen'
import JackpotsScreen from './routes/JackpotsScreen'
import CallsScreen from './routes/CallsScreen'
import JackpotDrawScreen from './routes/JackpotDrawScreen'
import { TabletStatus, LaptopOnly } from './components/TabletChrome'
import { useNetStatus } from './lib/netSync'

export default function App() {
  // The tablet starts on the Caller screen; the laptop app starts on Setup.
  const home = useNetStatus.getState().mode === 'remote' ? '/caller' : '/jackpots'
  return (
    <HashRouter>
      <TabletStatus />
      <Routes>
        <Route path="/" element={<Navigate to={home} replace />} />
        <Route path="/caller" element={<CallerScreen />} />
        <Route path="/player" element={<PlayerScreen />} />
        <Route path="/jackpots" element={<LaptopOnly name="Session Setup"><JackpotsScreen /></LaptopOnly>} />
        <Route path="/calls" element={<LaptopOnly name="Call Phrases"><CallsScreen /></LaptopOnly>} />
        <Route path="/jackpot-draw" element={<LaptopOnly name="the Jackpot Draw"><JackpotDrawScreen /></LaptopOnly>} />
        <Route path="*" element={<Navigate to={home} replace />} />
      </Routes>
    </HashRouter>
  )
}
