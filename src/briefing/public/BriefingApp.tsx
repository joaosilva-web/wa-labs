import { useEffect, useState } from 'react'
import type { BriefingSchema } from '../format/types'
import { getPublishedForm } from '../supabase'
import { BriefingForm } from './BriefingForm'
import { WaMark } from '../../components/WaMark'
import styles from './BriefingForm.module.css'

interface FormData {
  id: string
  title: string
  schema: BriefingSchema
}

type State =
  | { status: 'loading' }
  | { status: 'found'; data: FormData; slug: string }
  | { status: 'not-found' }
  | { status: 'closed' }
  | { status: 'error' }

export function BriefingApp() {
  const slug = extractSlug()
  const [state, setState] = useState<State>({ status: 'loading' })

  useEffect(() => {
    if (!slug) {
      setState({ status: 'not-found' })
      return
    }
    getPublishedForm(slug).then((data) => {
      if (!data) {
        setState({ status: 'not-found' })
        return
      }
      // getPublishedForm only returns published forms; if slug exists but status=closed
      // the RPC returns null — but we keep this branch for future RPC v2 that may return status
      setState({ status: 'found', data, slug })
    }).catch(() => {
      setState({ status: 'error' })
    })
  }, [slug])

  if (state.status === 'loading') {
    return (
      <div className={styles.statePage}>
        <WaMark size="2.5rem" drawIn />
      </div>
    )
  }

  if (state.status === 'not-found') {
    return (
      <div className={styles.statePage}>
        <WaMark size="2rem" />
        <p className={styles.stateTitle}>Formulário não encontrado</p>
        <p className={styles.stateText}>
          O link pode estar incorreto ou o formulário pode ter sido removido.
        </p>
      </div>
    )
  }

  if (state.status === 'closed') {
    return (
      <div className={styles.statePage}>
        <WaMark size="2rem" />
        <p className={styles.stateTitle}>Formulário encerrado</p>
        <p className={styles.stateText}>
          Este briefing não está mais aceitando respostas.
        </p>
      </div>
    )
  }

  if (state.status === 'error') {
    return (
      <div className={styles.statePage}>
        <WaMark size="2rem" />
        <p className={styles.stateTitle}>Erro ao carregar</p>
        <p className={styles.stateText}>
          Não foi possível carregar o formulário. Tente novamente em instantes.
        </p>
      </div>
    )
  }

  const { data } = state
  document.title = `${data.title} — Wa Labs`

  return (
    <BriefingForm
      formId={data.id}
      schema={data.schema}
      slug={state.slug}
    />
  )
}

function extractSlug(): string {
  // /briefing/<slug>
  const match = window.location.pathname.match(/^\/briefing\/([^/]+)\/?$/)
  return match ? match[1] : ''
}
