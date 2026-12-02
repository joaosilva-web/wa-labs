import { useEffect, useState } from 'react'
import { Button } from '../../components/Button'
import { getForm, listSubmissions, type DbForm, type DbSubmission, type SubmissionStatus } from '../supabase'
import styles from './Painel.module.css'

interface Props {
  formId: string
  onBack: () => void
  onSelect: (id: string) => void
}

type SubmissionRow = Pick<DbSubmission, 'id' | 'status' | 'notes' | 'consent_at' | 'created_at' | 'answers'>

const STATUS_LABELS: Record<SubmissionStatus, string> = {
  nova: 'Nova',
  em_analise: 'Em análise',
  virou_projeto: 'Virou projeto',
  arquivada: 'Arquivada',
}

export function ResponseList({ formId, onBack, onSelect }: Props) {
  const [form, setForm] = useState<DbForm | null>(null)
  const [rows, setRows] = useState<SubmissionRow[]>([])
  const [filter, setFilter] = useState<SubmissionStatus | 'todas'>('todas')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([getForm(formId), listSubmissions(formId)]).then(([{ data: f }, { data: s }]) => {
      if (f) setForm(f as DbForm)
      setRows((s as SubmissionRow[]) ?? [])
      setLoading(false)
    })
  }, [formId])

  const filtered = filter === 'todas' ? rows : rows.filter((r) => r.status === filter)

  function exportCSV() {
    if (filtered.length === 0) return
    const cols = ['id', 'criado_em', 'status', 'notas', ...Object.keys(filtered[0].answers ?? {}).filter((k) => !k.startsWith('_'))]
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`
    const lines = [
      cols.join(','),
      ...filtered.map((r) => [
        esc(r.id),
        esc(new Date(r.created_at).toLocaleString('pt-BR')),
        esc(r.status),
        esc(r.notes ?? ''),
        ...cols.slice(4).map((c) => esc((r.answers as Record<string, unknown>)[c])),
      ].join(',')),
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `briefing-${form?.slug ?? formId}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <>
      <div className={styles.topbar}>
        <button className={styles.backBtn} onClick={onBack}>← Briefings</button>
        <div className={styles.topbarSep} />
        <span className={styles.topbarTitle}>{form?.title ?? '…'} — Respostas</span>
      </div>

      <div className={styles.page}>
        <div className={styles.toolbar}>
          <select
            className={styles.toolbarSelect}
            value={filter}
            onChange={(e) => setFilter(e.target.value as SubmissionStatus | 'todas')}
          >
            <option value="todas">Todas as respostas</option>
            {(Object.keys(STATUS_LABELS) as SubmissionStatus[]).map((s) => (
              <option key={s} value={s}>{STATUS_LABELS[s]}</option>
            ))}
          </select>
          <Button as="button" variant="ghost" onClick={exportCSV} disabled={filtered.length === 0}>
            Exportar CSV
          </Button>
          <span style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-muted)', marginLeft: 'auto' }}>
            {filtered.length} resposta{filtered.length !== 1 ? 's' : ''}
          </span>
        </div>

        {loading ? (
          <p style={{ color: 'var(--color-text-muted)' }}>Carregando…</p>
        ) : filtered.length === 0 ? (
          <div className={styles.empty}>
            <p>Nenhuma resposta{filter !== 'todas' ? ' com este status' : ''}.</p>
          </div>
        ) : (
          <table className={styles.responseTable}>
            <thead>
              <tr>
                <th>Data</th>
                <th>Status</th>
                <th>Notas</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr
                  key={r.id}
                  className={styles.responseRow}
                  onClick={() => onSelect(r.id)}
                >
                  <td>{new Date(r.created_at).toLocaleString('pt-BR')}</td>
                  <td><StatusBadge status={r.status} /></td>
                  <td style={{ color: 'var(--color-text-muted)', maxWidth: 240, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {r.notes ?? '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  )
}

function StatusBadge({ status }: { status: SubmissionStatus }) {
  const labels = STATUS_LABELS
  const cls = {
    nova: styles.badgeLive,
    em_analise: styles.badgeDraft,
    virou_projeto: styles.badgeLive,
    arquivada: styles.badgeClosed,
  }[status] ?? styles.badgeDraft
  return <span className={`${styles.badge} ${cls}`}>{labels[status]}</span>
}
