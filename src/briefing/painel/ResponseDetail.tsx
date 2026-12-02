import { useEffect, useState } from 'react'
import { Button } from '../../components/Button'
import type { BriefingSchema, Question } from '../format/types'
import { getSignedUrl, getSubmission, updateSubmission, type DbSubmission, type SubmissionStatus } from '../supabase'
import styles from './Painel.module.css'

interface Props {
  submissionId: string
  onBack: () => void
}

const STATUS_OPTIONS: { value: SubmissionStatus; label: string }[] = [
  { value: 'nova', label: 'Nova' },
  { value: 'em_analise', label: 'Em análise' },
  { value: 'virou_projeto', label: 'Virou projeto' },
  { value: 'arquivada', label: 'Arquivada' },
]

export function ResponseDetail({ submissionId, onBack }: Props) {
  const [sub, setSub] = useState<DbSubmission | null>(null)
  const [notes, setNotes] = useState('')
  const [status, setStatus] = useState<SubmissionStatus>('nova')
  const [saving, setSaving] = useState(false)
  const [saveMsg, setSaveMsg] = useState('')

  useEffect(() => {
    getSubmission(submissionId).then(({ data }) => {
      if (data) {
        const s = data as DbSubmission
        setSub(s)
        setNotes(s.notes ?? '')
        setStatus(s.status)
      }
    })
  }, [submissionId])

  async function handleSave() {
    setSaving(true)
    await updateSubmission(submissionId, { status, notes: notes || null })
    setSaving(false)
    setSaveMsg('Salvo.')
    setTimeout(() => setSaveMsg(''), 2000)
  }

  if (!sub) {
    return (
      <div className={styles.loadingPage}>
        <p style={{ color: 'var(--color-text-muted)' }}>Carregando…</p>
      </div>
    )
  }

  const schema = sub.schema_snapshot as BriefingSchema
  const answers = sub.answers as Record<string, unknown>

  return (
    <>
      <div className={styles.topbar}>
        <button className={styles.backBtn} onClick={onBack}>← Respostas</button>
        <div className={styles.topbarSep} />
        <span className={styles.topbarTitle}>
          Resposta · {new Date(sub.created_at).toLocaleString('pt-BR')}
        </span>
        <div className={styles.topbarActions}>
          <Button as="button" variant="ghost" onClick={() => window.print()}>Imprimir</Button>
        </div>
      </div>

      <div className={styles.page}>
        <div className={styles.detailGrid}>
          {/* Answers */}
          <div className={styles.detailAnswers}>
            {schema?.pages?.map((p) => {
              const visible = p.questions.filter((q) => answers[q.id] !== undefined)
              if (visible.length === 0) return null
              return (
                <div key={p.title} className={styles.detailSection}>
                  <p className={styles.detailSectionTitle}>{p.title}</p>
                  {visible.map((q) => (
                    <div key={q.id} className={styles.detailItem}>
                      <p className={styles.detailQ}>{q.title}</p>
                      <AnswerValue question={q} value={answers[q.id]} />
                    </div>
                  ))}
                </div>
              )
            }) ?? (
              // Fallback if schema_snapshot is empty (old submissions)
              <div className={styles.detailSection}>
                <p className={styles.detailSectionTitle}>Respostas brutas</p>
                {Object.entries(answers)
                  .filter(([k]) => !k.startsWith('_'))
                  .map(([k, v]) => (
                    <div key={k} className={styles.detailItem}>
                      <p className={styles.detailQ}>{k}</p>
                      <p className={styles.detailA}>{String(v)}</p>
                    </div>
                  ))}
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className={styles.sidebar}>
            <div>
              <label className={styles.sidebarLabel}>Status</label>
              <select
                className={styles.sidebarSelect}
                value={status}
                onChange={(e) => setStatus(e.target.value as SubmissionStatus)}
              >
                {STATUS_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className={styles.sidebarLabel}>Notas internas</label>
              <textarea
                className={styles.sidebarTextarea}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Adicione observações sobre este lead…"
              />
            </div>

            <Button as="button" variant="primary" onClick={handleSave} disabled={saving}>
              {saving ? 'Salvando…' : 'Salvar'}
            </Button>
            {saveMsg && <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-primary)', textAlign: 'center' }}>{saveMsg}</p>}

            <div className={styles.sidebarMeta}>
              <p>Enviado em: {new Date(sub.created_at).toLocaleString('pt-BR')}</p>
              <p>Consentimento: {new Date(sub.consent_at).toLocaleString('pt-BR')}</p>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

function AnswerValue({ question, value }: { question: Question; value: unknown }) {
  const [urls, setUrls] = useState<Record<string, string>>({})

  useEffect(() => {
    if (question.type !== 'arquivo') return
    if (!Array.isArray(value) || value.length === 0) return
    const paths = value as string[]
    Promise.all(
      paths.map((p) => getSignedUrl(p).then(({ data }) => ({ p, url: data?.signedUrl ?? '' })))
    ).then((results) => {
      const map: Record<string, string> = {}
      for (const { p, url } of results) map[p] = url
      setUrls(map)
    })
  }, [question.type, value])

  if (value === undefined || value === null || value === '') {
    return <p className={`${styles.detailA} ${styles.detailEmpty}`}>Não respondido</p>
  }

  if (question.type === 'arquivo' && Array.isArray(value)) {
    return (
      <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
        {(value as string[]).map((path) => (
          <li key={path}>
            {urls[path] ? (
              <a href={urls[path]} target="_blank" rel="noreferrer" style={{ color: 'var(--color-primary)', fontSize: 'var(--text-sm)' }}>
                {path.split('/').pop()}
              </a>
            ) : (
              <span style={{ color: 'var(--color-text-muted)', fontSize: 'var(--text-sm)' }}>{path.split('/').pop()}</span>
            )}
          </li>
        ))}
      </ul>
    )
  }

  if (Array.isArray(value)) {
    const labels = (value as string[]).map((v) => {
      const opt = question.options?.find((o) => o.value === v)
      return opt?.label ?? v
    })
    return <p className={styles.detailA}>{labels.join(', ')}</p>
  }

  if (typeof value === 'string' && question.options) {
    const opt = question.options.find((o) => o.value === value)
    return <p className={styles.detailA}>{opt?.label ?? value}</p>
  }

  return <p className={styles.detailA}>{String(value)}</p>
}
