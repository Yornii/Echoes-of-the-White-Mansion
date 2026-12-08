import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { SAVED_BY_PROFILES } from '../data/mockData';
import { useI18n } from '../lib/i18n';
import { CollectionConnection } from '../types/cosmos';

interface SavedByModalProps {
  isOpen: boolean;
  savedCount: number;
  connections: CollectionConnection[];
  onClose: () => void;
  onOpenCollectionSlug?: (slug: string) => void;
}

export const SavedByModal: React.FC<SavedByModalProps> = ({
  isOpen,
  savedCount,
  connections,
  onClose,
  onOpenCollectionSlug,
}) => {
  const { t } = useI18n();
  const [tab, setTab] = useState<'profiles' | 'collections'>('profiles');
  const [followedHandles, setFollowedHandles] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const toggleFollow = (handle: string) => {
    setFollowedHandles((prev) => {
      const next = new Set(prev);
      if (next.has(handle)) next.delete(handle);
      else next.add(handle);
      return next;
    });
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Saved by"
        onClick={(e) => e.stopPropagation()}
        style={{ boxShadow: 'var(--shadow-popover)' }}
        className="animate-cosmos-fade flex max-h-[75vh] w-[420px] max-w-full flex-col overflow-hidden rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-popover)]"
      >
        <div className="flex items-center justify-between border-b border-[var(--border-primary)] px-5 py-4">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setTab('profiles')}
              className={`rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
                tab === 'profiles'
                  ? 'bg-[var(--bg-elevation)] text-[var(--text-primary)]'
                  : 'text-[var(--text-tertiary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {Math.max(savedCount - 9, 12)} {t('savedBy.profiles')}
            </button>
            <button
              type="button"
              onClick={() => setTab('collections')}
              className={`rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
                tab === 'collections'
                  ? 'bg-[var(--bg-elevation)] text-[var(--text-primary)]'
                  : 'text-[var(--text-tertiary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {Math.max(savedCount - 3, 18)} {t('savedBy.collections')}
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-tertiary)] hover:bg-[var(--bg-elevation)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-3">
          {tab === 'profiles'
            ? SAVED_BY_PROFILES.map((person) => {
                const isFollowing = followedHandles.has(person.handle);
                return (
                  <div
                    key={person.handle}
                    className="flex items-center justify-between rounded-2xl px-3 py-2.5 hover:bg-[var(--bg-elevation)]"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={person.avatar}
                        alt={person.name}
                        className="h-10 w-10 rounded-full object-cover"
                      />
                      <div>
                        <div className="text-[14px] font-medium text-[var(--text-primary)]">
                          {person.name}
                        </div>
                        <div className="text-[12px] text-[var(--text-tertiary)]">
                          {person.handle}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleFollow(person.handle)}
                      className={`rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors ${
                        isFollowing
                          ? 'border border-[var(--border-primary)] bg-[var(--bg-card)] text-[var(--text-primary)]'
                          : 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)] hover:opacity-90'
                      }`}
                    >
                      {isFollowing ? 'Following' : 'Follow'}
                    </button>
                  </div>
                );
              })
            : connections.map((conn) => (
                <button
                  key={conn.id}
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenCollectionSlug?.(conn.slug);
                  }}
                  className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left hover:bg-[var(--bg-elevation)]"
                >
                  <img
                    src={conn.thumbnail}
                    alt={conn.name}
                    className="h-11 w-11 rounded-xl object-cover"
                  />
                  <div>
                    <div className="text-[14px] font-medium text-[var(--text-primary)]">
                      {conn.name}
                    </div>
                    <div className="text-[12px] text-[var(--text-tertiary)]">
                      {conn.elementCount} · {conn.handle}
                    </div>
                  </div>
                </button>
              ))}
        </div>
      </div>
    </div>
  );
};
