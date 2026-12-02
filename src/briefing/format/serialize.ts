import type { BriefingSchema, Condition, Question } from './types'

/** Converte um BriefingSchema de volta para o formato de texto Wa Briefing. */
export function schemaToText(schema: BriefingSchema): string {
  const lines: string[] = []

  lines.push(`# ${schema.title}`)
  lines.push(`slug: ${schema.slug}`)
  if (schema.clientName) lines.push(`cliente: ${schema.clientName}`)
  if (schema.intro)      lines.push(`intro: ${schema.intro}`)
  if (schema.thankYou)   lines.push(`agradecimento: ${schema.thankYou}`)

  for (const page of schema.pages) {
    lines.push('')
    lines.push(`## ${page.title}`)
    if (page.description) lines.push(`> ${page.description}`)

    for (const q of page.questions) {
      lines.push('')
      lines.push(questionToLine(q))
      if (q.help)        lines.push(`  ajuda: ${q.help}`)
      if (q.placeholder) lines.push(`  placeholder: ${q.placeholder}`)
      if (q.condition)   lines.push(`  mostrar se: ${conditionToText(q.condition)}`)
      for (const opt of q.options ?? []) {
        if (opt.isOther) {
          lines.push(`  - ${opt.label}`)
        } else if (slugOf(opt.label) === opt.value) {
          lines.push(`  - ${opt.label}`)
        } else {
          lines.push(`  - ${opt.label} = ${opt.value}`)
        }
      }
    }
  }

  return lines.join('\n') + '\n'
}

function questionToLine(q: Question): string {
  const type = typeToken(q)
  const required = q.required ? ' *' : ''

  // só emite #id se foi explicitamente definido (heurística: se slugify(title) !== id)
  const autoId = slugifySimple(q.title)
  const id = autoId !== q.id ? ` #${q.id}` : ''

  return `? ${q.title} [${type}]${required}${id}`
}

function typeToken(q: Question): string {
  if (q.type === 'arquivo' && q.multiple) return 'arquivo multiplo'
  if (q.type === 'escala') {
    const min = q.scaleMin ?? 0
    const max = q.scaleMax ?? 10
    if (min === 0 && max === 10) return 'escala'
    return `escala ${min}-${max}`
  }
  return q.type
}

function conditionToText(c: Condition): string {
  if (c.type === 'filled') return `${c.questionId} preenchido`
  return `${c.questionId} = ${c.values.join(', ')}`
}

function slugifySimple(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
}

function slugOf(label: string): string {
  return slugifySimple(label) || label.toLowerCase()
}
