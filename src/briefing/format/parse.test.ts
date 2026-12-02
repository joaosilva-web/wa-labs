import { describe, expect, it } from 'vitest'
import { parseBriefing } from './parse'
import { schemaToText } from './serialize'

// ─── Exemplo completo da spec ─────────────────────────────────────────────────

const FULL_EXAMPLE = `
# Briefing · Marca pessoal + site
slug: marlon
cliente: Marlon
intro: Este briefing me ajuda a entender quem você é, como você trabalha e o que o site precisa fazer por você. Leva uns 10 minutos. O que não souber, pode deixar em branco.
agradecimento: Valeu! Recebi suas respostas. Vou estudar tudo e te chamo no WhatsApp com os próximos passos.

## Sobre você
? Nome completo [texto] *
? Nome profissional [texto]
  ajuda: Como você quer aparecer no site.
? Cidade onde mora [texto]
? Instagram [texto]
  placeholder: @seuperfil
? Idiomas que você fala [texto]
  placeholder: Português, inglês…

## Agência
> Isso define como as marcas vão falar com você pelo site.
? Você está com alguma agência hoje? [escolha] * #agencia
  - Sim, com uma agência = sim1
  - Sim, com mais de uma = sim2
  - Já estive, mas não estou mais = ja
  - Não, trabalho por conta própria = nao
? Nome da agência (ou agências) e cidade [texto]
  mostrar se: agencia = sim1, sim2
? Link da sua página na agência [link]
  mostrar se: agencia = sim1, sim2
? Como as marcas devem falar com você? [multipla]
  mostrar se: agencia = ja, nao
  - WhatsApp
  - E-mail
  - Direct do Instagram

## O site
? Em que idioma? [escolha]
  - Português
  - Inglês
  - Os dois
? Quer contar mais alguma coisa? [paragrafo]
`

// ─── Testes: exemplo completo ─────────────────────────────────────────────────

describe('parseBriefing — exemplo completo', () => {
  it('parseia sem erros', () => {
    const result = parseBriefing(FULL_EXAMPLE)
    expect(result.errors).toHaveLength(0)
    expect(result.schema).toBeDefined()
  })

  it('cabeçalho correto', () => {
    const { schema } = parseBriefing(FULL_EXAMPLE)
    expect(schema!.slug).toBe('marlon')
    expect(schema!.title).toBe('Briefing · Marca pessoal + site')
    expect(schema!.clientName).toBe('Marlon')
    expect(schema!.intro).toContain('10 minutos')
    expect(schema!.thankYou).toContain('WhatsApp')
  })

  it('3 páginas', () => {
    const { schema } = parseBriefing(FULL_EXAMPLE)
    expect(schema!.pages).toHaveLength(3)
    expect(schema!.pages[0].title).toBe('Sobre você')
    expect(schema!.pages[1].title).toBe('Agência')
    expect(schema!.pages[2].title).toBe('O site')
  })

  it('descrição de página', () => {
    const { schema } = parseBriefing(FULL_EXAMPLE)
    expect(schema!.pages[1].description).toContain('marcas vão falar')
  })

  it('pergunta obrigatória com *', () => {
    const { schema } = parseBriefing(FULL_EXAMPLE)
    const q = schema!.pages[0].questions[0]
    expect(q.title).toBe('Nome completo')
    expect(q.required).toBe(true)
    expect(q.type).toBe('texto')
  })

  it('id explícito #agencia', () => {
    const { schema } = parseBriefing(FULL_EXAMPLE)
    const agencia = schema!.pages[1].questions.find((q) => q.id === 'agencia')
    expect(agencia).toBeDefined()
    expect(agencia!.type).toBe('escolha')
    expect(agencia!.options).toHaveLength(4)
    expect(agencia!.options![1].value).toBe('sim2')
  })

  it('placeholder', () => {
    const { schema } = parseBriefing(FULL_EXAMPLE)
    const ig = schema!.pages[0].questions.find((q) => q.placeholder === '@seuperfil')
    expect(ig).toBeDefined()
  })

  it('ajuda', () => {
    const { schema } = parseBriefing(FULL_EXAMPLE)
    const q = schema!.pages[0].questions[1]
    expect(q.help).toContain('aparecer no site')
  })

  it('condição de visibilidade', () => {
    const { schema } = parseBriefing(FULL_EXAMPLE)
    const q = schema!.pages[1].questions[1]
    expect(q.condition).toEqual({ type: 'equals', questionId: 'agencia', values: ['sim1', 'sim2'] })
  })

  it('multipla com condição', () => {
    const { schema } = parseBriefing(FULL_EXAMPLE)
    const q = schema!.pages[1].questions.find((q) => q.type === 'multipla')
    expect(q).toBeDefined()
    expect(q!.condition).toEqual({ type: 'equals', questionId: 'agencia', values: ['ja', 'nao'] })
    expect(q!.options).toHaveLength(3)
  })
})

