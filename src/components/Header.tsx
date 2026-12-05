import { Menu, X } from 'lucide-react';
import { useState } from 'react';

interface HeaderProps {
  studioName: string;
  view: 'storefront' | 'admin';
  onNavigateView: (view: 'storefront' | 'admin', sectionId?: string) => void;
}

export function Header({ studioName, view, onNavigateView }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLinkClick = (targetView: 'storefront' | 'admin', sectionId?: string) => {
    setMobileOpen(false);
    onNavigateView(targetView, sectionId);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FDF2F5]/95 backdrop-blur-md border-b border-[#F0D5DF]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => handleLinkClick('storefront', 'top')}
          className="font-display text-2xl font-semibold tracking-tight text-[#2B141D] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8336A]"
        >
          {studioName}
        </button>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav
          aria-label="Негізгі мәзір"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5A3646]"
        >
          <button
            type="button"
            onClick={() => handleLinkClick('storefront', 'prices')}
            className="hover:text-[#B8336A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Бағалар
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('storefront', 'studio')}
            className="hover:text-[#B8336A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Студия
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('storefront', 'booking')}
            className="hover:text-[#B8336A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Жазылу
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('storefront', 'reviews')}
            className="hover:text-[#B8336A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Пікірлер
          </button>
        </nav>

        {/* Zone 3: 1 primary action + mobile menu toggle */}
        <div className="flex items-center gap-3 shrink-0">
          {view === 'admin' ? (
            <button
              type="button"
              onClick={() => handleLinkClick('storefront', 'top')}
              className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-white bg-[#B8336A] hover:bg-[#9E2155] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B8336A]"
            >
              Сайтқа оралу
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleLinkClick('storefront', 'booking')}
              className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-white bg-[#B8336A] hover:bg-[#9E2155] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B8336A]"
            >
              Алдын ала жазылу
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Мәзірді жабу' : 'Мәзірді ашу'}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#EAC5D3] bg-[#FFF9FB] text-[#2B141D] cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[#F0D5DF] bg-[#FFF9FB] px-4 py-4 space-y-2">
          <button
            type="button"
            onClick={() => handleLinkClick('storefront', 'prices')}
            className="block w-full text-left px-3 py-2.5 text-sm font-medium text-[#2B141D] rounded-lg hover:bg-[#FCE8EE]"
          >
            Бағалар тізімі
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('storefront', 'studio')}
            className="block w-full text-left px-3 py-2.5 text-sm font-medium text-[#2B141D] rounded-lg hover:bg-[#FCE8EE]"
          >
            Студия туралы
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('storefront', 'booking')}
            className="block w-full text-left px-3 py-2.5 text-sm font-medium text-[#2B141D] rounded-lg hover:bg-[#FCE8EE]"
          >
            Онлайн жазылу
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('storefront', 'reviews')}
            className="block w-full text-left px-3 py-2.5 text-sm font-medium text-[#2B141D] rounded-lg hover:bg-[#FCE8EE]"
          >
            Клиенттер пікірлері
          </button>
          <button
            type="button"
            onClick={() =>
              view === 'admin'
                ? handleLinkClick('storefront', 'top')
                : handleLinkClick('storefront', 'booking')
            }
            className="w-full mt-2 px-4 py-3 text-sm font-semibold text-white bg-[#B8336A] hover:bg-[#9E2155] rounded-lg transition-colors"
          >
            {view === 'admin' ? 'Сайтқа оралу' : 'Алдын ала жазылу'}
          </button>
        </div>
      )}
    </header>
  );
}
