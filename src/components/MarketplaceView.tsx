import { ArrowLeft, Bookmark, Search, SlidersHorizontal, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  SPORT_CATEGORIES,
  formatCurrencyUsd,
} from '../data/marketplaceData';
import { useLanguage } from '../i18n/LanguageContext';
import type {
  EntityType,
  SponsorshipProperty,
  SportCategory,
} from '../types/sponsorship';
import { EditorialMedia } from './EditorialMedia';

interface MarketplaceViewProps {
  properties: SponsorshipProperty[];
  initialSport: SportCategory;
  shortlistIds: string[];
  onSportChange?: (sport: SportCategory) => void;
  onSelectProperty: (property: SponsorshipProperty) => void;
  onToggleShortlist: (propertyId: string) => void;
  onBackToLanding: () => void;
  onOpenNewCampaign: () => void;
}

type SortOption = 'engagement' | 'followers' | 'budget_asc';

export function MarketplaceView({
  properties,
  initialSport,
  shortlistIds,
  onSportChange,
  onSelectProperty,
  onToggleShortlist,
  onBackToLanding,
  onOpenNewCampaign,
}: MarketplaceViewProps) {
  const { lang, t, sportLabel, entityLabel, formatCount } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSport, setSelectedSport] = useState<SportCategory>(initialSport);
  const [selectedEntity, setSelectedEntity] = useState<'Tümü' | EntityType>('Tümü');
  const [maxBudget, setMaxBudget] = useState<number>(25000);
  const [sortBy, setSortBy] = useState<SortOption>('engagement');
  const [onlyShortlist, setOnlyShortlist] = useState(false);

  useEffect(() => {
    setSelectedSport(initialSport);
  }, [initialSport]);

  const handleSelectSport = (sport: SportCategory) => {
    setSelectedSport(sport);
    onSportChange?.(sport);
  };

  const shortlistedProperties = useMemo(
    () => properties.filter((p) => shortlistIds.includes(p.id)),
    [properties, shortlistIds]
  );

  const filteredProperties = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = properties.filter((item) => {
      if (onlyShortlist && !shortlistIds.includes(item.id)) return false;
      if (selectedSport !== 'Tümü' && item.sport !== selectedSport) return false;
      if (selectedEntity !== 'Tümü' && item.entityType !== selectedEntity) return false;
      if (item.startingBudgetUsd > maxBudget) return false;
      if (!query) return true;
      return (
        item.name.toLowerCase().includes(query) ||
        item.sport.toLowerCase().includes(query) ||
        sportLabel(item.sport).toLowerCase().includes(query) ||
        item.roleOrLeague.toLowerCase().includes(query) ||
        item.location.toLowerCase().includes(query) ||
        item.channels.some((c) => c.toLowerCase().includes(query))
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'engagement') return b.engagementRate - a.engagementRate;
      if (sortBy === 'followers') return b.totalFollowers - a.totalFollowers;
      return a.startingBudgetUsd - b.startingBudgetUsd;
    });
  }, [
    properties,
    searchQuery,
    selectedSport,
    selectedEntity,
    maxBudget,
    sortBy,
    onlyShortlist,
    shortlistIds,
    sportLabel,
  ]);

  const resetFilters = () => {
    setSearchQuery('');
    handleSelectSport('Tümü');
    setSelectedEntity('Tümü');
    setMaxBudget(25000);
    setOnlyShortlist(false);
  };

  const formatRate = (rate: number) =>
    lang === 'tr' ? `%${rate.toFixed(1).replace('.', ',')}` : `${rate.toFixed(1)}%`;

  return (
    <main className="min-h-[calc(100vh-4.5rem)] bg-[#F3F8F9] pb-20">
      <div className="hero-ocean-surface border-b border-white/10 text-white">
        <div className="mx-auto max-w-[1240px] px-6 py-9">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <button
                type="button"
                onClick={onBackToLanding}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A8C8D0] hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                {t('Ana Sayfaya Dön', 'Back to Home')}
              </button>
              <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white">
                {t('Sponsorship Pazaryeri', 'Sponsorship Marketplace')}
              </h1>
              <p className="mt-1.5 text-sm text-[#C7DFE4]">
                {t(
                  'Doğrulanmış sporcuları, profesyonel kulüpleri ve etkinlikleri kitle verisi ile karşılaştırın, kısa listenize ekleyin veya doğrudan teklif gönderin.',
                  'Compare verified athletes, pro teams, and events with transparent audience metrics, build your shortlist, or send direct offers.'
                )}
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setOnlyShortlist((prev) => !prev)}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  onlyShortlist
                    ? 'border-[#74CC1C] bg-[#74CC1C] text-[#062930]'
                    : 'border-white/25 bg-white/8 text-white hover:bg-white/15'
                }`}
              >
                <Bookmark className={`h-3.5 w-3.5 ${onlyShortlist ? 'fill-current' : ''}`} />
                {t('Kısa Liste', 'Shortlist')} ({shortlistIds.length})
              </button>
              <button
                type="button"
                onClick={onOpenNewCampaign}
                className="cta-luminous inline-flex items-center justify-center rounded-full px-5 py-2.5 text-xs font-semibold text-white transition-all whitespace-nowrap shrink-0"
              >
                {t('Açık İlan Yayınla', 'Post Open Campaign')}
              </button>
            </div>
          </div>

          {/* Search & Structured Filter Toolbar */}
          <div className="mt-8 grid grid-cols-1 gap-3.5 border-t border-white/12 pt-6 lg:grid-cols-12">
            <div className="relative lg:col-span-4">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#A8C8D0]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t(
                  'Sporcu, kulüp, branş veya şehir ara...',
                  'Search athletes, teams, sports, or cities...'
                )}
                aria-label={t('Pazaryerinde ara', 'Search marketplace')}
                className="w-full rounded-xl border border-white/18 bg-white/10 py-2.5 pr-3.5 pl-10 text-sm text-white placeholder:text-[#A8C8D0] focus:border-[#74CC1C] focus:bg-white/15 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1 rounded-xl bg-white/10 p-1 lg:col-span-3">
              {(['Tümü', 'Sporcu', 'Kulüp', 'Etkinlik'] as const).map((entity) => (
                <button
                  key={entity}
                  type="button"
                  onClick={() => setSelectedEntity(entity)}
                  className={`flex-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    selectedEntity === entity
                      ? 'bg-white text-[#072B33]'
                      : 'text-[#CFE3E8] hover:text-white'
                  }`}
                >
                  {entityLabel(entity)}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-white/18 bg-white/10 px-3.5 py-2 lg:col-span-3">
              <SlidersHorizontal className="h-4 w-4 shrink-0 text-[#A8C8D0]" />
              <div className="flex-1">
                <div className="flex items-center justify-between text-[11px] text-[#C7DFE4]">
                  <span>{t('Maks. Başlangıç', 'Max Starting')}</span>
                  <span className="font-mono font-semibold text-[#8BE234] tabular-nums">
                    {formatCurrencyUsd(maxBudget)}
                  </span>
                </div>
                <input
                  type="range"
                  min={3000}
                  max={25000}
                  step={500}
                  value={maxBudget}
                  onChange={(e) => setMaxBudget(Number(e.target.value))}
                  aria-label={t('Maksimum başlangıç bütçesi', 'Maximum starting budget')}
                  className="mt-1 h-1.5 w-full accent-[#74CC1C]"
                />
              </div>
            </div>

            <div className="lg:col-span-2">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label={t('Sıralama ölçütü', 'Sort order')}
                className="h-full w-full rounded-xl border border-white/18 bg-[#083842] px-3 py-2.5 text-xs font-medium text-white focus:border-[#74CC1C] focus:outline-none"
              >
                <option value="engagement">
                  {t('En Yüksek Etkileşim', 'Highest Engagement')}
                </option>
                <option value="followers">{t('En Yüksek Erişim', 'Largest Reach')}</option>
                <option value="budget_asc">{t('En Düşük Bütçe', 'Lowest Budget')}</option>
              </select>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1">
            {SPORT_CATEGORIES.map((sport) => {
              const active = selectedSport === sport;
              return (
                <button
                  key={sport}
                  type="button"
                  onClick={() => handleSelectSport(sport)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#74CC1C] text-[#062930] font-semibold'
                      : 'border border-white/18 bg-white/6 text-[#D2E6EA] hover:bg-white/14 hover:text-white'
                  }`}
                >
                  {sportLabel(sport)}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1240px] px-6 pt-8">
        {shortlistedProperties.length > 0 && onlyShortlist && (
          <section className="soft-card mb-10 overflow-hidden rounded-2xl border border-[#DAE6E9] bg-white">
            <div className="flex items-center justify-between border-b border-[#DAE6E9] px-5 py-4">
              <div>
                <h2 className="font-display text-base font-semibold text-[#072B33]">
                  {t('Kısa Liste Karşılaştırma Tablosu', 'Shortlist Comparison Table')}
                </h2>
                <p className="text-xs text-[#647F87]">
                  {t('Toplam Tahmini Başlangıç Paketi:', 'Combined Starting Estimate:')}{' '}
                  <span className="font-mono font-semibold text-[#072B33] tabular-nums">
                    {formatCurrencyUsd(
                      shortlistedProperties.reduce((sum, p) => sum + p.startingBudgetUsd, 0)
                    )}
                  </span>{' '}
                  · {t('Birleşik Erişim:', 'Combined Reach:')}{' '}
                  <span className="font-mono font-semibold text-[#137A5E] tabular-nums">
                    {formatCount(
                      shortlistedProperties.reduce((sum, p) => sum + p.totalFollowers, 0)
                    )}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOnlyShortlist(false)}
                className="text-xs font-medium text-[#647F87] hover:text-[#072B33]"
              >
                {t('Tüm Sonuçlara Dön', 'Back to All Results')}
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#DAE6E9] bg-[#F3F8F9] text-[#647F87]">
                    <th className="px-5 py-3 font-medium">{t('Profil', 'Profile')}</th>
                    <th className="px-5 py-3 font-medium">{t('Branş / Tip', 'Sport / Type')}</th>
                    <th className="px-5 py-3 text-right font-medium">{t('Erişim', 'Reach')}</th>
                    <th className="px-5 py-3 text-right font-medium">
                      {t('Etkileşim', 'Engagement')}
                    </th>
                    <th className="px-5 py-3 text-right font-medium">
                      {t('Ort. CPV', 'Avg. CPV')}
                    </th>
                    <th className="px-5 py-3 text-right font-medium">
                      {t('Başlangıç', 'Starting')}
                    </th>
                    <th className="px-5 py-3 text-right font-medium">{t('İşlem', 'Action')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6EFF1]">
                  {shortlistedProperties.map((p) => (
                    <tr key={p.id} className="hover:bg-[#F3F8F9]">
                      <td className="px-5 py-3 font-semibold text-[#072B33]">{p.name}</td>
                      <td className="px-5 py-3 text-[#46626A]">
                        {sportLabel(p.sport)} · {entityLabel(p.entityType)}
                      </td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums text-[#072B33]">
                        {formatCount(p.totalFollowers)}
                      </td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums text-[#137A5E]">
                        {formatRate(p.engagementRate)}
                      </td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums text-[#46626A]">
                        ${p.avgCpViewUsd.toFixed(3)}
                      </td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums font-semibold text-[#072B33]">
                        {formatCurrencyUsd(p.startingBudgetUsd)}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onSelectProperty(p)}
                          className="font-medium text-[#137A5E] hover:underline"
                        >
                          {t('Teklif Gönder', 'Send Offer')}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        <div className="mb-5 flex items-center justify-between text-xs text-[#647F87]">
          <p>
            <span className="font-mono font-semibold text-[#072B33] tabular-nums">
              {filteredProperties.length}
            </span>{' '}
            {t('doğrulanmış profil listeleniyor', 'verified profiles listed')}
          </p>
          {(searchQuery ||
            selectedSport !== 'Tümü' ||
            selectedEntity !== 'Tümü' ||
            maxBudget < 25000 ||
            onlyShortlist) && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 font-medium text-[#072B33] hover:text-[#137A5E]"
            >
              <X className="h-3.5 w-3.5" />
              {t('Filtreleri Temizle', 'Clear Filters')}
            </button>
          )}
        </div>

        {filteredProperties.length === 0 ? (
          <div className="soft-card rounded-2xl border border-[#DAE6E9] bg-white p-12 text-center">
            <h2 className="font-display text-lg font-semibold text-[#072B33]">
              {t(
                'Seçtiğiniz kriterlere uygun profil bulunamadı',
                'No profiles match your selected filters'
              )}
            </h2>
            <p className="mt-2 text-sm text-[#46626A]">
              {t(
                'Bütçe üst sınırını artırabilir veya branş filtresini sıfırlayarak tüm doğrulanmış sporcuları görüntüleyebilirsiniz.',
                'Try raising your maximum budget or resetting the sport filter to browse all verified profiles.'
              )}
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 rounded-full bg-[#07343E] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#137A5E]"
            >
              {t('Tüm Profilleri Göster', 'Show All Profiles')}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredProperties.map((property) => {
              const isSaved = shortlistIds.includes(property.id);
              return (
                <article
                  key={property.id}
                  className="soft-card group flex flex-col overflow-hidden rounded-2xl border border-[#DAE6E9] bg-white transition-all hover:-translate-y-0.5 hover:border-[#137A5E]/45"
                >
                  <button
                    type="button"
                    onClick={() => onSelectProperty(property)}
                    className="block w-full text-left"
                  >
                    <EditorialMedia
                      imageUrl={property.imageUrl}
                      alt={property.imageAlt}
                      title={property.name}
                      subtitle={property.roleOrLeague}
                      accentTone={property.accentTone}
                      className="aspect-[4/3] w-full"
                    />
                  </button>

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => onSelectProperty(property)}
                          className="text-left"
                        >
                          <p className="text-xs text-[#647F87]">
                            {sportLabel(property.sport)} · {entityLabel(property.entityType)} ·{' '}
                            {property.location}
                          </p>
                          <h2 className="mt-1 font-display text-lg font-semibold text-[#072B33] group-hover:text-[#137A5E] transition-colors">
                            {property.name}
                          </h2>
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleShortlist(property.id)}
                          aria-label={
                            isSaved
                              ? t(
                                  `${property.name} kısa listeden çıkar`,
                                  `Remove ${property.name} from shortlist`
                                )
                              : t(
                                  `${property.name} kısa listeye ekle`,
                                  `Add ${property.name} to shortlist`
                                )
                          }
                          className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                            isSaved
                              ? 'border-[#137A5E] bg-[#137A5E]/10 text-[#137A5E]'
                              : 'border-[#DAE6E9] text-[#647F87] hover:text-[#072B33]'
                          }`}
                        >
                          <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
                        </button>
                      </div>

                      <p className="mt-1 text-xs text-[#46626A]">{property.roleOrLeague}</p>
                      <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-[#647F87]">
                        {property.bio}
                      </p>
                    </div>

                    <div className="mt-5">
                      <div className="grid grid-cols-3 gap-2 border-t border-[#E6EFF1] pt-4">
                        <div>
                          <p className="text-[11px] text-[#647F87]">{t('Erişim', 'Reach')}</p>
                          <p className="mt-0.5 font-mono text-sm font-semibold text-[#072B33] tabular-nums">
                            {formatCount(property.totalFollowers)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-[#647F87]">
                            {t('Etkileşim', 'Engagement')}
                          </p>
                          <p className="mt-0.5 font-mono text-sm font-semibold text-[#137A5E] tabular-nums">
                            {formatRate(property.engagementRate)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-[11px] text-[#647F87]">{t('Başlangıç', 'Starting')}</p>
                          <p className="mt-0.5 font-mono text-sm font-semibold text-[#072B33] tabular-nums">
                            {formatCurrencyUsd(property.startingBudgetUsd)}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectProperty(property)}
                        className="mt-4 inline-flex w-full items-center justify-center rounded-full border border-[#DAE6E9] bg-[#F3F8F9] px-4 py-2 text-xs font-semibold text-[#072B33] transition-colors hover:border-[#07343E] hover:bg-[#07343E] hover:text-white"
                      >
                        {t('Verileri İncele ve Teklif Gönder', 'View Data & Send Offer')}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
