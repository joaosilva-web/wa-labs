import { useEffect, useRef, useState } from 'react'
import { Button } from '../../components/Button'
import { parseBriefing } from '../format/parse'
import type { Issue } from '../format/types'
import { getForm, upsertForm, type DbForm, type FormStatus } from '../supabase'
import { BriefingForm } from '../public/BriefingForm'
import styles from './Painel.module.css'

interface Props {
  formId: string | null  // null = novo
  onBack: () => void
  onViewResponses: (id: string) => void
}

const EMPTY_FORM = `# Novo Briefing
slug: novo-briefing

## Primeira etapa

? Nome completo [texto] * #nome
  placeholder: Seu nome

? E-mail [email] * #email
`

export function FormEditor({ formId, onBack, onViewResponses }: Props) {
  const [text, setText] = useState(EMPTY_FORM)
  const [savedText, setSavedText] = useState(EMPTY_FORM)
  const [status, setStatus] = useState<FormStatus>('rascunho')
  const [clientName, setClientName] = useState('')
  const [dbId, setDbId] = useState<string | null>(formId)
  const [saving, setSaving] = useState(false)
  const [saveMsg, setSaveMsg] = useState('')
  const [issues, setIssues] = useState<Issue[]>([])
  const [loading, setLoading] = useState(!!formId)

  // Parse result for live preview
  const parsed = parseBriefing(text)
  const hasErrors = issues.some((i) => i.severity === 'error')

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Load existing form
  useEffect(() => {
    if (!formId) return
    getForm(formId).then(({ data }) => {
      if (data) {
        const f = data as DbForm
        setText(f.source_text)
        setSavedText(f.source_text)
        setStatus(f.status)
        setClientName(f.client_name ?? '')
        setDbId(f.id)
      }
      setLoading(false)
    })
  }, [formId])

  // Parse on text change (debounced)
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      const result = parseBriefing(text)
      setIssues(result.issues)
    }, 300)
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current) }
  }, [text])

  const isDirty = text !== savedText

  async function save(newStatus?: FormStatus) {
    const result = parseBriefing(text)
    setIssues(result.issues)
    if (result.issues.some((i) => i.severity === 'error')) {
      setSaveMsg('Corrija os erros antes de salvar.')
      return
    }

    setSaving(true)
    setSaveMsg('')
    const targetStatus = newStatus ?? status

    const { data, error } = await upsertForm({
      ...(dbId ? { id: dbId } : {}),
      slug: result.schema!.slug,
      title: result.schema!.title,
      client_name: clientName || null,
      source_text: text,
      schema: result.schema!,
      status: targetStatus,
    })

    setSaving(false)
    if (error) {
      setSaveMsg('Erro ao salvar: ' + error.message)
    } else {
      setSavedText(text)
      setStatus(targetStatus)
      if (!dbId && data) setDbId((data as DbForm).id)
      setSaveMsg(targetStatus === 'publicado' ? 'Publicado!' : 'Salvo.')
      setTimeout(() => setSaveMsg(''), 2000)
    }
  }

  if (loading) {
    return (
      <div className={styles.loadingPage}>
        <p style={{ color: 'var(--color-text-muted)' }}>Carregando…</p>
      </div>
    )
  }

  return (
    <>
      <div className={styles.topbar}>
        <button className={styles.backBtn} onClick={onBack}>← Briefings</button>
        <div className={styles.topbarSep} />
        <span className={styles.topbarTitle}>
          {parsed.schema?.title ?? 'Novo briefing'}
          {isDirty && ' *'}
        </span>
        <div className={styles.topbarActions}>
          {dbId && (
            <Button as="button" variant="ghost" onClick={() => onViewResponses(dbId)}>
              Respostas
            </Button>
          )}
          <Button as="button" variant="ghost" onClick={() => save()} disabled={saving || !isDirty}>
            {saving ? 'Salvando…' : 'Salvar rascunho'}
          </Button>
          <Button as="button" variant="primary" onClick={() => save('publicado')} disabled={saving || hasErrors}>
            {status === 'publicado' ? 'Atualizar' : 'Publicar'}
          </Button>
        </div>
      </div>

      <div className={styles.page} style={{ maxWidth: '100%', paddingTop: 'var(--space-4)' }}>
        {saveMsg && (
          <p style={{
            fontSize: 'var(--text-sm)',
            color: saveMsg.startsWith('Erro') ? '#d4342a' : 'var(--color-primary)',
            marginBottom: 'var(--space-3)',
          }}>
            {saveMsg}
          </p>
        )}

        <div className={styles.editor}>
          {/* Left: editor */}
          <div className={styles.editorPane}>
            <textarea
              className={styles.editorTextarea}
              value={text}
              onChange={(e) => setText(e.target.value)}
              spellCheck={false}
              autoCorrect="off"
              autoCapitalize="off"
            />

            {issues.length > 0 && (
              <div className={styles.editorErrors}>
                {issues.map((issue, i) => (
                  <div key={i} className={styles.errorLine}>
                    <span className={`${styles.errorKind} ${issue.severity === 'error' ? styles.errorKindError : styles.errorKindWarn}`}>
                      {issue.severity === 'error' ? '✕' : '⚠'}
                    </span>
                    {issue.line !== undefined && (
                      <span className={styles.errorLineNum}>L{issue.line}</span>
                    )}
                    <span className={styles.errorMsg}>{issue.message}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right: preview */}
          <div className={styles.previewPane}>
            {parsed.schema ? (
              <BriefingForm
                formId="preview"
                schema={parsed.schema}
                slug="__preview__"
              />
            ) : (
              <div className={styles.previewEmpty}>
                <p>Corrija os erros para ver o preview.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