// ─── Testes: cada erro ────────────────────────────────────────────────────────

describe('parseBriefing — erros', () => {
  it('tipo desconhecido', () => {
    const r = parseBriefing('# T\nslug: t\n## P\n? Foo [invalido]')
    expect(r.errors.some((e) => e.message.includes('Tipo desconhecido'))).toBe(true)
  })

  it('#id duplicado', () => {
    const r = parseBriefing('# T\nslug: t\n## P\n? A [escolha] * #foo\n  - x\n? B [texto] #foo')
    expect(r.errors.some((e) => e.message.includes('duplicado') && e.message.includes('foo'))).toBe(true)
  })

  it('mostrar se com id inexistente', () => {
    const r = parseBriefing('# T\nslug: t\n## P\n? A [texto]\n  mostrar se: inexistente = val')
    expect(r.errors.some((e) => e.message.includes('"inexistente"'))).toBe(true)
  })

  it('mostrar se com valor que não existe nas opções', () => {
    const r = parseBriefing('# T\nslug: t\n## P\n? A [escolha] * #cor\n  - Vermelho = vermelho\n? B [texto]\n  mostrar se: cor = azul')
    expect(r.errors.some((e) => e.message.includes('"azul"'))).toBe(true)
  })

  it('escolha sem opções', () => {
    const r = parseBriefing('# T\nslug: t\n## P\n? A [escolha]')
    expect(r.errors.some((e) => e.message.includes('não tem opções'))).toBe(true)
  })

  it('multipla sem opções', () => {
    const r = parseBriefing('# T\nslug: t\n## P\n? A [multipla]')
    expect(r.errors.some((e) => e.message.includes('não tem opções'))).toBe(true)
  })

  it('lista sem opções', () => {
    const r = parseBriefing('# T\nslug: t\n## P\n? A [lista]')
    expect(r.errors.some((e) => e.message.includes('não tem opções'))).toBe(true)
  })

  it('pergunta fora de página', () => {
    const r = parseBriefing('# T\nslug: t\n? Foo [texto]')
    expect(r.errors.some((e) => e.message.includes('fora de uma página'))).toBe(true)
  })

  it('slug ausente', () => {
    const r = parseBriefing('# T\n## P\n? A [texto]')
    expect(r.errors.some((e) => e.message.includes('slug'))).toBe(true)
  })

  it('slug inválido (maiúsculas)', () => {
    const r = parseBriefing('# T\nslug: MeuSlug\n## P\n? A [texto]')
    expect(r.errors.some((e) => e.message.includes('Slug inválido'))).toBe(true)
  })

  it('slug inválido (espaços)', () => {
    const r = parseBriefing('# T\nslug: meu slug\n## P\n? A [texto]')
    expect(r.errors.some((e) => e.message.includes('Slug inválido'))).toBe(true)
  })

  it('propriedade desconhecida', () => {
    const r = parseBriefing('# T\nslug: t\n## P\n? A [texto]\n  xablau: valor')
    expect(r.errors.some((e) => e.message.includes('desconhecida') && e.message.includes('xablau'))).toBe(true)
  })
})

// ─── Testes: avisos ───────────────────────────────────────────────────────────

describe('parseBriefing — avisos', () => {
  it('página sem perguntas', () => {
    const r = parseBriefing('# T\nslug: t\n## Vazia\n## Cheia\n? A [texto] *')
    expect(r.warnings.some((w) => w.message.includes('Vazia'))).toBe(true)
  })

  it('sem pergunta obrigatória', () => {
    const r = parseBriefing('# T\nslug: t\n## P\n? A [texto]')
    expect(r.warnings.some((w) => w.message.includes('obrigatória'))).toBe(true)
  })
})

