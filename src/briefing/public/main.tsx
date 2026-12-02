import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BriefingApp } from './BriefingApp'
import '../../styles/global.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BriefingApp />
  </StrictMode>,
)
