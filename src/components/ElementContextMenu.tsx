import React, { useEffect, useRef } from 'react';
import {
  Copy,
  Download,
  ExternalLink,
  EyeOff,
  Flag,
  Maximize2,
  ScanSearch,
} from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { CosmosElement } from '../types/cosmos';

interface ElementContextMenuProps {
  element: CosmosElement | null;
  position: { x: number; y: number } | null;
  onClose: () => void;
  onDownload: (el: CosmosElement) => void;
  onCopyImage: (el: CosmosElement) => void;
  onViewCanvas: (el: CosmosElement) => void;
  onVisualSearch: (el: CosmosElement) => void;
  onNotInterested: (el: CosmosElement) => void;
  onReport: (el: CosmosElement) => void;
}

export const ElementContextMenu: React.FC<ElementContextMenuProps> = ({
  element,
  position,
  onClose,
  onDownload,
  onCopyImage,
  onViewCanvas,
  onVisualSearch,
  onNotInterested,
  onReport,
}) => {
  const { t } = useI18n();
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!element) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const handleScroll = () => onClose();
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
      window.removeEventListener('scroll', handleScroll);
    };
  }, [element, onClose]);

  if (!element || !position) return null;

  // Clamp within viewport bounds (menu ~248x396px)
  const clampedX = Math.min(position.x, window.innerWidth - 264);
  const clampedY = Math.min(position.y, window.innerHeight - 408);

  const items = [
    {
      label: t('menu.download'),
      icon: Download,
      testId: 'right-click-element-download-btn',
      action: () => onDownload(element),
    },
    {
      label: t('menu.copyImage'),
      icon: Copy,
      testId: 'right-click-element-copy-image-btn',
      action: () => onCopyImage(element),
    },
    {
      label: t('menu.viewCanvas'),
      icon: Maximize2,
      action: () => onViewCanvas(element),
    },
    {
      label: t('menu.visualSearch'),
      icon: ScanSearch,
      action: () => onVisualSearch(element),
    },
    {
      label: t('menu.source'),
      icon: ExternalLink,
      action: () => onDownload(element),
    },
    {
      label: t('menu.notInterested'),
      icon: EyeOff,
      action: () => onNotInterested(element),
    },
    {
      label: t('menu.report'),
      icon: Flag,
      danger: true,
      action: () => onReport(element),
    },
  ];

  return (
    <div
      ref={menuRef}
      role="group"
      aria-label="Element context menu"
      style={{
        left: Math.max(12, clampedX),
        top: Math.max(12, clampedY),
        boxShadow: 'var(--shadow-popover)',
      }}
      className="animate-cosmos-fade fixed z-[70] w-[248px] rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-popover)] p-2"
    >
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.label}
            type="button"
            role="menuitem"
            data-testid={item.testId}
            onClick={() => {
              item.action();
              onClose();
            }}
            className={`flex h-13 w-full items-center justify-between rounded-2xl px-4 text-[14px] font-medium transition-colors hover:bg-[var(--bg-elevation)] ${
              item.danger ? 'text-rose-500' : 'text-[var(--text-primary)]'
            }`}
          >
            <span>{item.label}</span>
            <Icon className="h-4 w-4 opacity-70" />
          </button>
        );
      })}
    </div>
  );
};
