import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { CosmosElement } from '../types/cosmos';

interface LightboxModalProps {
  element: CosmosElement | null;
  onClose: () => void;
}

export const LightboxModal: React.FC<LightboxModalProps> = ({ element, onClose }) => {
  useEffect(() => {
    if (!element) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [element, onClose]);

  if (!element) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex cursor-zoom-out items-center justify-center bg-black/88 p-6 backdrop-blur-sm"
    >
      <button
        type="button"
        aria-label="Close lightbox"
        onClick={onClose}
        className="absolute top-6 right-6 flex h-10 w-10 items-center justify-center rounded-full bg-white/12 text-white transition-colors hover:bg-white/22"
      >
        <X className="h-5 w-5" />
      </button>

      <img
        src={element.imageUrl}
        alt={element.title}
        onClick={(e) => e.stopPropagation()}
        className="animate-cosmos-fade max-h-[88vh] max-w-[90vw] cursor-default rounded-2xl object-contain shadow-2xl"
      />
    </div>
  );
};
