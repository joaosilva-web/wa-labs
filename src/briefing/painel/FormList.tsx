import { useEffect, useState } from 'react'
import { Button } from '../../components/Button'
import { listForms, type DbForm, type FormStatus } from '../supabase'
import styles from './Painel.module.css'

const SITE_URL = (import.meta.env.VITE_SITE_URL as string | undefined) ?? window.location.origin

interface Props {
  onSelect: (id: string) => void
  onNew: () => void
  onViewResponses: (id: string) => void
}

type FormRow = Pick<DbForm, 'id' | 'slug' | 'title' | 'client_name' | 'status' | 'created_at' | 'updated_at'>

export function FormList({ onSelect, onNew, onViewResponses }: Props) {
  const [forms, setForms] = useState<FormRow[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    listForms().then(({ data }) => {
      setForms((data as FormRow[]) ?? [])
      setLoading(false)
    })
  }, [])

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Briefings</h1>
        <Button as="button" variant="primary" onClick={onNew}>
          + Novo briefing
        </Button>
      </div>

      {loading ? (
        <p style={{ color: 'var(--color-text-muted)' }}>Carregando…</p>
      ) : forms.length === 0 ? (
        <div className={styles.empty}>
          <p>Nenhum briefing ainda.</p>
          <p style={{ marginTop: 'var(--space-2)', fontSize: 'var(--text-sm)' }}>
            Crie o primeiro para começar.
          </p>
        </div>
      ) : (
        <div className={styles.formList}>
          {forms.map((f) => (
            <div key={f.id} className={styles.formCard} onClick={() => onSelect(f.id)}>
              <div className={styles.formCardTop}>
                <div className={styles.formCardBody}>
                  <p className={styles.formCardTitle}>{f.title}</p>
                  <p className={styles.formCardMeta}>
                    {f.client_name && <>{f.client_name} · </>}
                    <span className={styles.slugChip}>{f.slug}</span>
                    {' · '}
                    {new Date(f.updated_at).toLocaleDateString('pt-BR')}
                  </p>
                </div>
                <StatusBadge status={f.status} />
              </div>
              <div className={styles.formCardFooter} onClick={(e) => e.stopPropagation()}>
                <button className={styles.cardAction} onClick={() => onViewResponses(f.id)}>
                  Ver respostas →
                </button>
                <CopyLinkButton slug={f.slug} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function CopyLinkButton({ slug }: { slug: string }) {
  const [copied, setCopied] = useState(false)
  const url = `${SITE_URL}/briefing/${slug}`

  function copy() {
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  return (
    <button className={styles.cardAction} onClick={copy} title={url}>
      {copied ? '✓ Copiado' : '⎘ Copiar link'}
    </button>
  )
}

function StatusBadge({ status }: { status: FormStatus }) {
  if (status === 'publicado') return <span className={`${styles.badge} ${styles.badgeLive}`}>Publicado</span>
  if (status === 'encerrado') return <span className={`${styles.badge} ${styles.badgeClosed}`}>Encerrado</span>
  return <span className={`${styles.badge} ${styles.badgeDraft}`}>Rascunho</span>
}
