import { useState } from 'react'
import { Button } from '../../components/Button'
import { WaMark } from '../../components/WaMark'
import { supabase } from '../supabase'
import styles from './Painel.module.css'

interface Props {
  onLoggedIn: () => void
}

export function Login({ onLoggedIn: _ }: Props) {
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim()) return
    setState('sending')
    setErrorMsg('')

    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: window.location.origin + '/painel' },
    })

    if (error) {
      setState('error')
      setErrorMsg(error.message)
    } else {
      setState('sent')
    }
  }

  return (
    <div className={styles.loginPage}>
      <div className={styles.loginCard}>
        <div className={styles.loginHeader}>
          <WaMark size="2rem" />
          <div>
            <p className={styles.loginTitle}>Painel Wa Labs</p>
            <p className={styles.loginSub}>Acesso restrito a administradores</p>
          </div>
        </div>

        {state === 'sent' ? (
          <p className={styles.loginMsg}>
            Link enviado para <strong>{email}</strong>.<br />
            Verifique sua caixa de entrada e clique no link para entrar.
          </p>
        ) : (
          <form onSubmit={handleSubmit}>
            <label className={styles.loginLabel} htmlFor="login-email">
              E-mail
            </label>
            <input
              id="login-email"
              type="email"
              className={styles.loginInput}
              placeholder="seu@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
            <Button
              as="button"
              type="submit"
              variant="primary"
              style={{ width: '100%' }}
              disabled={state === 'sending'}
            >
              {state === 'sending' ? 'Enviando…' : 'Enviar link de acesso'}
            </Button>
            {state === 'error' && (
              <p className={`${styles.loginMsg} ${styles.loginError}`}>{errorMsg}</p>
            )}
          </form>
        )}
      </div>
    </div>
  )
}
