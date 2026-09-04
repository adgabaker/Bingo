import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import CallerScreen from './routes/CallerScreen'
import PlayerScreen from './routes/PlayerScreen'
import JackpotsScreen from './routes/JackpotsScreen'
import CallsScreen from './routes/CallsScreen'
import JackpotDrawScreen from './routes/JackpotDrawScreen'

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/jackpots" replace />} />
        <Route path="/caller" element={<CallerScreen />} />
        <Route path="/player" element={<PlayerScreen />} />
        <Route path="/jackpots" element={<JackpotsScreen />} />
        <Route path="/calls" element={<CallsScreen />} />
        <Route path="/jackpot-draw" element={<JackpotDrawScreen />} />
        <Route path="*" element={<Navigate to="/jackpots" replace />} />
      </Routes>
    </HashRouter>
  )
}
