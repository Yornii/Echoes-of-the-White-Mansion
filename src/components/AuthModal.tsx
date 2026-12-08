import React, { useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { supabase } from '../lib/supabase';

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: 'login' | 'signup';
  reason?: string;
  onClose: () => void;
  onAuthSuccess?: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialMode = 'login',
  reason,
  onClose,
  onAuthSuccess,
}) => {
  const { t } = useI18n();
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [handle, setHandle] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setError(null);
    }
  }, [isOpen, initialMode]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'signup') {
        const cleanHandle = handle.trim().replace(/^@/, '') || email.split('@')[0];
        const { error: signUpErr } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              handle: cleanHandle,
              display_name: cleanHandle,
            },
          },
        });
        if (signUpErr) throw signUpErr;
      } else {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInErr) throw signInErr;
      }
      onAuthSuccess?.();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={mode === 'login' ? 'Log in to Cosmos' : 'Sign up for Cosmos'}
        onClick={(e) => e.stopPropagation()}
        style={{ boxShadow: 'var(--shadow-popover)' }}
        className="animate-cosmos-fade relative w-[400px] max-w-full rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-popover)] p-7"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-5 right-5 flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-tertiary)] hover:bg-[var(--bg-elevation)] hover:text-[var(--text-primary)]"
        >
          <X className="h-4 w-4" />
        </button>

        {/* 6-dot Cosmos mark */}
        <div className="mb-4 flex justify-center text-[var(--text-primary)]">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
            <circle cx="12" cy="4.2" r="2.1" />
            <circle cx="18.7" cy="8.1" r="2.1" />
            <circle cx="18.7" cy="15.9" r="2.1" />
            <circle cx="12" cy="19.8" r="2.1" />
            <circle cx="5.3" cy="15.9" r="2.1" />
            <circle cx="5.3" cy="8.1" r="2.1" />
          </svg>
        </div>

        <h2 className="text-center text-[20px] font-medium tracking-tight text-[var(--text-primary)]">
          {mode === 'login' ? t('auth.welcomeBack') : t('auth.createAccountTitle')}
        </h2>
        <p className="mt-1.5 text-center text-[13px] text-[var(--text-tertiary)]">
          {reason || (mode === 'login' ? t('auth.loginSub') : t('auth.signupSub'))}
        </p>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-3.5">
          {mode === 'signup' && (
            <input
              type="text"
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              placeholder={t('auth.usernamePlaceholder')}
              maxLength={24}
              className="h-12 w-full rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-elevation)] px-4 text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:border-[var(--border-strong)] focus:outline-none"
            />
          )}

          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t('auth.emailPlaceholder')}
            className="h-12 w-full rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-elevation)] px-4 text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:border-[var(--border-strong)] focus:outline-none"
          />

          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t('auth.passwordPlaceholder')}
            className="h-12 w-full rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-elevation)] px-4 text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:border-[var(--border-strong)] focus:outline-none"
          />

          {error && (
            <div className="rounded-2xl bg-rose-500/10 px-4 py-2.5 text-[13px] text-rose-500">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[var(--btn-primary-bg)] text-[14px] font-medium text-[var(--btn-primary-text)] transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{mode === 'login' ? t('auth.loginBtn') : t('auth.signupBtn')}</span>
          </button>
        </form>

        <div className="mt-5 text-center text-[13px] text-[var(--text-tertiary)]">
          {mode === 'login' ? (
            <>
              {t('auth.noAccount')}{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError(null);
                }}
                className="font-medium text-[var(--text-primary)] underline underline-offset-2"
              >
                {t('auth.switchToSignup')}
              </button>
            </>
          ) : (
            <>
              {t('auth.hasAccount')}{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className="font-medium text-[var(--text-primary)] underline underline-offset-2"
              >
                {t('auth.switchToLogin')}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
