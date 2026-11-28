import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Preloader } from '../components/Preloader'
import { LoaderProvider, useLoader } from '../context/LoaderContext'
import { LinksPage } from './LinksPage'
import '../styles/global.css'

const findLinksLogo = () => document.querySelector<HTMLElement>('[data-links-logo]')

function LinksApp() {
  const { isDone } = useLoader()
  return (
    <>
      <LinksPage />
      {!isDone && <Preloader findTarget={findLinksLogo} theme="brand" />}
    </>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LoaderProvider>
      <LinksApp />
    </LoaderProvider>
  </StrictMode>,
)
