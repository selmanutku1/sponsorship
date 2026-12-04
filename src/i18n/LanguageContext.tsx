import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { DirectOffer, EntityType, SportCategory } from '../types/sponsorship';

export type Language = 'tr' | 'en';

interface LanguageContextValue {
  lang: Language;
  setLang: (next: Language) => void;
  toggleLang: () => void;
  t: (tr: string, en: string) => string;
  sportLabel: (sport: SportCategory | string) => string;
  entityLabel: (entity: 'Tümü' | EntityType | string) => string;
  offerStatusLabel: (status: DirectOffer['escrowStatus']) => string;
  formatCount: (value: number) => string;
}

const STORAGE_KEY = 'sponsorship_lang';

const SPORT_EN: Record<string, string> = {
  Tümü: 'All',
  Basketbol: 'Basketball',
  Futbol: 'Soccer',
  Tenis: 'Tennis',
  Atletizm: 'Track & Running',
  'Motor Sporları': 'Motorsport',
  Voleybol: 'Volleyball',
  Espor: 'Esports',
};

const ENTITY_EN: Record<string, string> = {
  Tümü: 'All',
  Sporcu: 'Athlete',
  Kulüp: 'Team',
  Etkinlik: 'Event',
};

const OFFER_STATUS_LABELS: Record<
  Language,
  Record<DirectOffer['escrowStatus'], string>
> = {
  tr: {
    'Emanet Onayı Bekliyor': 'Onay Bekliyor',
    'Emanet Hesabında Güvende': 'Sözleşme Onaylandı',
    Tamamlandı: 'Tamamlandı',
    'İptal Edildi': 'İptal Edildi',
  },
  en: {
    'Emanet Onayı Bekliyor': 'Awaiting Confirmation',
    'Emanet Hesabında Güvende': 'Agreement Confirmed',
    Tamamlandı: 'Completed',
    'İptal Edildi': 'Cancelled',
  },
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

function readInitialLanguage(): Language {
  if (typeof window === 'undefined') return 'tr';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'tr') return saved;
  } catch {
    // ignore storage access issues in restricted iframes
  }
  return 'tr';
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(readInitialLanguage);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // ignore storage errors
    }
  }, [lang]);

  const setLang = (next: Language) => setLangState(next);
  const toggleLang = () => setLangState((prev) => (prev === 'tr' ? 'en' : 'tr'));
  const t = (tr: string, en: string) => (lang === 'tr' ? tr : en);

  const sportLabel = (sport: SportCategory | string) =>
    lang === 'tr' ? sport : SPORT_EN[sport] ?? sport;

  const entityLabel = (entity: 'Tümü' | EntityType | string) =>
    lang === 'tr' ? entity : ENTITY_EN[entity] ?? entity;

  const offerStatusLabel = (status: DirectOffer['escrowStatus']) =>
    OFFER_STATUS_LABELS[lang][status] ?? status;

  const formatCount = (value: number) => {
    if (value >= 1_000_000) {
      const num = (value / 1_000_000).toFixed(1);
      return lang === 'tr' ? `${num.replace('.', ',')} Mn` : `${num}M`;
    }
    if (value >= 1_000) {
      const num = Math.round(value / 1_000);
      return lang === 'tr' ? `${num} B` : `${num}K`;
    }
    return new Intl.NumberFormat(lang === 'tr' ? 'tr-TR' : 'en-US').format(value);
  };

  return (
    <LanguageContext.Provider
      value={{
        lang,
        setLang,
        toggleLang,
        t,
        sportLabel,
        entityLabel,
        offerStatusLabel,
        formatCount,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return ctx;
}
