import React, { useState } from 'react';
import { QrCode, Search } from 'lucide-react';
import { ELEMENTS } from '../data/mockData';

interface LandingPageProps {
  onLogin: () => void;
  onExplore: () => void;
  onSubmitSearch: (q: string) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onLogin,
  onExplore,
  onSubmitSearch,
}) => {
  const [heroQuery, setHeroQuery] = useState('');

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]">
      {/* Anonymous Sticky 92px TopNav with 168px Vertical Gradient Scrim */}
      <header
        data-testid="topnav"
        className="pointer-events-none sticky top-0 z-40 flex h-[92px] w-full items-center justify-between px-6"
      >
        {/* 168px vertical gradient scrim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[168px]"
          style={{
            background:
              'linear-gradient(180deg, var(--color-background-paper) 0%, var(--color-background-paper) 15%, transparent 100%)',
          }}
        />

        {/* Left links */}
        <div className="pointer-events-auto flex items-center gap-5">
          <button
            type="button"
            onClick={onExplore}
            aria-label="Cosmos"
            className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-primary)]"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
              <circle cx="12" cy="4.2" r="2.1" />
              <circle cx="18.7" cy="8.1" r="2.1" />
              <circle cx="18.7" cy="15.9" r="2.1" />
              <circle cx="12" cy="19.8" r="2.1" />
              <circle cx="5.3" cy="15.9" r="2.1" />
              <circle cx="5.3" cy="8.1" r="2.1" />
            </svg>
          </button>
          <nav className="hidden items-center gap-1 xl:flex">
            {['Explore', 'Sequence', 'Shop'].map((label) => (
              <button
                key={label}
                type="button"
                onClick={onExplore}
                className="rounded-full px-3.5 py-2 text-[14px] font-medium text-[var(--text-tertiary)] transition-colors hover:text-[var(--text-primary)]"
              >
                {label}
              </button>
            ))}
          </nav>
        </div>

        {/* Centered COSMOS Wordmark */}
        <div className="pointer-events-auto absolute left-1/2 -translate-x-1/2 text-[17px] font-semibold tracking-[0.26em] text-[var(--text-primary)]">
          COSMOS
        </div>

        {/* Right Log in / Sign up pills */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onLogin}
            className="h-10 rounded-full border border-[var(--border-primary)] bg-[var(--bg-primary)] px-4 text-[14px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevation)]"
          >
            Log in
          </button>
          <button
            type="button"
            onClick={onLogin}
            className="h-10 rounded-full bg-[var(--btn-primary-bg)] px-4 text-[14px] font-medium text-[var(--btn-primary-text)] transition-opacity hover:opacity-90"
          >
            Sign up
          </button>
        </div>
      </header>

      {/* Hero Section (Search Pill & QR Squircle scroll away with Hero) */}
      <section className="relative mx-auto flex min-h-[calc(100vh-92px)] max-w-[1440px] flex-col items-center justify-center px-6 pb-20 text-center">
        {/* Ambient scattered visual cards */}
        <div className="pointer-events-none absolute inset-6 hidden overflow-hidden lg:block">
          {ELEMENTS.slice(0, 6).map((el, i) => {
            const positions = [
              'top-8 left-8 w-40',
              'top-14 right-14 w-44',
              'bottom-28 left-16 w-36',
              'top-1/2 left-4 w-32 -translate-y-1/2',
              'top-1/2 right-8 w-36 -translate-y-1/2',
              'bottom-36 right-64 w-32',
            ];
            return (
              <div
                key={el.id}
                className={`absolute overflow-hidden rounded-2xl border border-[var(--border-primary)] opacity-85 shadow-sm ${positions[i]}`}
                style={{ aspectRatio: `${el.aspectRatio}`, backgroundColor: el.dominantColor }}
              >
                <img src={el.imageUrl} alt={el.title} className="h-full w-full object-cover" />
              </div>
            );
          })}
        </div>

        <div className="relative z-10 max-w-xl">
          <h1 className="text-[44px] leading-[1.08] font-normal tracking-tight text-[var(--text-primary)] sm:text-[56px]">
            A discovery engine for creatives.
          </h1>
          <p className="mt-4 text-[16px] text-[var(--text-tertiary)]">
            Curate elements, organize collections, and explore visual culture without the noise.
          </p>

          {/* 64px Hero Search Pill */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSubmitSearch(heroQuery || 'chair');
            }}
            className="mx-auto mt-9 flex h-[64px] w-full max-w-[552px] items-center rounded-full border border-[var(--border-primary)] bg-[var(--bg-card)] px-5 shadow-[0_8px_30px_rgba(0,0,0,0.06)]"
          >
            <Search className="mr-3 h-5 w-5 text-[var(--text-tertiary)]" />
            <input
              type="text"
              value={heroQuery}
              onChange={(e) => setHeroQuery(e.target.value)}
              placeholder="Search anything — chair, brutalism, 35mm…"
              className="h-full flex-1 bg-transparent text-[16px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-full bg-[var(--btn-primary-bg)] px-5 py-2.5 text-[14px] font-medium text-[var(--btn-primary-text)]"
            >
              Explore
            </button>
          </form>
        </div>

        {/* Bottom-right 176x204px Squircle QR Card (anchored in Hero, NOT fixed) */}
        <div
          className="absolute right-6 bottom-6 z-20 hidden h-[204px] w-[176px] flex-col items-center justify-center rounded-[25%] border border-[var(--border-primary)] bg-[var(--bg-card)] p-4 transition-transform duration-200 ease-out hover:scale-105 md:flex"
          style={{ boxShadow: 'var(--shadow-card)' }}
        >
          <div className="flex h-28 w-28 items-center justify-center rounded-2xl bg-[var(--bg-elevation)] text-[var(--text-primary)]">
            <QrCode className="h-20 w-20" strokeWidth={1.5} />
          </div>
          <span className="mt-3 text-[13px] font-medium text-[var(--text-primary)]">
            Get the app
          </span>
        </div>
      </section>

      {/* Below-the-fold preview section so scrolling can be tested */}
      <section className="mx-auto max-w-[1200px] border-t border-[var(--border-primary)] px-6 py-24 text-center">
        <p className="text-[14px] font-medium text-[var(--text-tertiary)]">
          Ready to enter your workspace?
        </p>
        <button
          type="button"
          onClick={onLogin}
          className="mt-4 h-12 rounded-full bg-[var(--btn-primary-bg)] px-8 text-[15px] font-medium text-[var(--btn-primary-text)] transition-opacity hover:opacity-90"
        >
          Continue as @yornni
        </button>
      </section>
    </div>
  );
};
