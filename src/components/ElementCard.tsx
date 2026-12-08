import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  Flag,
  Heart,
  Layers,
  Maximize2,
  MoreHorizontal,
  Play,
  ScanSearch,
} from 'lucide-react';
import { CosmosElement, UserCollection } from '../types/cosmos';
import { useI18n } from '../lib/i18n';
import { ClusterPickerPopover } from './ClusterPickerPopover';
import { TorphText } from './TorphText';

interface ElementCardProps {
  element: CosmosElement;
  collections: UserCollection[];
  isLiked: boolean;
  onToggleLike: (id: string) => void;
  onToggleCollection: (collectionId: string, elementId: string) => void;
  onOpenCreateCollection: (pendingElementId: string) => void;
  onOpenDetail: (element: CosmosElement) => void;
  onVisualSearch?: (element: CosmosElement) => void;
  onPopupStateChange?: (isOpen: boolean) => void;
  onContextMenu?: (e: React.MouseEvent) => void;
}

export const ElementCard: React.FC<ElementCardProps> = ({
  element,
  collections,
  isLiked,
  onToggleLike,
  onToggleCollection,
  onOpenCreateCollection,
  onOpenDetail,
  onVisualSearch,
  onPopupStateChange,
  onContextMenu,
}) => {
  const { t } = useI18n();
  const [openPopup, setOpenPopup] = useState<'save' | 'connect' | 'more' | null>(null);
  const [popoverAlign, setPopoverAlign] = useState<'left' | 'right'>('right');
  const [burstKey, setBurstKey] = useState(0);
  const [imgError, setImgError] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const savedCollections = collections.filter((c) => c.elementIds.includes(element.id));
  const isSaved = savedCollections.length > 0;
  const primaryCollectionName = savedCollections[0]?.name || 'Profile';

  const setPopupWithNotify = (next: 'save' | 'connect' | 'more' | null) => {
    setOpenPopup(next);
    onPopupStateChange?.(next !== null);
  };

  const togglePopup = (target: 'save' | 'connect' | 'more') => {
    if (openPopup === target) {
      setPopupWithNotify(null);
      return;
    }
    if (cardRef.current) {
      const rect = cardRef.current.getBoundingClientRect();
      const neededWidth = target === 'more' ? 270 : 340;
      setPopoverAlign(rect.right < neededWidth ? 'left' : 'right');
    }
    setPopupWithNotify(target);
  };

  useEffect(() => {
    if (!openPopup) return;
    const handleOutside = (e: MouseEvent) => {
      if (cardRef.current && !cardRef.current.contains(e.target as Node)) {
        setPopupWithNotify(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPopupWithNotify(null);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [openPopup]);

  const isPopupOpen = openPopup !== null;

  return (
    <div
      ref={cardRef}
      onContextMenu={(e) => {
        if (onContextMenu) {
          e.preventDefault();
          setPopupWithNotify(null);
          onContextMenu(e);
        }
      }}
      className="group/tile animate-cosmos-fade relative w-full"
    >
      {/* Rounded border container — zero scale & zero shadow change on hover per spec */}
      <div
        className="relative block w-full overflow-hidden rounded-[14px] border border-[var(--border-primary)]"
        style={{
          aspectRatio: `${element.aspectRatio}`,
          backgroundColor: element.dominantColor,
        }}
      >
        <button
          type="button"
          data-testid="element-tile-link"
          onClick={() => onOpenDetail(element)}
          className="block h-full w-full cursor-pointer text-left focus:outline-none"
        >
          {!imgError ? (
            <img
              src={element.thumbUrl || element.imageUrl}
              alt={element.title}
              loading="lazy"
              decoding="async"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover opacity-100"
            />
          ) : (
            <div className="flex h-full w-full items-end p-4 text-xs font-medium text-black/45">
              {element.title}
            </div>
          )}
        </button>

        {/* Permanent media-type badges (carousel / video) */}
        {element.mediaType === 'carousel' && (
          <div
            data-testid="element-tile-carousel-badge"
            className="pointer-events-none absolute top-4 right-4 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-[2px]"
          >
            <Layers className="h-3.5 w-3.5" />
          </div>
        )}
        {element.mediaType === 'video' && (
          <div
            data-testid="element-tile-play-badge"
            className="pointer-events-none absolute top-4 right-4 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-[2px]"
          >
            <Play className="h-3.5 w-3.5 fill-white" />
          </div>
        )}

        {/* Scrim overlay — locked open while any child popover/menu is open */}
        <div
          data-testid="element-tile-actions"
          data-popup-open={isPopupOpen ? '' : undefined}
          className={`pointer-events-none absolute inset-0 z-20 transition-all duration-200 ${
            isPopupOpen
              ? 'bg-black/30 opacity-100'
              : 'bg-black/0 opacity-0 group-hover/tile:bg-black/28 group-hover/tile:opacity-100'
          }`}
        />

        {/* Top-Right Save / Saved (TorphText) + Profile v controls */}
        <div
          className={`pointer-events-auto absolute top-2.5 right-2.5 z-30 flex items-center gap-1.5 transition-opacity duration-200 ${
            isPopupOpen ? 'opacity-100' : 'opacity-0 group-hover/tile:opacity-100'
          }`}
        >
          {isSaved && (
            <button
              type="button"
              data-testid="element-tile-connect-btn"
              onClick={(e) => {
                e.stopPropagation();
                togglePopup('connect');
              }}
              className="flex h-[34px] max-w-[120px] items-center gap-1 rounded-full bg-white/20 px-3 text-[13px] font-medium text-white backdrop-blur-sm transition-colors hover:bg-white/30"
            >
              <span className="truncate">{primaryCollectionName}</span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0" />
            </button>
          )}

          <button
            type="button"
            data-testid="element-tile-quick-connect-btn"
            aria-haspopup="dialog"
            onClick={(e) => {
              e.stopPropagation();
              togglePopup('save');
            }}
            className={`flex h-[34px] items-center justify-center rounded-full px-4 text-[13px] font-medium transition-all duration-300 ${
              isSaved
                ? 'border border-white/35 bg-black/35 text-white backdrop-blur-sm hover:bg-white/20'
                : 'bg-[#111111] text-white hover:bg-[#262626]'
            }`}
          >
            <TorphText saved={isSaved} />
          </button>
        </div>

        {/* Bottom-Right Frosted Like (with burst ring) & More (...) buttons */}
        <div
          className={`pointer-events-auto absolute right-2.5 bottom-2.5 z-30 flex items-center gap-1.5 transition-opacity duration-200 ${
            isPopupOpen ? 'opacity-100' : 'opacity-0 group-hover/tile:opacity-100'
          }`}
        >
          <button
            type="button"
            aria-label="Like"
            aria-pressed={isLiked}
            onClick={(e) => {
              e.stopPropagation();
              if (!isLiked) setBurstKey((k) => k + 1);
              onToggleLike(element.id);
            }}
            className="relative flex h-[34px] w-[34px] items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-sm transition-colors duration-300 hover:bg-white/30"
          >
            {burstKey > 0 && isLiked && (
              <span
                key={burstKey}
                className="animate-burst-ring pointer-events-none absolute inset-0 rounded-full border-2 border-rose-400"
              />
            )}
            <Heart
              className={`h-4 w-4 transition-transform ${
                isLiked ? 'animate-heart-pop fill-rose-500 text-rose-500' : 'text-white'
              }`}
            />
          </button>

          <button
            type="button"
            aria-label="More"
            aria-haspopup="menu"
            onClick={(e) => {
              e.stopPropagation();
              togglePopup('more');
            }}
            className="flex h-[34px] w-[34px] items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-sm transition-colors duration-300 hover:bg-white/30"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Anchored Popovers rendered outside overflow-hidden so they never clip */}
      {(openPopup === 'save' || openPopup === 'connect') && (
        <div
          className={`absolute top-[42px] z-50 ${
            popoverAlign === 'left' ? 'left-2.5' : 'right-2.5'
          }`}
        >
          <ClusterPickerPopover
            elementId={element.id}
            collections={collections}
            align={popoverAlign}
            showMultiSaveHint={openPopup === 'save' && isSaved}
            onToggleCollection={(colId, elId, keepOpen) => {
              onToggleCollection(colId, elId);
              if (!keepOpen) setPopupWithNotify(null);
            }}
            onOpenCreateCollection={() => {
              setPopupWithNotify(null);
              onOpenCreateCollection(element.id);
            }}
          />
        </div>
      )}

      {/* More (...) 248px 6-item Menu */}
      {openPopup === 'more' && (
        <div
          role="menu"
          onClick={(e) => e.stopPropagation()}
          style={{ boxShadow: 'var(--shadow-popover)' }}
          className={`absolute bottom-[46px] z-50 w-[248px] rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-popover)] p-2 text-[var(--text-primary)] ${
            popoverAlign === 'left' ? 'left-2.5' : 'right-2.5'
          }`}
        >
          {[
            { icon: Download, label: t('menu.download'), action: () => setPopupWithNotify(null) },
            { icon: Copy, label: t('menu.copyImage'), action: () => setPopupWithNotify(null) },
            {
              icon: Maximize2,
              label: t('menu.viewCanvas'),
              action: () => {
                setPopupWithNotify(null);
                onOpenDetail(element);
              },
            },
            {
              icon: ScanSearch,
              label: t('menu.visualSearch'),
              action: () => {
                setPopupWithNotify(null);
                onVisualSearch?.(element);
              },
            },
            { icon: ExternalLink, label: t('menu.source'), action: () => setPopupWithNotify(null) },
            { icon: Flag, label: t('menu.report'), action: () => setPopupWithNotify(null), danger: true },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                role="menuitem"
                onClick={item.action}
                className={`flex h-12 w-full items-center gap-3 rounded-2xl px-3.5 text-[14px] font-medium transition-colors hover:bg-[var(--bg-elevation)] ${
                  item.danger ? 'text-rose-500' : 'text-[var(--text-primary)]'
                }`}
              >
                <Icon className="h-4 w-4 opacity-75" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
