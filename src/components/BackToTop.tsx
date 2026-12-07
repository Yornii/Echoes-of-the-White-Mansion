import React, { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';

interface BackToTopProps {
  disabled?: boolean;
}

export const BackToTop: React.FC<BackToTopProps> = ({ disabled = false }) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 700);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (disabled) return null;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      className={`fixed right-8 bottom-8 z-40 hidden h-[40px] items-center gap-2 rounded-full bg-[var(--btn-primary-bg)] px-4 text-[13px] font-medium text-[var(--btn-primary-text)] shadow-[0_10px_28px_rgba(0,0,0,0.2)] transition-opacity duration-[250ms] ease-in-out hover:opacity-90 md:inline-flex ${
        visible ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
      }`}
    >
      <ArrowUp className="h-3.5 w-3.5" />
      <span>Back to top</span>
    </button>
  );
};
