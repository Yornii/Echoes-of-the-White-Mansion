import React from 'react';
import { Check, FolderPlus, Lock, Plus } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { UserCollection } from '../types/cosmos';

interface ClusterPickerPopoverProps {
  elementId: string;
  collections: UserCollection[];
  onToggleCollection: (collectionId: string, elementId: string, keepOpen?: boolean) => void;
  onOpenCreateCollection: () => void;
  showMultiSaveHint?: boolean;
  placement?: 'below' | 'above';
  align?: 'right' | 'left';
}

export const ClusterPickerPopover: React.FC<ClusterPickerPopoverProps> = ({
  elementId,
  collections,
  onToggleCollection,
  onOpenCreateCollection,
  showMultiSaveHint = false,
  placement = 'below',
  align = 'right',
}) => {
  const { t } = useI18n();
  const positionClasses =
    placement === 'above' ? 'bottom-[calc(100%+10px)]' : 'top-[calc(100%+8px)]';
  const alignClasses = align === 'left' ? 'left-0' : 'right-0';

  return (
    <div
      role="dialog"
      aria-label="Save to collection"
      onClick={(e) => e.stopPropagation()}
      style={{ boxShadow: 'var(--shadow-popover)' }}
      className={`absolute ${positionClasses} ${alignClasses} z-50 w-[320px] overflow-hidden rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-popover)] p-2 text-[var(--text-primary)]`}
    >
      {showMultiSaveHint && (
        <div className="mb-1.5 flex items-center justify-center rounded-2xl bg-[var(--bg-elevation)] px-3 py-2 text-[12px] font-medium text-[var(--text-tertiary)]">
          {t('picker.shiftHint')}
        </div>
      )}

      <div role="listbox" className="max-h-[240px] overflow-y-auto">
        {collections.map((col) => {
          const isSavedHere = col.elementIds.includes(elementId);
          return (
            <button
              key={col.id}
              type="button"
              role="option"
              aria-selected={isSavedHere}
              onClick={(e) => onToggleCollection(col.id, elementId, e.shiftKey)}
              className="group/row flex h-14 w-full items-center gap-3 rounded-2xl px-3 text-left transition-colors hover:bg-[var(--bg-elevation)]"
            >
              {col.isProfile ? (
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--btn-primary-bg)] text-[13px] font-semibold text-[var(--btn-primary-text)]">
                  Y
                </div>
              ) : (
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-elevation)] text-[13px] font-semibold text-[var(--text-primary)]">
                  {col.name.slice(0, 2).toUpperCase()}
                </div>
              )}

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-[14px] font-medium text-[var(--text-primary)]">
                    {col.name}
                  </span>
                  {col.isPrivate && (
                    <Lock className="h-3 w-3 shrink-0 text-[var(--text-tertiary)]" />
                  )}
                </div>
                <div className="truncate text-[12px] text-[var(--text-tertiary)]">
                  {col.elementIds.length > 0
                    ? `${col.elementIds.length} ${
                        col.elementIds.length === 1
                          ? t('home.elementCount')
                          : t('home.elementsCount')
                      }`
                    : col.subtitle || t('picker.zeroElements')}
                </div>
              </div>

              {isSavedHere ? (
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]">
                  <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                </span>
              ) : (
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--bg-elevation-hover)] text-[var(--text-primary)] opacity-0 transition-opacity group-hover/row:opacity-100">
                  <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
                </span>
              )}
            </button>
          );
        })}

        <button
          type="button"
          role="option"
          aria-selected={false}
          onClick={onOpenCreateCollection}
          className="flex h-14 w-full items-center gap-3 rounded-2xl px-3 text-left transition-colors hover:bg-[var(--bg-elevation)]"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevation)]/50 text-[var(--text-primary)]">
            <FolderPlus className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-[14px] font-medium text-[var(--text-primary)]">
              {t('profile.createCollection')}
            </div>
            <div className="text-[12px] text-[var(--text-tertiary)]">
              {t('picker.organizeSub')}
            </div>
          </div>
        </button>
      </div>
    </div>
  );
};
