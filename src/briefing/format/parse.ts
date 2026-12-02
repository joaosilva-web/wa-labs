import {
  FIELD_TYPES,
  FORMAT_VERSION,
  type BriefingSchema,
  type FieldType,
  type Issue,
  type Page,
  type Question,
} from './types'

// ─── Resultado ────────────────────────────────────────────────────────────────

export interface ParseResult {
  schema?: BriefingSchema
  errors: Issue[]
  warnings: Issue[]
  /** Erros + avisos em ordem de linha, com severity preenchido */
  issues: Issue[]
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
}

const SLUG_RE = /^[a-z0-9][a-z0-9-]*[a-z0-9]$|^[a-z0-9]$/

// ─── Estado interno do parser ─────────────────────────────────────────────────

interface ParseState {
  errors: Issue[]
  warnings: Issue[]
  slug: string
  title: string
  clientName?: string
  intro?: string
  thankYou?: string
  pages: Page[]
  currentPage: Page | null
  currentQuestion: Question | null
  seenIds: Map<string, number>  // id → linha onde foi definido
  usedAutoIds: Set<string>
}

function err(state: ParseState, line: number, message: string) {
  state.errors.push({ line, message, severity: 'error' })
}
function warn(state: ParseState, line: number, message: string) {
  state.warnings.push({ line, message, severity: 'warning' })
}

function uniqueId(base: string, used: Set<string>): string {
  let id = slugify(base) || 'campo'
  if (!used.has(id)) { used.add(id); return id }
  let n = 2
  while (used.has(`${id}-${n}`)) n++
  used.add(`${id}-${n}`)
  return `${id}-${n}`
}

function flushQuestion(state: ParseState) {
  if (!state.currentQuestion || !state.currentPage) return
  state.currentPage.questions.push(state.currentQuestion)
  state.currentQuestion = null
}

// ─── Parsers de linha ─────────────────────────────────────────────────────────

