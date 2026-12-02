/**
 * Especificação do formato de texto Wa Briefing.
 * Usada no botão "Copiar instruções pro Claude" do painel.
 */
export const WA_BRIEFING_SPEC = `
# Formato de texto Wa Briefing

A unidade é a linha. Linhas em branco são ignoradas. // começa comentário.

## Cabeçalho (antes da primeira página)

  # Título do formulário        ← obrigatório
  slug: nome-unico              ← obrigatório; letras minúsculas, números e hífens
  cliente: Nome                 ← opcional
  intro: Texto de introdução    ← opcional
  agradecimento: Texto final    ← opcional

## Página

  ## Nome da página
  > Descrição da página (opcional, logo após o título)

## Pergunta

  ? Título [tipo] * #id

  - type: obrigatório (veja tabela abaixo)
  - *: torna a pergunta obrigatória
  - #id: opcional; só necessário quando outra pergunta referencia esta

  Tipos disponíveis:
    texto, paragrafo, email, telefone, link, numero, data,
    escolha, multipla, lista, escala, escala 1-5, arquivo, arquivo multiplo

## Propriedades (2 espaços de indentação abaixo da pergunta)

  ajuda: texto de ajuda
  placeholder: texto de placeholder
  mostrar se: <id> = valor1, valor2
  mostrar se: <id> preenchido

  Opções (escolha, multipla, lista):
    - Rótulo
    - Rótulo = valor-slug
    - Outro…              ← opção "outro" com campo livre

## Exemplo

  # Briefing · Projeto
  slug: projeto-2025
  cliente: Maria
  intro: Responda com calma, leva cerca de 5 minutos.
  agradecimento: Obrigado! Entrarei em contato em breve.

  ## Sobre o projeto
  > Conte um pouco sobre o que você precisa.

  ? Nome completo [texto] *
  ? E-mail [email] * #email
  ? Tipo de projeto [escolha] * #tipo
    - Site institucional = site
    - Loja virtual = loja
    - App mobile = app
    - Outro…
  ? Descreva o app [paragrafo]
    ajuda: Seja o mais específico possível.
    mostrar se: tipo = app
  ? Arquivos de referência [arquivo multiplo]
    ajuda: Logos, fotos, referências visuais.
`.trim()

/** Prompt pronto para colar no Claude junto com a spec. */
export function buildClaudePrompt(clientOrService: string): string {
  return `Crie um briefing para ${clientOrService} no formato Wa Briefing abaixo.\n\n${WA_BRIEFING_SPEC}`
}
