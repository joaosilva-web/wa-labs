import { useEffect, useId, useRef, useState } from 'react'
import { Button } from '../../components/Button'
import { WaMark } from '../../components/WaMark'
import type { BriefingSchema, Question } from '../format/types'
import { submitBriefing, uploadBriefingFile } from '../supabase'
import { clearDraft, filterVisibleAnswers, isVisible, loadDraft, saveDraft, validatePage } from './helpers'
import { FieldRenderer } from './FieldRenderer'
import styles from './BriefingForm.module.css'

interface Props {
  formId: string
  schema: BriefingSchema
  slug: string
}

export function BriefingForm({ formId, schema, slug }: Props) {
  const startedAt = useRef(new Date().toISOString())
  const consentId = useId()

  const draft = loadDraft(slug)
  const [answers, setAnswers] = useState<Record<string, unknown>>(draft?.answers ?? {})
  const [page, setPage] = useState(draft?.page ?? 0)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [consent, setConsent] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const hasDraft = !!draft

  const totalPages = schema.pages.length
  const isLastPage = page === totalPages  // página extra = revisão + lgpd

  // salva rascunho sempre que answers ou page mudar
  useEffect(() => {
    saveDraft(slug, { answers, page })
  }, [answers, page, slug])

  function setAnswer(id: string, value: unknown) {
    setAnswers((prev) => ({ ...prev, [id]: value }))
    setErrors((prev) => { const e = { ...prev }; delete e[id]; return e })
  }

  function goNext() {
    if (page < totalPages) {
      const errs = validatePage(schema.pages[page], answers)
      if (Object.keys(errs).length > 0) {
        setErrors(errs)
        // scroll para o primeiro erro
        const firstId = Object.keys(errs)[0]
        document.getElementById(`field-${firstId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
        return
      }
    }
    setErrors({})
    setPage((p) => Math.min(p + 1, totalPages))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function goBack() {
    setErrors({})
    setPage((p) => Math.max(p - 1, 0))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function handleSubmit() {
    if (!consent) {
      setSubmitError('É preciso aceitar o uso das informações para continuar.')
      return
    }
    setSubmitting(true)
    setSubmitError(null)

    // Upload de arquivos
    const submissionId = crypto.randomUUID()
    const finalAnswers = { ...filterVisibleAnswers(schema.pages, answers) }

    for (const q of schema.pages.flatMap((p) => p.questions)) {
      if (q.type !== 'arquivo') continue
      const files = finalAnswers[q.id]
      if (!Array.isArray(files) || files.length === 0) continue
      const paths: string[] = []
      for (const file of files as File[]) {
        const path = await uploadBriefingFile(formId, submissionId, file)
        if (path) paths.push(path)
      }
      finalAnswers[q.id] = paths
    }

    const { error } = await submitBriefing({
      formId,
      answers: finalAnswers,
      consentAt: new Date().toISOString(),
      startedAt: startedAt.current,
    })

    if (error) {
      setSubmitError('Ocorreu um erro ao enviar. Tente novamente em alguns instantes.')
      setSubmitting(false)
      return
    }

    clearDraft(slug)
    setSubmitted(true)
  }

  // ── Tela de agradecimento ────────────────────────────────────────────────
  if (submitted) {
    return (
      <div className={styles.root}>
        <div className={styles.thankYou}>
          <WaMark size="3rem" className={styles.thankYouMark} />
          <h1 className={styles.thankYouTitle}>Enviado!</h1>
          <p className={styles.thankYouText}>
            {schema.thankYou ?? 'Suas respostas foram recebidas. Em breve entraremos em contato.'}
          </p>
          <Button as="a" href="/" variant="ghost">Voltar ao site</Button>
        </div>
      </div>
    )
  }

  const progress = ((page / totalPages) * 100).toFixed(0)

  return (
    <div className={styles.root}>
      <div className={styles.inner}>
        {/* Cabeçalho */}
        <header className={styles.header}>
          <WaMark size="2rem" className={styles.brandMark} />
          <span className={styles.brandName}>Wa Labs</span>
        </header>

        {/* Intro (somente na primeira etapa) */}
        {page === 0 && schema.intro && (
          <p className={styles.pageDesc} style={{ marginBottom: 'var(--space-6)' }}>
            {schema.intro}
          </p>
        )}

        {/* Aviso de rascunho */}
        {hasDraft && page === draft?.page && (
          <div className={styles.draftBanner}>
            💾 Rascunho salvo — você pode fechar e continuar depois.
          </div>
        )}

        {/* Progresso */}
        <div className={styles.progressWrap} aria-hidden="true">
          <div className={styles.progressMeta}>
            <span>{isLastPage ? 'Revisão' : schema.pages[page].title}</span>
            <span>
              {isLastPage ? totalPages : page + 1} / {totalPages}
            </span>
          </div>
          <div className={styles.track}>
            <div
              className={styles.bar}
              style={{ width: isLastPage ? '100%' : `${progress}%` }}
            />
          </div>
        </div>

        {/* Conteúdo da etapa */}
        <div className={styles.card} key={page}>
          {isLastPage ? (
            <ReviewStep
              schema={schema}
              answers={answers}
              consentId={consentId}
              consent={consent}
              onConsentChange={setConsent}
              submitError={submitError}
            />
          ) : (
            <PageStep
              page={page}
              schema={schema}
              answers={answers}
              errors={errors}
              onAnswer={setAnswer}
            />
          )}

          {/* Navegação */}
          <nav className={styles.nav} aria-label="Navegação do formulário">
            {page > 0 ? (
              <Button as="button" variant="ghost" onClick={goBack} disabled={submitting}>
                Voltar
              </Button>
            ) : (
              <span className={styles.navSpacer} />
            )}

            {isLastPage ? (
              <Button as="button" variant="primary" onClick={handleSubmit} disabled={submitting}>
                {submitting ? 'Enviando…' : 'Enviar'}
              </Button>
            ) : (
              <Button as="button" variant="primary" onClick={goNext}>
                {page === totalPages - 1 ? 'Revisar respostas' : 'Continuar'}
              </Button>
            )}
          </nav>
        </div>
      </div>
    </div>
  )
}

// ── Etapa de página ──────────────────────────────────────────────────────────

function PageStep({
  page,
  schema,
  answers,
  errors,
  onAnswer,
}: {
  page: number
  schema: BriefingSchema
  answers: Record<string, unknown>
  errors: Record<string, string>
  onAnswer: (id: string, value: unknown) => void
}) {
  const p = schema.pages[page]
  const visible = p.questions.filter((q) => isVisible(q, answers))

  return (
    <>
      <h2 className={styles.pageTitle}>{p.title}</h2>
      {p.description && <p className={styles.pageDesc}>{p.description}</p>}
      {visible.map((q) => (
        <div key={q.id} id={`field-${q.id}`}>
          <FieldRenderer
            question={q as Question}
            value={answers[q.id]}
            onChange={(val) => onAnswer(q.id, val)}
            error={errors[q.id]}
          />
        </div>
      ))}
      {visible.length === 0 && (
        <p style={{ color: 'var(--color-text-muted)' }}>Nenhuma pergunta nesta etapa.</p>
      )}
    </>
  )
}

// ── Etapa de revisão ─────────────────────────────────────────────────────────

function ReviewStep({
  schema,
  answers,
  consentId,
  consent,
  onConsentChange,
  submitError,
}: {
  schema: BriefingSchema
  answers: Record<string, unknown>
  consentId: string
  consent: boolean
  onConsentChange: (v: boolean) => void
  submitError: string | null
}) {
  return (
    <>
      <h2 className={styles.pageTitle}>Revise suas respostas</h2>
      <p className={styles.pageDesc}>
        Confira tudo antes de enviar. Se quiser corrigir algo, use o botão Voltar.
      </p>
      <div className={styles.review}>
        {schema.pages.map((p) => {
          const visible = p.questions.filter((q) => isVisible(q, answers))
          if (visible.length === 0) return null
          return (
            <div key={p.title} className={styles.reviewPage}>
              <p className={styles.reviewPageTitle}>{p.title}</p>
              {visible.map((q) => (
                <div key={q.id} className={styles.reviewItem}>
                  <p className={styles.reviewQuestion}>{q.title}</p>
                  <ReviewAnswer question={q} value={answers[q.id]} />
                </div>
              ))}
            </div>
          )
        })}
      </div>

      <div className={styles.consentWrap}>
        <label className={styles.consentLabel} htmlFor={consentId}>
          <input
            id={consentId}
            type="checkbox"
            className={styles.consentCheckbox}
            checked={consent}
            onChange={(e) => onConsentChange(e.target.checked)}
          />
          Concordo que a Wa Labs use estas informações para preparar minha proposta.{' '}
          <a href="/privacidade" target="_blank" rel="noreferrer" className={styles.consentLink}>
            Política de privacidade
          </a>
        </label>
      </div>

      {submitError && (
        <p className={styles.fieldError} role="alert" style={{ marginTop: 'var(--space-3)' }}>
          {submitError}
        </p>
      )}
    </>
  )
}

function ReviewAnswer({ question, value }: { question: Question; value: unknown }) {
  if (value === undefined || value === null || value === '') {
    return <p className={`${styles.reviewAnswer} ${styles.reviewEmpty}`}>Não respondido</p>
  }
  if (Array.isArray(value)) {
    if (value.length === 0) {
      return <p className={`${styles.reviewAnswer} ${styles.reviewEmpty}`}>Nenhuma seleção</p>
    }
    if (value[0] instanceof File) {
      return (
        <p className={styles.reviewAnswer}>
          {(value as File[]).map((f) => f.name).join(', ')}
        </p>
      )
    }
    // multipla: resolve labels das opções
    const labels = (value as string[]).map((v) => {
      const opt = question.options?.find((o) => o.value === v)
      return opt?.label ?? v
    })
    return <p className={styles.reviewAnswer}>{labels.join(', ')}</p>
  }
  if (typeof value === 'string' && question.options) {
    const opt = question.options.find((o) => o.value === value)
    return <p className={styles.reviewAnswer}>{opt?.label ?? value}</p>
  }
  return <p className={styles.reviewAnswer}>{String(value)}</p>
}