/** `? Título [tipo] * #id` */
function parseQuestionLine(raw: string, lineNum: number, state: ParseState) {
  // extrai o interior dos colchetes
  const bracketMatch = raw.match(/\[([^\]]+)\]/)
  const typePart = bracketMatch ? bracketMatch[1].trim() : ''

  // remove o bloco de tipo do texto restante
  const withoutBracket = raw.replace(/\[([^\]]+)\]/, '')

  // obrigatório?
  const required = withoutBracket.includes('*')

  // id explícito?
  const idMatch = withoutBracket.match(/#([a-z0-9_-]+)/i)
  const explicitId = idMatch ? idMatch[1].toLowerCase() : null

  // título: tudo antes do [tipo], sem o * e o #id
  const title = withoutBracket
    .replace(/\*/, '')
    .replace(/#[a-z0-9_-]+/gi, '')
    .trim()

  if (!title) { err(state, lineNum, 'Pergunta sem título.'); return }

  // tipo
  let type: FieldType = 'texto'
  let scaleMin = 0
  let scaleMax = 10
  let multiple = false

  if (typePart) {
    const lc = typePart.toLowerCase()

    if (lc === 'arquivo multiplo' || lc === 'arquivo múltiplo') {
      type = 'arquivo'
      multiple = true
    } else if (lc.startsWith('escala')) {
      type = 'escala'
      const rangeMatch = lc.match(/(\d+)\s*[-–]\s*(\d+)/)
      if (rangeMatch) {
        scaleMin = parseInt(rangeMatch[1], 10)
        scaleMax = parseInt(rangeMatch[2], 10)
      }
    } else if (FIELD_TYPES.includes(lc as FieldType)) {
      type = lc as FieldType
    } else {
      err(state, lineNum, `Tipo desconhecido: "${typePart}". Tipos válidos: ${FIELD_TYPES.join(', ')}.`)
      return
    }
  }

  // id final
  let id: string
  if (explicitId) {
    if (state.seenIds.has(explicitId)) {
      err(state, lineNum, `#id duplicado: "${explicitId}" (já definido na linha ${state.seenIds.get(explicitId)}).`)
    } else {
      state.seenIds.set(explicitId, lineNum)
    }
    id = explicitId
  } else {
    id = uniqueId(title, state.usedAutoIds)
    state.seenIds.set(id, lineNum)
  }

  if (!state.currentPage) {
    err(state, lineNum, 'Pergunta fora de uma página. Use ## para criar uma página primeiro.')
    return
  }

  flushQuestion(state)
  state.currentQuestion = {
    id,
    title,
    type,
    required,
    ...(multiple ? { multiple } : {}),
    ...(type === 'escala' ? { scaleMin, scaleMax } : {}),
    _line: lineNum,
  }
}

/** Linha indentada (propriedade da pergunta atual) */
function parsePropertyLine(raw: string, lineNum: number, state: ParseState) {
  const q = state.currentQuestion
  if (!q) {
    err(state, lineNum, 'Propriedade sem pergunta acima.')
    return
  }

  // opção: `- Rótulo` ou `- Rótulo = valor`
  if (raw.startsWith('- ')) {
    const content = raw.slice(2).trim()
    const eqIdx = content.lastIndexOf('=')
    let label: string, value: string, isOther: true | undefined

    if (content.endsWith('…') || content.endsWith('...')) {
      label = content
      value = '__other__'
      isOther = true
    } else if (eqIdx > 0) {
      label = content.slice(0, eqIdx).trim()
      value = content.slice(eqIdx + 1).trim()
    } else {
      label = content
      value = slugify(content) || content.toLowerCase()
    }

    if (!['escolha', 'multipla', 'lista'].includes(q.type)) {
      err(state, lineNum, `Opções só são válidas para escolha, multipla e lista (tipo atual: ${q.type}).`)
      return
    }
    if (!q.options) q.options = []
    q.options.push({ label, value, ...(isOther ? { isOther } : {}) })
    return
  }

  const colonIdx = raw.indexOf(':')
  if (colonIdx < 0) {
    err(state, lineNum, `Propriedade inválida (sem ":"): "${raw}".`)
    return
  }
  const key = raw.slice(0, colonIdx).trim().toLowerCase()
  const value = raw.slice(colonIdx + 1).trim()

  switch (key) {
    case 'ajuda':       q.help = value; break
    case 'placeholder': q.placeholder = value; break
    case 'mostrar se':  /* processado na fase 2 */ q._condRaw = value; q._condLine = lineNum; break
    default:
      err(state, lineNum, `Propriedade desconhecida: "${key}". Use ajuda, placeholder, mostrar se ou opções com -.`)
  }
}

// ─── Fase 2: resolver condições ───────────────────────────────────────────────

function resolveConditions(state: ParseState) {
  for (const page of state.pages) {
    for (const q of page.questions) {
      const raw = (q as Question & { _condRaw?: string })._condRaw
      const line = (q as Question & { _condLine?: number })._condLine ?? q._line

      if (!raw) continue
      delete (q as Question & { _condRaw?: string })._condRaw
      delete (q as Question & { _condLine?: number })._condLine

      // `mostrar se: <id> preenchido` ou `mostrar se: <id> = v1, v2`
      const filledMatch = raw.match(/^(\S+)\s+preenchido$/i)
      if (filledMatch) {
        const refId = filledMatch[1]
        if (!state.seenIds.has(refId)) {
          err(state, line, `mostrar se: id "${refId}" não foi definido antes desta pergunta.`)
          continue
        }
        q.condition = { type: 'filled', questionId: refId }
        continue
      }

      const eqMatch = raw.match(/^(\S+)\s*=\s*(.+)$/)
      if (!eqMatch) {
        err(state, line, `mostrar se: formato inválido. Use "<id> = valor1, valor2" ou "<id> preenchido".`)
        continue
      }

      const refId = eqMatch[1].trim()
      const values = eqMatch[2].split(',').map((v) => v.trim()).filter(Boolean)

      if (!state.seenIds.has(refId)) {
        err(state, line, `mostrar se: id "${refId}" não foi definido antes desta pergunta.`)
        continue
      }

      // verificar se os valores existem nas opções da pergunta referenciada
      const refQuestion = state.pages
        .flatMap((p) => p.questions)
        .find((q2) => q2.id === refId)

      if (refQuestion?.options) {
        const validValues = refQuestion.options.map((o) => o.value)
        for (const v of values) {
          if (!validValues.includes(v)) {
            err(state, line, `mostrar se: valor "${v}" não existe nas opções de "${refId}". Opções válidas: ${validValues.join(', ')}.`)
          }
        }
      }

      q.condition = { type: 'equals', questionId: refId, values }
    }
  }
}

// ─── Fase 2: validações pós-parse ─────────────────────────────────────────────

function validate(state: ParseState) {
  for (const page of state.pages) {
    if (page.questions.length === 0) {
      warn(state, 0, `Página "${page.title}" não tem perguntas.`)
    }
    for (const q of page.questions) {
      if (['escolha', 'multipla', 'lista'].includes(q.type) && (!q.options || q.options.length === 0)) {
        err(state, q._line, `"${q.title}" é do tipo ${q.type} mas não tem opções. Adicione com "- Rótulo".`)
      }
    }
  }

  const allQuestions = state.pages.flatMap((p) => p.questions)
  if (allQuestions.length > 0 && !allQuestions.some((q) => q.required)) {
    warn(state, 0, 'Nenhuma pergunta obrigatória (*). Considere marcar pelo menos uma.')
  }
}

// ─── Parser principal ─────────────────────────────────────────────────────────

export function parseBriefing(text: string): ParseResult {
  const lines = text.split('\n')
  const state: ParseState = {
    errors: [],
    warnings: [],
    slug: '',
    title: '',
    pages: [],
    currentPage: null,
    currentQuestion: null,
    seenIds: new Map(),
    usedAutoIds: new Set(),
  }

  let inHeader = true  // antes da primeira ## linha

  for (let i = 0; i < lines.length; i++) {
    const lineNum = i + 1
    const raw = lines[i]

    // Comentário
    if (raw.trimStart().startsWith('//')) continue

    // Linha em branco
    if (raw.trim() === '') continue

    // ── Título do formulário ────────────────────────────────────────────────
    if (raw.startsWith('# ')) {
      state.title = raw.slice(2).trim()
      continue
    }

    // ── Metadados do cabeçalho ──────────────────────────────────────────────
    if (inHeader && !raw.startsWith('## ') && !raw.startsWith('? ')) {
      const colonIdx = raw.indexOf(':')
      if (colonIdx > 0) {
        const key = raw.slice(0, colonIdx).trim().toLowerCase()
        const value = raw.slice(colonIdx + 1).trim()
        switch (key) {
          case 'slug':
            state.slug = value
            if (!SLUG_RE.test(value)) {
              err(state, lineNum, `Slug inválido: "${value}". Use apenas letras minúsculas, números e hífens.`)
            }
            break
          case 'cliente':      state.clientName = value; break
          case 'intro':        state.intro = value; break
          case 'agradecimento': state.thankYou = value; break
          default:
            // ignore unknown header keys silently — may be misindented question props
        }
      }
      continue
    }

    // ── Nova página ─────────────────────────────────────────────────────────
    if (raw.startsWith('## ')) {
      inHeader = false
      flushQuestion(state)
      if (state.currentPage) state.pages.push(state.currentPage)
      state.currentPage = { title: raw.slice(3).trim(), questions: [] }
      continue
    }

    // ── Descrição da página (`> texto`) ─────────────────────────────────────
    if (raw.startsWith('> ')) {
      if (state.currentPage && state.currentPage.questions.length === 0) {
        state.currentPage.description = (state.currentPage.description
          ? state.currentPage.description + ' '
          : '') + raw.slice(2).trim()
      }
      continue
    }

    // ── Nova pergunta ───────────────────────────────────────────────────────
    if (raw.startsWith('? ')) {
      inHeader = false
      parseQuestionLine(raw.slice(2).trim(), lineNum, state)
      continue
    }

    // ── Propriedade (indentada) ─────────────────────────────────────────────
    if (raw.startsWith('  ') || raw.startsWith('\t')) {
      parsePropertyLine(raw.trim(), lineNum, state)
      continue
    }

    // Linha não reconhecida: ignorar silenciosamente (pode ser linha em branco com espaços etc.)
  }

  // Fechar última pergunta e página
  flushQuestion(state)
  if (state.currentPage) state.pages.push(state.currentPage)

  // Fase 2
  resolveConditions(state)
  validate(state)

  // Erros obrigatórios de cabeçalho
  if (!state.title) {
    err(state, 1, 'Título obrigatório. Adicione "# Título do formulário" na primeira linha.')
  }
  if (!state.slug) {
    err(state, 1, 'slug obrigatório. Adicione "slug: nome-do-formulario" no cabeçalho.')
  }

  if (state.errors.length > 0) {
    const issues = [...state.errors, ...state.warnings].sort((a, b) => (a.line ?? 0) - (b.line ?? 0))
    return { errors: state.errors, warnings: state.warnings, issues }
  }

  // Limpar propriedades internas do parser antes de retornar
  const schema: BriefingSchema = {
    formatVersion: FORMAT_VERSION,
    slug: state.slug,
    title: state.title,
    ...(state.clientName ? { clientName: state.clientName } : {}),
    ...(state.intro ? { intro: state.intro } : {}),
    ...(state.thankYou ? { thankYou: state.thankYou } : {}),
    pages: state.pages.map((page) => ({
      ...page,
      questions: page.questions.map((q) => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { _line, ...clean } = q
        return clean as Question
      }),
    })),
  }

  const issues = state.warnings.slice()
  return { schema, errors: [], warnings: state.warnings, issues }
}

// Augment Question with internal parser fields (not part of public types)
declare module './types' {
  interface Question {
    _condRaw?: string
    _condLine?: number
  }
}