// ─── Testes: ida e volta texto → schema → texto ───────────────────────────────

describe('schemaToText — ida e volta', () => {
  it('roundtrip sem perda', () => {
    const r1 = parseBriefing(FULL_EXAMPLE)
    expect(r1.errors).toHaveLength(0)
    const text2 = schemaToText(r1.schema!)
    const r2 = parseBriefing(text2)
    expect(r2.errors).toHaveLength(0)
    // Propriedades essenciais preservadas
    expect(r2.schema!.slug).toBe(r1.schema!.slug)
    expect(r2.schema!.title).toBe(r1.schema!.title)
    expect(r2.schema!.pages).toHaveLength(r1.schema!.pages.length)
    for (let pi = 0; pi < r1.schema!.pages.length; pi++) {
      const p1 = r1.schema!.pages[pi]
      const p2 = r2.schema!.pages[pi]
      expect(p2.title).toBe(p1.title)
      expect(p2.questions).toHaveLength(p1.questions.length)
      for (let qi = 0; qi < p1.questions.length; qi++) {
        const q1 = p1.questions[qi]
        const q2 = p2.questions[qi]
        expect(q2.id).toBe(q1.id)
        expect(q2.type).toBe(q1.type)
        expect(q2.required).toBe(q1.required)
        expect(q2.condition).toEqual(q1.condition)
      }
    }
  })
})

// ─── Testes: condições multipla ───────────────────────────────────────────────

describe('condição com multipla', () => {
  it('mostrar se funciona para multipla', () => {
    const r = parseBriefing(`
# T
slug: t

## P
? Canais [multipla] * #canais
  - WhatsApp = wa
  - E-mail = email
? Qual WhatsApp? [texto]
  mostrar se: canais = wa
`)
    expect(r.errors).toHaveLength(0)
    const q = r.schema!.pages[0].questions[1]
    expect(q.condition).toEqual({ type: 'equals', questionId: 'canais', values: ['wa'] })
  })
})

// ─── Testes: escala e arquivo ─────────────────────────────────────────────────

describe('tipos especiais', () => {
  it('escala padrão 0-10', () => {
    const r = parseBriefing('# T\nslug: t\n## P\n? Nota [escala] *')
    expect(r.errors).toHaveLength(0)
    const q = r.schema!.pages[0].questions[0]
    expect(q.type).toBe('escala')
    expect(q.scaleMin).toBe(0)
    expect(q.scaleMax).toBe(10)
  })

  it('escala customizada 1-5', () => {
    const r = parseBriefing('# T\nslug: t\n## P\n? Nota [escala 1-5] *')
    expect(r.errors).toHaveLength(0)
    const q = r.schema!.pages[0].questions[0]
    expect(q.scaleMin).toBe(1)
    expect(q.scaleMax).toBe(5)
  })

  it('arquivo multiplo', () => {
    const r = parseBriefing('# T\nslug: t\n## P\n? Fotos [arquivo multiplo]')
    expect(r.errors).toHaveLength(0)
    const q = r.schema!.pages[0].questions[0]
    expect(q.type).toBe('arquivo')
    expect(q.multiple).toBe(true)
  })

  it('opção Outro…', () => {
    const r = parseBriefing('# T\nslug: t\n## P\n? T [escolha] *\n  - Sim\n  - Outro…')
    expect(r.errors).toHaveLength(0)
    const opts = r.schema!.pages[0].questions[0].options!
    expect(opts[1].isOther).toBe(true)
    expect(opts[1].value).toBe('__other__')
  })
})

// ─── Testes: comentários e linhas em branco ───────────────────────────────────

describe('sintaxe', () => {
  it('comentários são ignorados', () => {
    const r = parseBriefing('# T\nslug: t\n// comentário\n## P\n? A [texto] *')
    expect(r.errors).toHaveLength(0)
    expect(r.schema!.pages[0].questions).toHaveLength(1)
  })

  it('linhas em branco são ignoradas', () => {
    const r = parseBriefing('\n\n# T\n\nslug: t\n\n## P\n\n? A [texto] *\n\n')
    expect(r.errors).toHaveLength(0)
  })
})
