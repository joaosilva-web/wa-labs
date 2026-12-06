import { useEffect } from 'react'
import { About } from './components/About'
import { Contact } from './components/Contact'
import { Faq } from './components/Faq'
import { Portfolio } from './components/Portfolio'
import { FloatingWhatsApp } from './components/FloatingWhatsApp'
import { Cursor } from './components/Cursor'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { Hero } from './components/Hero'
import { Manifesto } from './components/Manifesto'
import { Preloader } from './components/Preloader'
import { Process } from './components/Process'
import { Services } from './components/Services'
import { LoaderProvider, useLoader } from './context/LoaderContext'
import { useRevealAll } from './hooks/useRevealAll'
import { useSmoothScroll } from './hooks/useSmoothScroll'
import { lenis } from './lenis'

function Site() {
  const { isDone } = useLoader()
  useRevealAll()
  useSmoothScroll()

  // Scroll para o hash da URL ao terminar o preloader (ex: /#portfolio vindo do /links)
  useEffect(() => {
    if (!isDone) return
    const hash = window.location.hash
    if (!hash) return
    const el = document.querySelector(hash)
    if (!el) return
    if (lenis) {
      lenis.scrollTo(el as HTMLElement, { offset: -80 })
    } else {
      el.scrollIntoView()
    }
  }, [isDone])

  return (
    <>
      <Header />
      <main aria-busy={!isDone}>
        <Hero />
        <Manifesto />
        <Services />
        <Process />
        <About />
        <Faq />
        <Portfolio />
        <Contact />
      </main>
      <Footer />
      <Cursor />
      <FloatingWhatsApp />
      {!isDone && <Preloader />}
    </>
  )
}

export default function App() {
  return (
    <LoaderProvider>
      <Site />
    </LoaderProvider>
  )
}
