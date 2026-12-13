import { mockOnly } from './mode'
import { BrowserRouter, HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { TabBar } from './components/TabBar'
import { CatalogPage } from './pages/CatalogPage'
import { ReelsPage } from './pages/ReelsPage'
import { AddPage } from './pages/AddPage'
import { AuthPage } from './pages/AuthPage'
import { useBusy } from './app/hooks'

const Router = mockOnly ? HashRouter : BrowserRouter

function App() {
  const busy = useBusy()
  return (
    <Router>
      <div className="phone-frame">
        <div inert={busy} aria-busy={busy}>
          <Routes>
            <Route path="/" element={<CatalogPage />} />
            <Route path="/reels" element={<ReelsPage />} />
            <Route path="/reels/:id" element={<ReelsPage />} />
            <Route path="/add" element={mockOnly ? <Navigate to="/" replace /> : <AddPage />} />
            <Route path="/auth" element={mockOnly ? <Navigate to="/" replace /> : <AuthPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <TabBar />
        </div>
        {busy && <div className="loading-overlay" role="status"><span className="spinner" />Загрузка…</div>}
      </div>
    </Router>
  )
}

export default App