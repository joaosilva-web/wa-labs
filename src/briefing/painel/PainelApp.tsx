import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../supabase'
import { Login } from './Login'
import { FormList } from './FormList'
import { FormEditor } from './FormEditor'
import { ResponseList } from './ResponseList'
import { ResponseDetail } from './ResponseDetail'
import { WaMark } from '../../components/WaMark'
import styles from './Painel.module.css'

type Screen =
  | { name: 'list' }
  | { name: 'editor'; formId: string | null }
  | { name: 'responses'; formId: string }
  | { name: 'detail'; formId: string; submissionId: string }

export function PainelApp() {
  const [session, setSession] = useState<Session | null | undefined>(undefined) // undefined = loading
  const [isAdmin, setIsAdmin] = useState(false)
  const [screen, setScreen] = useState<Screen>({ name: 'list' })

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })
    return () => subscription.unsubscribe()
  }, [])

  // Check admin membership whenever session changes
  useEffect(() => {
    if (!session?.user) {
      setIsAdmin(false)
      return
    }
    supabase
      .from('admins')
      .select('email', { count: 'exact', head: true })
      .eq('email', session.user.email ?? '')
      .then(({ count }) => setIsAdmin((count ?? 0) > 0))
  }, [session])

  // Loading
  if (session === undefined) {
    return (
      <div className={styles.loadingPage}>
        <WaMark size="2rem" drawIn />
      </div>
    )
  }

  // Not authenticated
  if (!session) {
    return <Login onLoggedIn={() => {}} />
  }

  // Authenticated but not an admin
  if (!isAdmin) {
    return (
      <div className={styles.loadingPage}>
        <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-4)' }}>
          <WaMark size="2rem" />
          <p style={{ fontWeight: 600 }}>Acesso negado</p>
          <p style={{ color: 'var(--color-text-muted)', fontSize: 'var(--text-sm)' }}>
            Este e-mail ({session.user.email}) não tem permissão de acesso ao painel.
          </p>
          <button
            onClick={() => supabase.auth.signOut()}
            style={{ background: 'none', border: 'none', color: 'var(--color-primary)', cursor: 'pointer', fontSize: 'var(--text-sm)' }}
          >
            Sair
          </button>
        </div>
      </div>
    )
  }

  // Admin screens
  return (
    <div className={styles.root}>
      {screen.name === 'list' && (
        <>
          <div className={styles.topbar}>
            <span className={styles.topbarBrand}>
              <WaMark size="1.25rem" />
              Wa Labs · Painel
            </span>
            <div style={{ flex: 1 }} />
            <button
              onClick={() => supabase.auth.signOut()}
              style={{ background: 'none', border: 'none', color: 'var(--color-text-muted)', cursor: 'pointer', fontSize: 'var(--text-sm)' }}
            >
              Sair
            </button>
          </div>
          <FormList
            onSelect={(id) => setScreen({ name: 'editor', formId: id })}
            onNew={() => setScreen({ name: 'editor', formId: null })}
            onViewResponses={(id) => setScreen({ name: 'responses', formId: id })}
          />
        </>
      )}

      {screen.name === 'editor' && (
        <FormEditor
          formId={screen.formId}
          onBack={() => setScreen({ name: 'list' })}
          onViewResponses={(id) => setScreen({ name: 'responses', formId: id })}
        />
      )}

      {screen.name === 'responses' && (
        <ResponseList
          formId={screen.formId}
          onBack={() => setScreen({ name: 'list' })}
          onSelect={(id) => setScreen({ name: 'detail', formId: screen.formId, submissionId: id })}
        />
      )}

      {screen.name === 'detail' && (
        <ResponseDetail
          submissionId={screen.submissionId}
          onBack={() => setScreen({ name: 'responses', formId: screen.formId })}
        />
      )}
    </div>
  )
}
