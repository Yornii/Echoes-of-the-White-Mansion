import React from 'react';
import { Check } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { SaveToastData } from '../types/cosmos';

interface SaveToastProps {
  toast: SaveToastData | null;
  onDismiss: () => void;
  onView?: () => void;
}

export const SaveToast: React.FC<SaveToastProps> = ({ toast, onDismiss, onView }) => {
  const { t } = useI18n();
  if (!toast) return null;

  return (
    <div
      role="region"
      aria-label="Notifications"
      className="pointer-events-none fixed inset-x-0 bottom-7 z-[60] flex justify-center px-4"
    >
      <div
        role="dialog"
        className="animate-cosmos-fade pointer-events-auto flex items-center gap-3 rounded-full bg-[#161616] py-2 pr-4 pl-2 text-white shadow-[0_14px_36px_rgba(0,0,0,0.32)] ring-1 ring-white/10"
      >
        {toast.elementImage ? (
          <div className="relative h-9 w-9 overflow-hidden rounded-full bg-white/10">
            <img
              src={toast.elementImage}
              alt={toast.elementTitle}
              className="h-full w-full object-cover"
            />
            <span className="absolute inset-0 flex items-center justify-center bg-black/35">
              <Check className="h-4 w-4 text-white" strokeWidth={2.5} />
            </span>
          </div>
        ) : (
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/12">
            <Check className="h-4 w-4 text-white" strokeWidth={2.5} />
          </span>
        )}

        <div className="text-[13px]">
          {toast.customMessage ? (
            <span className="font-medium">{toast.customMessage}</span>
          ) : (
            <>
              <span className="font-medium">
                {toast.action === 'saved' ? t('toast.saved') : t('toast.removed')}
              </span>
              <span className="mx-1.5 text-white/45">·</span>
              <span className="text-white/75">
                {toast.action === 'saved'
                  ? `${t('toast.to')} ${toast.collectionName}`
                  : `${t('toast.from')} ${toast.collectionName}`}
              </span>
            </>
          )}
        </div>

        {toast.action !== 'info' && (
          <button
            type="button"
            onClick={() => {
              onView?.();
              onDismiss();
            }}
            className="ml-2 rounded-full bg-white/12 px-3 py-1 text-[12px] font-medium text-white transition-colors hover:bg-white/22"
          >
            {t('toast.view')}
          </button>
        )}
      </div>
    </div>
  );
};
