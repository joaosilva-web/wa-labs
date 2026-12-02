/** Versão do formato de texto. Incrementar quando quebrar compatibilidade. */
export const FORMAT_VERSION = 1

// ─── Tipos de campo ───────────────────────────────────────────────────────────

export const FIELD_TYPES = [
  'texto',
  'paragrafo',
  'email',
  'telefone',
  'link',
  'numero',
  'data',
  'escolha',
  'multipla',
  'lista',
  'escala',
  'arquivo',
] as const

export type FieldType = (typeof FIELD_TYPES)[number]

// ─── Opção de escolha/multipla/lista ─────────────────────────────────────────

export interface Option {
  label: string
  value: string
  /** true quando for a opção "Outro…" com campo de texto livre */
  isOther?: true
}

// ─── Condição de visibilidade ─────────────────────────────────────────────────

export type Condition =
  | { type: 'equals'; questionId: string; values: string[] }
  | { type: 'filled'; questionId: string }

// ─── Questão ──────────────────────────────────────────────────────────────────

export interface Question {
  id: string
  title: string
  type: FieldType
  required: boolean
  help?: string
  placeholder?: string
  options?: Option[]      // escolha, multipla, lista
  scaleMin?: number       // escala: mínimo (default 0)
  scaleMax?: number       // escala: máximo (default 10)
  multiple?: boolean      // arquivo multiplo
  condition?: Condition
  /** Linha original no texto, para erros contextualizados */
  _line: number
}

// ─── Página ───────────────────────────────────────────────────────────────────

export interface Page {
  title: string
  description?: string
  questions: Question[]
}

// ─── Schema completo ──────────────────────────────────────────────────────────

export interface BriefingSchema {
  formatVersion: typeof FORMAT_VERSION
  slug: string
  title: string
  clientName?: string
  intro?: string
  thankYou?: string
  pages: Page[]
}

// ─── Problemas do parser ──────────────────────────────────────────────────────

export interface Issue {
  line?: number
  message: string
  severity: 'error' | 'warning'
}
