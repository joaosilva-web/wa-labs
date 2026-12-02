import type { Condition, Page, Question } from '../format/types'

/** Verifica se uma pergunta deve ser exibida com base na condição e nas respostas atuais. */
export function isVisible(question: Question, answers: Record<string, unknown>): boolean {
  const cond = question.condition
  if (!cond) return true
  return evalCondition(cond, answers)
}

function evalCondition(cond: Condition, answers: Record<string, unknown>): boolean {
  const answer = answers[cond.questionId]
  if (cond.type === 'filled') {
    return answer !== undefined && answer !== '' && answer !== null &&
      !(Array.isArray(answer) && answer.length === 0)
  }
  if (cond.type === 'equals') {
    if (Array.isArray(answer)) {
      return cond.values.some((v) => answer.includes(v))
    }
    return cond.values.includes(answer as string)
  }
  return true
}

/** Retorna o erro de cada pergunta visível obrigatória não respondida. */
export function validatePage(
  page: Page,
  answers: Record<string, unknown>,
): Record<string, string> {
  const errors: Record<string, string> = {}
  for (const q of page.questions) {
    if (!isVisible(q, answers)) continue
    if (!q.required) continue
    const val = answers[q.id]
    if (isEmpty(val)) {
      errors[q.id] = 'Este campo é obrigatório.'
    }
  }
  return errors
}

function isEmpty(val: unknown): boolean {
  if (val === undefined || val === null || val === '') return true
  if (Array.isArray(val) && val.length === 0) return true
  return false
}

/** Filtra as respostas, removendo perguntas invisíveis (não serão enviadas). */
export function filterVisibleAnswers(
  pages: Page[],
  answers: Record<string, unknown>,
): Record<string, unknown> {
  const result: Record<string, unknown> = {}
  for (const page of pages) {
    for (const q of page.questions) {
      if (isVisible(q, answers) && answers[q.id] !== undefined) {
        result[q.id] = answers[q.id]
      }
    }
  }
  return result
}

const DRAFT_PREFIX = 'wa-briefing-draft-'

export function saveDraft(slug: string, data: { answers: Record<string, unknown>; page: number }) {
  try {
    localStorage.setItem(DRAFT_PREFIX + slug, JSON.stringify(data))
  } catch { /* storage indisponível */ }
}

export function loadDraft(slug: string): { answers: Record<string, unknown>; page: number } | null {
  try {
    const raw = localStorage.getItem(DRAFT_PREFIX + slug)
    if (!raw) return null
    return JSON.parse(raw) as { answers: Record<string, unknown>; page: number }
  } catch { return null }
}

export function clearDraft(slug: string) {
  try { localStorage.removeItem(DRAFT_PREFIX + slug) } catch { /* noop */ }
}
