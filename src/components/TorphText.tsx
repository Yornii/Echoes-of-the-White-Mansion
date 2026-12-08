import React from 'react';
import { useI18n } from '../lib/i18n';

interface TorphTextProps {
  saved: boolean;
}

/**
 * Replicates Cosmos's [torph-root] per-character morph between "Save" and "Saved"
 * (400ms cubic-bezier(0.19, 1, 0.22, 1)), with localized zh-CN support.
 */
export const TorphText: React.FC<TorphTextProps> = ({ saved }) => {
  const { locale, t } = useI18n();
  if (locale === 'zh-CN') {
    return (
      <span data-torph-root="" className="inline-flex items-center overflow-hidden">
        {saved ? t('element.saved') : t('element.save')}
      </span>
    );
  }
  return (
    <span data-torph-root="" className="inline-flex items-center overflow-hidden">
      {'Save'.split('').map((ch, idx) => (
        <span key={idx} className="torph-char">
          {ch}
        </span>
      ))}
      <span
        className="torph-char overflow-hidden"
        style={{
          maxWidth: saved ? '12px' : '0px',
          opacity: saved ? 1 : 0,
          transform: saved ? 'translateY(0)' : 'translateY(4px)',
        }}
      >
        d
      </span>
    </span>
  );
};
