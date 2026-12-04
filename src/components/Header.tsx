import { Globe, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';

export type AppView = 'landing' | 'marketplace' | 'campaigns' | 'blog' | 'account';

interface HeaderProps {
  activeView: AppView;
  isSignedIn: boolean;
  onNavigateView: (view: AppView, sectionId?: string) => void;
}

export function Header({
  activeView,
  isSignedIn,
  onNavigateView,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { lang, setLang, t } = useLanguage();

  const handleNavClick = (view: AppView, sectionId?: string) => {
    setMobileMenuOpen(false);
    onNavigateView(view, sectionId);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#07333D]/92 backdrop-blur-md">
      <div className="mx-auto flex h-[72px] max-w-[1240px] items-center justify-between gap-6 px-6">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            handleNavClick('landing');
          }}
          className="inline-flex items-center gap-2.5 font-display text-lg font-semibold tracking-wide text-white whitespace-nowrap shrink-0"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <circle cx="12" cy="12" r="10" stroke="white" strokeWidth="1.75" />
            <path
              d="M15.2 8.8C14.5 8 13.3 7.6 12 7.6C10.1 7.6 8.8 8.6 8.8 10C8.8 11.4 10.1 11.9 12 12.2C13.9 12.5 15.2 13.1 15.2 14.5C15.2 15.9 13.8 16.9 11.9 16.9C10.5 16.9 9.3 16.4 8.6 15.5"
              stroke="#8BE234"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
          <span>Sponsorship</span>
        </a>

        <nav
          aria-label={t('Ana gezinme', 'Primary navigation')}
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#D2E6EA]"
        >
          <button
            type="button"
            onClick={() => handleNavClick('marketplace')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
              activeView === 'marketplace'
                ? 'text-white underline decoration-[#74CC1C] decoration-2 underline-offset-8'
                : 'hover:text-white'
            }`}
          >
            {t('Pazaryeri', 'Marketplace')}
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('campaigns')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
              activeView === 'campaigns'
                ? 'text-white underline decoration-[#74CC1C] decoration-2 underline-offset-8'
                : 'hover:text-white'
            }`}
          >
            {t('Kampanyalar', 'Campaigns')}
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('landing', 'vaka-calismalari')}
            className="py-1 transition-colors hover:text-white whitespace-nowrap shrink-0"
          >
            {t('Vaka Çalışmaları', 'Case Studies')}
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('landing', 'planlar')}
            className="py-1 transition-colors hover:text-white whitespace-nowrap shrink-0"
          >
            {t('Planlar', 'Pricing')}
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('blog')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
              activeView === 'blog'
                ? 'text-white underline decoration-[#74CC1C] decoration-2 underline-offset-8'
                : 'hover:text-white'
            }`}
          >
            Blog
          </button>
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <div
            role="group"
            aria-label={t('Dil seçimi', 'Language selector')}
            className="inline-flex items-center rounded-full border border-white/20 bg-white/8 p-0.5 text-[11px] font-semibold"
          >
            <button
              type="button"
              onClick={() => setLang('tr')}
              aria-pressed={lang === 'tr'}
              className={`rounded-full px-2.5 py-1 transition-colors whitespace-nowrap ${
                lang === 'tr'
                  ? 'bg-white text-[#062D36]'
                  : 'text-[#CFE3E8] hover:text-white'
              }`}
            >
              TR
            </button>
            <button
              type="button"
              onClick={() => setLang('en')}
              aria-pressed={lang === 'en'}
              className={`rounded-full px-2.5 py-1 transition-colors whitespace-nowrap ${
                lang === 'en'
                  ? 'bg-white text-[#062D36]'
                  : 'text-[#CFE3E8] hover:text-white'
              }`}
            >
              EN
            </button>
          </div>

          <button
            type="button"
            onClick={() => handleNavClick('account')}
            className={`hidden sm:inline-flex items-center justify-center rounded-full px-5 py-2.5 text-xs font-semibold tracking-wide transition-all whitespace-nowrap shrink-0 ${
              activeView === 'account'
                ? 'bg-white text-[#062D36]'
                : 'bg-[#74CC1C] text-[#062930] hover:bg-[#82DB28] shadow-[0_6px_20px_-6px_rgba(116,204,28,0.55)]'
            }`}
          >
            {isSignedIn ? t('Hesabım', 'Account') : t('Giriş / Kayıt', 'Sign In / Up')}
          </button>

          <button
            type="button"
            aria-label={
              mobileMenuOpen
                ? t('Menüyü kapat', 'Close menu')
                : t('Menüyü aç', 'Open menu')
            }
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 text-white md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="border-t border-white/10 bg-[#062D36] px-6 py-4 md:hidden">
          <nav className="flex flex-col gap-3 text-sm font-medium text-[#E5F2F5]">
            <button
              type="button"
              onClick={() => handleNavClick('marketplace')}
              className="py-2 text-left"
            >
              {t('Pazaryeri', 'Marketplace')}
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('campaigns')}
              className="py-2 text-left"
            >
              {t('Kampanyalar', 'Campaigns')}
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('landing', 'nasil-calisir')}
              className="py-2 text-left"
            >
              {t('Nasıl Çalışır', 'How It Works')}
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('landing', 'vaka-calismalari')}
              className="py-2 text-left"
            >
              {t('Vaka Çalışmaları', 'Case Studies')}
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('landing', 'planlar')}
              className="py-2 text-left"
            >
              {t('Planlar', 'Pricing')}
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('blog')}
              className="py-2 text-left"
            >
              Blog
            </button>

            <div className="flex items-center justify-between border-t border-white/10 pt-3">
              <span className="inline-flex items-center gap-1.5 text-xs text-[#A8C8D0]">
                <Globe className="h-3.5 w-3.5" />
                {t('Dil', 'Language')}
              </span>
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setLang('tr')}
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    lang === 'tr' ? 'bg-white text-[#062D36]' : 'text-[#CFE3E8]'
                  }`}
                >
                  Türkçe
                </button>
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    lang === 'en' ? 'bg-white text-[#062D36]' : 'text-[#CFE3E8]'
                  }`}
                >
                  English
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleNavClick('account')}
              className="mt-2 inline-flex w-full items-center justify-center rounded-full bg-[#74CC1C] px-5 py-2.5 text-sm font-semibold text-[#062930]"
            >
              {isSignedIn ? t('Hesabım', 'Account') : t('Giriş / Kayıt', 'Sign In / Up')}
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
