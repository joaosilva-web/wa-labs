import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { LinksPage } from './LinksPage'
import '../styles/global.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LinksPage />
  </StrictMode>,
)
