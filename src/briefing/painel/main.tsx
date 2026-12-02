import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { PainelApp } from './PainelApp'
import '../../styles/global.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PainelApp />
  </StrictMode>,
)
