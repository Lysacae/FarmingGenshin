import { useRef, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { sanitizeSave, useSave } from '../store'
import { ExportIcon, ImportIcon } from './Icons'

export function Shell() {
  const location = useLocation()
  const { save, replace } = useSave()
  const file = useRef<HTMLInputElement>(null)
  const [note, setNote] = useState('')

  function exportSave() {
    const blob = new Blob([JSON.stringify(save, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'farm-teyvat.json'
    link.click()
    URL.revokeObjectURL(url)
  }

  function importSave(fileList: FileList | null) {
    const picked = fileList?.[0]
    if (!picked) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const next = sanitizeSave(JSON.parse(String(reader.result)))
        if (!next) throw new Error('forme')
        replace(next)
        setNote('')
      } catch {
        setNote('Illisible')
        window.setTimeout(() => setNote(''), 2200)
      }
    }
    reader.readAsText(picked)
  }

  return (
    <>
      <div className="sky" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <header className="nav">
        <NavLink to="/" className="brand" end>
          <img src={`${import.meta.env.BASE_URL}favicon.png`} alt="" />
          <span>Farm</span>
        </NavLink>
        <nav className="links">
          <NavLink to="/personnages">Personnages</NavLink>
          <NavLink to="/inventaire">Inventaire</NavLink>
          <NavLink to="/bannieres">Bannières</NavLink>
        </nav>
        <div className="nav-end">
          {note ? <span className="note">{note}</span> : null}
          <button className="icon-btn" aria-label="Importer" onClick={() => file.current?.click()}>
            <ImportIcon />
          </button>
          <button className="icon-btn" aria-label="Exporter" onClick={exportSave}>
            <ExportIcon />
          </button>
          <input
            ref={file}
            className="file"
            type="file"
            accept="application/json,.json"
            onChange={(event) => {
              importSave(event.target.files)
              event.target.value = ''
            }}
          />
        </div>
      </header>
      <main className="page">
        <div className="view" key={location.pathname}>
          <Outlet />
        </div>
      </main>
    </>
  )
}
