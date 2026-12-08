import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useI18n } from '../lib/i18n';

interface CreateCollectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (name: string, isPrivate: boolean) => void;
}

export const CreateCollectionModal: React.FC<CreateCollectionModalProps> = ({
  isOpen,
  onClose,
  onCreate,
}) => {
  const { t } = useI18n();
  const [name, setName] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setName('');
      setIsPrivate(false);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onCreate(trimmed, isPrivate);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-cluster-dialog-title"
        onClick={(e) => e.stopPropagation()}
        style={{ boxShadow: 'var(--shadow-popover)' }}
        className="animate-cosmos-fade relative flex w-[380px] max-w-full flex-col rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-popover)] p-6"
      >
        <div className="flex items-center justify-between">
          <span className="w-8" />
          <h2
            id="create-cluster-dialog-title"
            data-testid="create-cluster-dialog-title"
            className="text-[15px] font-medium text-[var(--text-primary)]"
          >
            {t('createCol.title')}
          </h2>
          <button
            type="button"
            data-testid="create-cluster-dialog-close-btn"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-tertiary)] transition-colors hover:bg-[var(--bg-elevation)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col">
          <input
            ref={inputRef}
            data-testid="create-cluster-dialog-name-input"
            type="text"
            maxLength={24}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t('createCol.namePlaceholder')}
            className="w-full bg-transparent py-4 text-center text-[26px] font-medium tracking-tight text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)]/50 focus:outline-none"
          />
          <div className="mb-6 text-center text-[11px] text-[var(--text-tertiary)]">
            {name.length}/24
          </div>

          <div className="mb-6 flex items-center justify-between rounded-2xl bg-[var(--bg-elevation)] px-4 py-3.5">
            <div>
              <div className="text-[14px] font-medium text-[var(--text-primary)]">
                {t('createCol.privateLabel')}
              </div>
              <div className="text-[12px] text-[var(--text-tertiary)]">
                {t('createCol.privateDesc')}
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isPrivate}
              data-testid="create-cluster-dialog-private-switch"
              data-checked={isPrivate ? '' : undefined}
              onClick={() => setIsPrivate((prev) => !prev)}
              className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200 ${
                isPrivate ? 'bg-[var(--btn-primary-bg)]' : 'bg-[var(--text-tertiary)]/35'
              }`}
            >
              <span
                className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-[var(--bg-primary)] shadow-sm transition-transform duration-200 ${
                  isPrivate ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <button
            type="submit"
            disabled={!name.trim()}
            className="h-12 w-full rounded-full bg-[var(--btn-primary-bg)] text-[14px] font-medium text-[var(--btn-primary-text)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-35"
          >
            {t('profile.createCollection')}
          </button>
        </form>
      </div>
    </div>
  );
};
