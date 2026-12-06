import { createClient } from '@supabase/supabase-js'
import type { BriefingSchema } from './format/types'

const url = import.meta.env.VITE_SUPABASE_URL as string
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string

if (!url || !key) {
  throw new Error(
    '[supabase] VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY precisam estar no .env',
  )
}

export const supabase = createClient(url, key, {
  auth: {
    flowType: 'implicit',
    detectSessionInUrl: true,
  },
})

// ─── Tipos das tabelas ────────────────────────────────────────────────────────

export type FormStatus = 'rascunho' | 'publicado' | 'encerrado'
export type SubmissionStatus = 'nova' | 'em_analise' | 'virou_projeto' | 'arquivada'

export interface DbForm {
  id: string
  slug: string
  title: string
  client_name: string | null
  source_text: string
  schema: BriefingSchema
  status: FormStatus
  created_at: string
  updated_at: string
}

export interface DbSubmission {
  id: string
  form_id: string
  schema_snapshot: BriefingSchema
  answers: Record<string, unknown>
  status: SubmissionStatus
  notes: string | null
  consent_at: string
  created_at: string
}

// ─── Helpers públicos (formulário público) ────────────────────────────────────

/** Busca um formulário publicado pela slug via RPC (sem RLS). */
export async function getPublishedForm(
  slug: string,
): Promise<{ id: string; title: string; schema: BriefingSchema } | null> {
  const { data, error } = await supabase.rpc('get_published_form', { p_slug: slug })
  if (error || !data || data.length === 0) return null
  return data[0] as { id: string; title: string; schema: BriefingSchema }
}

/** Envia uma resposta (anônimo). */
export async function submitBriefing(params: {
  formId: string
  answers: Record<string, unknown>
  consentAt: string
  startedAt: string
}) {
  return supabase.from('submissions').insert({
    form_id: params.formId,
    answers: { ...params.answers, _started_at: params.startedAt },
    consent_at: params.consentAt,
    // schema_snapshot preenchido pelo trigger
    schema_snapshot: {},
  })
}

/** Faz upload de arquivo para o bucket. */
export async function uploadBriefingFile(
  formId: string,
  submissionId: string,
  file: File,
): Promise<string | null> {
  const ext = file.name.split('.').pop() ?? 'bin'
  const path = `${formId}/${submissionId}/${crypto.randomUUID()}.${ext}`
  const { error } = await supabase.storage
    .from('briefing-uploads')
    .upload(path, file, { upsert: false })
  if (error) return null
  return path
}

// ─── Helpers admin ────────────────────────────────────────────────────────────

export async function listForms() {
  return supabase
    .from('forms')
    .select('id, slug, title, client_name, status, created_at, updated_at')
    .order('created_at', { ascending: false })
}

export async function getForm(id: string) {
  return supabase.from('forms').select('*').eq('id', id).single()
}

export async function upsertForm(form: Partial<DbForm> & { slug: string; title: string }) {
  if (form.id) {
    return supabase.from('forms').update(form).eq('id', form.id).select().single()
  }
  return supabase.from('forms').insert(form).select().single()
}

export async function listSubmissions(formId: string) {
  return supabase
    .from('submissions')
    .select('id, form_id, status, notes, consent_at, created_at, answers')
    .eq('form_id', formId)
    .order('created_at', { ascending: false })
}

export async function getSubmission(id: string) {
  return supabase.from('submissions').select('*').eq('id', id).single()
}

export async function updateSubmission(
  id: string,
  patch: Partial<Pick<DbSubmission, 'status' | 'notes'>>,
) {
  return supabase.from('submissions').update(patch).eq('id', id)
}

export async function getSignedUrl(path: string, expiresIn = 3600) {
  return supabase.storage
    .from('briefing-uploads')
    .createSignedUrl(path, expiresIn)
}

/** Conta respostas novas (status = 'nova') por formulário. */
export async function countNewSubmissions(formId: string): Promise<number> {
  const { count } = await supabase
    .from('submissions')
    .select('id', { count: 'exact', head: true })
    .eq('form_id', formId)
    .eq('status', 'nova')
  return count ?? 0
}
