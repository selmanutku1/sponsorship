import { useLanguage } from '../i18n/LanguageContext';
import type { AppView } from './Header';

interface FooterProps {
  onNavigateView: (view: AppView, sectionId?: string) => void;
}

export function Footer({ onNavigateView }: FooterProps) {
  const { lang, setLang, t } = useLanguage();

  return (
    <footer className="border-t border-white/10 bg-[#062B34] text-white">
      <div className="mx-auto max-w-[1240px] px-6 py-14">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                onNavigateView('landing');
              }}
              className="inline-flex items-center gap-2.5 font-display text-lg font-semibold tracking-wide text-white"
            >
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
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
            <p className="mt-3 max-w-sm text-xs leading-relaxed text-[#A7C5CC]">
              {t(
                'Markalar, sporcular, kulüpler ve spor organizasyonları için şeffaf kitle verisine ve doğrulanmış iş birliklerine dayalı sponsorluk pazaryeri.',
                'The sports sponsorship marketplace connecting brands, athletes, teams, and events through verified audience data and transparent partnerships.'
              )}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7">
            <div>
              <p className="text-xs font-semibold text-white">
                {t('Platform', 'Platform')}
              </p>
              <ul className="mt-3 space-y-2.5 text-xs text-[#A7C5CC]">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateView('marketplace')}
                    className="hover:text-white transition-colors"
                  >
                    {t('Sporcu Pazaryeri', 'Athlete Marketplace')}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateView('campaigns')}
                    className="hover:text-white transition-colors"
                  >
                    {t('Kampanya Yönetimi', 'Campaign Hub')}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateView('landing', 'planlar')}
                    className="hover:text-white transition-colors"
                  >
                    {t('Fiyatlandırma', 'Pricing')}
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <p className="text-xs font-semibold text-white">
                {t('Kaynaklar', 'Resources')}
              </p>
              <ul className="mt-3 space-y-2.5 text-xs text-[#A7C5CC]">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateView('landing', 'nasil-calisir')}
                    className="hover:text-white transition-colors"
                  >
                    {t('Nasıl Çalışır', 'How It Works')}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateView('landing', 'vaka-calismalari')}
                    className="hover:text-white transition-colors"
                  >
                    {t('Vaka Çalışmaları', 'Case Studies')}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateView('blog')}
                    className="hover:text-white transition-colors"
                  >
                    {t('Blog ve Rehberler', 'Blog & Guides')}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateView('landing', 'iletisim')}
                    className="hover:text-white transition-colors"
                  >
                    {t('Strateji Görüşmesi', 'Strategy Call')}
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <p className="text-xs font-semibold text-white">
                {t('İletişim', 'Contact')}
              </p>
              <ul className="mt-3 space-y-2.5 text-xs text-[#A7C5CC]">
                <li>
                  <a
                    href="mailto:hi@sponsorship.com.tr"
                    className="hover:text-white transition-colors"
                  >
                    hi@sponsorship.com.tr
                  </a>
                </li>
                <li>{t('Merkez: İstanbul', 'Headquarters: Istanbul')}</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-white/10 pt-6 text-xs text-[#8EB1B9] sm:flex-row sm:items-center">
          <p>
            {t(
              '© 2026 Sponsorship. Tüm hakları saklıdır.',
              '© 2026 Sponsorship. All rights reserved.'
            )}
          </p>
          <div className="flex items-center gap-4">
            <span>{t('KVKK & GDPR Uyumlu', 'KVKK & GDPR Compliant')}</span>
            <span aria-hidden="true">·</span>
            <div className="inline-flex items-center gap-2">
              <button
                type="button"
                onClick={() => setLang('tr')}
                className={`transition-colors ${
                  lang === 'tr' ? 'font-semibold text-white' : 'hover:text-white'
                }`}
              >
                Türkçe
              </button>
              <span aria-hidden="true">/</span>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`transition-colors ${
                  lang === 'en' ? 'font-semibold text-white' : 'hover:text-white'
                }`}
              >
                English
              </button>
            </div>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-center border-t border-white/8 pt-5">
          <a
            href="https://sporsepeti.com.tr"
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-2 text-xs text-[#9BBAC2] transition-colors hover:text-white"
          >
            <img
              src="/assets/aistudio/images__1___1__435b2f87.png"
              alt="Sporsepeti"
              className="h-6 w-6 object-contain transition-transform group-hover:scale-105"
            />
            <span>
              Developed by{' '}
              <span className="font-semibold text-white transition-colors group-hover:text-[#92E443]">
                Sporsepeti
              </span>
            </span>
          </a>
        </div>
      </div>
    </footer>
  );
}
