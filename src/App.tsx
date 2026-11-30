import { HashRouter, Route, Routes } from 'react-router-dom'
import { Shell } from './components/Shell'
import { BannersPage } from './pages/BannersPage'
import { CharacterPage } from './pages/CharacterPage'
import { Home } from './pages/Home'
import { InventoryPage } from './pages/InventoryPage'
import { Roster } from './pages/Roster'
import { DataProvider, SaveProvider } from './store'

export function App() {
  return (
    <HashRouter>
      <DataProvider>
        <SaveProvider>
          <Routes>
            <Route element={<Shell />}>
              <Route index element={<Home />} />
              <Route path="personnages" element={<Roster />} />
              <Route path="inventaire" element={<InventoryPage />} />
              <Route path="bannieres" element={<BannersPage />} />
              <Route path="c/:id" element={<CharacterPage />} />
            </Route>
          </Routes>
        </SaveProvider>
      </DataProvider>
    </HashRouter>
  )
}
