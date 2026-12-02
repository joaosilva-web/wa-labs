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

const IMAGE_EXTS = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp', 'avif'])

function isImage(path: string) {
  const ext = path.split('.').pop()?.toLowerCase() ?? ''
  return IMAGE_EXTS.has(ext)
}

function buildPrompt(schema: BriefingSchema, answers: Record<string, unknown>, date: string): string {
  const lines: string[] = [
    `Briefing recebido: ${schema.title}`,
    `Data: ${date}`,
    '',
    'Leia as respostas abaixo e me ajude a entender o perfil deste lead e quais são as melhores decisões para o projeto.',
    '',
  ]

  for (const page of schema.pages ?? []) {
    const visible = page.questions.filter((q) => {
      const v = answers[q.id]
      return v !== undefined && v !== null && v !== ''
    })
    if (visible.length === 0) continue

    lines.push(`## ${page.title}`, '')

    for (const q of visible) {
      const v = answers[q.id]
      let display: string

      if (Array.isArray(v)) {
        if (v.length > 0 && typeof v[0] === 'string' && v[0].includes('/')) {
          // arquivo — mostrar nomes dos arquivos
          display = (v as string[]).map((p) => p.split('/').pop()).join(', ')
        } else {
          const labels = (v as string[]).map((val) => {
            const opt = q.options?.find((o) => o.value === val)
            return opt?.label ?? val
          })
          display = labels.join(', ')
        }
      } else if (typeof v === 'string' && q.options) {
        const opt = q.options.find((o) => o.value === v)
        display = opt?.label ?? v
      } else {
        display = String(v)
      }

      lines.push(`**${q.title}:** ${display}`)
    }

    lines.push('')
  }

  return lines.join('\n')
}

export function ResponseDetail({ submissionId, onBack }: Props) {
  const [sub, setSub] = useState<DbSubmission | null>(null)
  const [notes, setNotes] = useState('')
  const [status, setStatus] = useState<SubmissionStatus>('nova')
  const [saving, setSaving] = useState(false)
  const [saveMsg, setSaveMsg] = useState('')
  const [copied, setCopied] = useState(false)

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

  function handleCopyPrompt() {
    if (!sub) return
    const schema = sub.schema_snapshot as BriefingSchema
    const answers = sub.answers as Record<string, unknown>
    const date = new Date(sub.created_at).toLocaleString('pt-BR')
    const text = buildPrompt(schema, answers, date)
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    })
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
          <button className={styles.topbarBtn} onClick={handleCopyPrompt}>
            {copied ? '✓ Copiado!' : '⎘ Copiar prompt'}
          </button>
          <button className={styles.topbarBtn} onClick={() => window.print()}>Imprimir</button>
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
  const [fileUrls, setFileUrls] = useState<Record<string, string>>({})
  const [urlError, setUrlError] = useState(false)

  const paths = question.type === 'arquivo' && Array.isArray(value) ? value as string[] : []

  useEffect(() => {
    if (paths.length === 0) return
    Promise.all(
      paths.map((p) => getSignedUrl(p).then(({ data, error }) => ({ p, url: data?.signedUrl ?? '', error })))
    ).then((results) => {
      const map: Record<string, string> = {}
      let hasError = false
      for (const { p, url, error } of results) {
        if (error || !url) { hasError = true; continue }
        map[p] = url
      }
      setFileUrls(map)
      if (hasError) setUrlError(true)
    })
  }, [paths.join(',')])

  if (value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0)) {
    return <p className={`${styles.detailA} ${styles.detailEmpty}`}>Não respondido</p>
  }

  if (question.type === 'arquivo' && paths.length > 0) {
    return (
      <div className={styles.fileList}>
        {urlError && (
          <p className={styles.fileError}>
            Não foi possível carregar os arquivos. Verifique as políticas de storage no Supabase.
          </p>
        )}
        {paths.map((path) => {
          const url = fileUrls[path]
          const name = path.split('/').pop() ?? path
          const img = isImage(path)

          return (
            <div key={path} className={styles.fileItem}>
              {img && url && (
                <a href={url} target="_blank" rel="noreferrer">
                  <img src={url} alt={name} className={styles.fileThumb} />
                </a>
              )}
              {url ? (
                <a href={url} target="_blank" rel="noreferrer" className={styles.fileLink}>
                  {name}
                </a>
              ) : (
                <span className={styles.fileLinkMuted}>{name} {!urlError && '(carregando…)'}</span>
              )}
            </div>
          )
        })}
      </div>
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
