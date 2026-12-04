import { Bookmark, Check, X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { formatCurrencyUsd } from '../data/marketplaceData';
import { useLanguage } from '../i18n/LanguageContext';
import type { SponsorshipProperty } from '../types/sponsorship';
import { EditorialMedia } from './EditorialMedia';

interface PropertyDetailDrawerProps {
  property: SponsorshipProperty | null;
  isShortlisted: boolean;
  isSignedIn: boolean;
  onClose: () => void;
  onToggleShortlist: (propertyId: string) => void;
  onRequireSignIn: () => void;
  onSendOffer: (payload: {
    property: SponsorshipProperty;
    deliverableLabel: string;
    budgetUsd: number;
    campaignNote: string;
  }) => Promise<void>;
}

export function PropertyDetailDrawer({
  property,
  isShortlisted,
  isSignedIn,
  onClose,
  onToggleShortlist,
  onRequireSignIn,
  onSendOffer,
}: PropertyDetailDrawerProps) {
  const { lang, t, sportLabel, entityLabel, formatCount } = useLanguage();
  const [selectedDeliverableId, setSelectedDeliverableId] = useState<string>('');
  const [customBudget, setCustomBudget] = useState<string>('');
  const [campaignNote, setCampaignNote] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (property) {
      const first = property.deliverables[0];
      setSelectedDeliverableId(first?.id ?? '');
      setCustomBudget(first ? String(first.priceUsd) : String(property.startingBudgetUsd));
      setCampaignNote('');
      setSubmitted(false);
      setFormError(null);
    }
  }, [property]);

  useEffect(() => {
    if (!property) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [property, onClose]);

  if (!property) return null;

  const selectedDeliverable =
    property.deliverables.find((d) => d.id === selectedDeliverableId) ??
    property.deliverables[0];

  const handleSelectDeliverable = (id: string, price: number) => {
    setSelectedDeliverableId(id);
    setCustomBudget(String(price));
    setFormError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isSignedIn) {
      onClose();
      onRequireSignIn();
      return;
    }
    const numericBudget = Number(customBudget);
    if (!Number.isFinite(numericBudget) || numericBudget < 250) {
      setFormError(
        t(
          'Lütfen en az $250 geçerli bir teklif bütçesi girin.',
          'Please enter a valid offer budget of at least $250.'
        )
      );
      return;
    }
    if (campaignNote.trim().length < 10) {
      setFormError(
        t(
          'Lütfen marka hedefinizi ve zamanlamanızı en az 10 karakterle özetleyin.',
          'Please summarize your brand goal and timeline in at least 10 characters.'
        )
      );
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      await onSendOffer({
        property,
        deliverableLabel: selectedDeliverable.label,
        budgetUsd: numericBudget,
        campaignNote: campaignNote.trim(),
      });
      setSubmitted(true);
    } catch {
      setFormError(
        t(
          'Teklif iletilirken bir hata oluştu. Lütfen tekrar deneyin.',
          'Could not submit your offer. Please try again.'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#041D24]/60 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-property-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full max-w-2xl flex-col overflow-y-auto bg-[#F8FBFC] shadow-2xl">
        <div className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-[#DAE6E9] bg-white/95 px-6 py-4 backdrop-blur-md">
          <div className="min-w-0">
            <p className="text-xs text-[#647E86]">
              {entityLabel(property.entityType)} · {sportLabel(property.sport)} ·{' '}
              {property.location}
            </p>
            <h2
              id="drawer-property-title"
              className="truncate font-display text-xl font-bold text-[#072B33]"
            >
              {property.name}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleShortlist(property.id)}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                isShortlisted
                  ? 'border-[#137A5E]/40 bg-[#137A5E]/10 text-[#137A5E]'
                  : 'border-[#DAE6E9] bg-white text-[#072B33] hover:bg-[#F3F8F9]'
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${isShortlisted ? 'fill-current' : ''}`} />
              {isShortlisted
                ? t('Kısa Listede', 'Shortlisted')
                : t('Kısa Listeye Ekle', 'Add to Shortlist')}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t('Profili kapat', 'Close profile')}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#DAE6E9] bg-white text-[#46626A] transition-colors hover:bg-[#F3F8F9] hover:text-[#072B33]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="space-y-8 p-6 sm:p-8">
          <div className="overflow-hidden rounded-2xl border border-[#DAE6E9] bg-white shadow-sm">
            <EditorialMedia
              imageUrl={property.imageUrl}
              alt={property.imageAlt}
              title={property.name}
              subtitle={property.roleOrLeague}
              accentTone={property.accentTone}
              className="aspect-[16/9] w-full"
              priority
            />
          </div>

          <div>
            <p className="text-xs text-[#647E86]">
              {property.roleOrLeague} ·{' '}
              {property.verificationStatus === 'Doğrulama Bekliyor'
                ? t('Doğrulama İncelemesinde', 'Verification Pending')
                : t(
                    `Doğrulanmış Profil (${property.verifiedSince})`,
                    `Verified Profile (${property.verifiedSince})`
                  )}{' '}
              · {t(`Ort. Yanıt: ${property.responseHours} saat`, `Avg. Reply: ${property.responseHours}h`)}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-[#46626A]">{property.bio}</p>
          </div>

          <div className="grid grid-cols-2 gap-6 rounded-2xl border border-[#DAE6E9] bg-white p-5 sm:grid-cols-4">
            <div>
              <p className="text-xs text-[#647E86]">{t('Toplam Erişim', 'Total Reach')}</p>
              <p className="mt-1 font-mono text-xl font-semibold text-[#072B33] tabular-nums">
                {formatCount(property.totalFollowers)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#647E86]">{t('Etkileşim Oranı', 'Engagement Rate')}</p>
              <p className="mt-1 font-mono text-xl font-semibold text-[#137A5E] tabular-nums">
                {lang === 'tr'
                  ? `%${property.engagementRate.toFixed(1).replace('.', ',')}`
                  : `${property.engagementRate.toFixed(1)}%`}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#647E86]">{t('Başlangıç Bütçesi', 'Starting Budget')}</p>
              <p className="mt-1 font-mono text-xl font-semibold text-[#072B33] tabular-nums">
                {formatCurrencyUsd(property.startingBudgetUsd)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#647E86]">{t('Ort. CPV', 'Avg. CPV')}</p>
              <p className="mt-1 font-mono text-xl font-semibold text-[#072B33] tabular-nums">
                ${property.avgCpViewUsd.toFixed(3)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2">
            <div>
              <h3 className="font-display text-sm font-semibold text-[#072B33]">
                {t('Yaş Demografisi', 'Age Demographics')}
              </h3>
              <div className="mt-3 space-y-2.5">
                {property.ageDemographics.map((item) => (
                  <div key={item.label}>
                    <div className="flex items-center justify-between text-xs text-[#46626A]">
                      <span>{item.label}</span>
                      <span className="font-mono tabular-nums text-[#072B33]">
                        {lang === 'tr' ? `%${item.percentage}` : `${item.percentage}%`}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E5EFF1]">
                      <div
                        className="h-full rounded-full bg-[#0C4955]"
                        style={{ width: `${item.percentage}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-display text-sm font-semibold text-[#072B33]">
                {t('Öne Çıkan Pazarlar', 'Top Markets')}
              </h3>
              <div className="mt-3 space-y-2.5">
                {property.topMarkets.map((item) => (
                  <div key={item.label}>
                    <div className="flex items-center justify-between text-xs text-[#46626A]">
                      <span>{item.label}</span>
                      <span className="font-mono tabular-nums text-[#072B33]">
                        {lang === 'tr' ? `%${item.percentage}` : `${item.percentage}%`}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E5EFF1]">
                      <div
                        className="h-full rounded-full bg-[#137A5E]"
                        style={{ width: `${item.percentage}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="border-t border-[#DAE6E9] pt-6">
            <p className="text-xs text-[#647E86]">
              {t('Aktif Kanallar:', 'Active Channels:')}{' '}
              <span className="text-[#072B33]">{property.channels.join(' · ')}</span>
            </p>
            <p className="mt-2 text-xs text-[#647E86]">
              {t('Geçmiş İş Birlikleri:', 'Past Brand Partners:')}{' '}
              <span className="text-[#072B33]">{property.pastBrands.join(' · ')}</span>
            </p>
          </div>

          <div className="border-t border-[#DAE6E9] pt-6">
            <h3 className="font-display text-base font-semibold text-[#072B33]">
              {t('Doğrudan Sponsorluk Teklifi Gönder', 'Send a Direct Sponsorship Offer')}
            </h3>
            <p className="mt-1 text-xs text-[#647E86]">
              {t(
                'Sözleşme ve ödeme süreci yalnızca teslimatlar onaylandığında tamamlanır.',
                'Contract fulfillment and payout are finalized only once deliverables are approved.'
              )}
            </p>

            {!isSignedIn ? (
              <div className="mt-5 rounded-2xl border border-[#DAE6E9] bg-white p-5">
                <p className="text-sm font-semibold text-[#072B33]">
                  {t(
                    'Doğrudan teklif göndermek için oturum açın',
                    'Sign in to send a direct sponsorship offer'
                  )}
                </p>
                <p className="mt-1 text-xs text-[#46626A]">
                  {t(
                    'Marka hesabınızla giriş yaptığınızda teklifleriniz güvenli biçimde saklanır ve karşı tarafa anında iletilir.',
                    'Once signed in with your brand account, your offers are saved and delivered straight to the talent team.'
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onRequireSignIn();
                  }}
                  className="cta-luminous mt-4 inline-flex items-center justify-center rounded-full px-6 py-2.5 text-xs font-semibold text-white"
                >
                  {t('Giriş Yap / Marka Hesabı Aç', 'Sign In / Create Brand Account')}
                </button>
              </div>
            ) : submitted ? (
              <div className="mt-5 rounded-2xl border border-[#137A5E]/30 bg-[#137A5E]/6 p-5">
                <div className="flex items-start gap-3">
                  <Check className="mt-0.5 h-5 w-5 shrink-0 text-[#137A5E]" />
                  <div>
                    <p className="text-sm font-semibold text-[#072B33]">
                      {t(
                        `Teklifiniz ${property.name} temsilcisine iletildi`,
                        `Your offer was sent to ${property.name}'s team`
                      )}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#46626A]">
                      {t(
                        `Seçilen paket (${selectedDeliverable.label}) ve `,
                        `Selected package (${selectedDeliverable.label}) with `
                      )}
                      <span className="font-mono font-medium text-[#072B33]">
                        {formatCurrencyUsd(Number(customBudget))}
                      </span>{' '}
                      {t(
                        'bütçe teklifi Kampanyalar sekmesindeki Gönderilen Teklifler listenize kaydedildi.',
                        'budget has been saved to your Sent Offers list under Campaigns.'
                      )}
                    </p>
                    <button
                      type="button"
                      onClick={() => setSubmitted(false)}
                      className="mt-3 text-xs font-semibold text-[#137A5E] underline underline-offset-4"
                    >
                      {t('Yeni bir teklif daha hazırla', 'Prepare another offer')}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-5 space-y-5">
                <div className="space-y-2">
                  <label className="block text-xs font-medium text-[#072B33]">
                    {t('Teslimat Paketi Seçin', 'Select Deliverable Package')}
                  </label>
                  <div className="divide-y divide-[#DAE6E9] overflow-hidden rounded-2xl border border-[#DAE6E9] bg-white">
                    {property.deliverables.map((item) => {
                      const active = item.id === selectedDeliverableId;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleSelectDeliverable(item.id, item.priceUsd)}
                          className={`flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left transition-colors ${
                            active ? 'bg-[#137A5E]/8' : 'bg-white hover:bg-[#F3F8F9]'
                          }`}
                        >
                          <div>
                            <p className="text-sm font-medium text-[#072B33]">{item.label}</p>
                            <p className="mt-0.5 text-xs text-[#647E86]">
                              {t('Teslim süresi:', 'Turnaround:')} {item.turnaround}
                            </p>
                          </div>
                          <span className="font-mono text-sm font-semibold text-[#072B33] tabular-nums shrink-0">
                            {formatCurrencyUsd(item.priceUsd)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="offer-budget"
                      className="block text-xs font-medium text-[#072B33]"
                    >
                      {t('Teklif Bütçesi (USD)', 'Offer Budget (USD)')}
                    </label>
                    <input
                      id="offer-budget"
                      type="number"
                      min={250}
                      step={100}
                      value={customBudget}
                      onChange={(e) => setCustomBudget(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[#DAE6E9] bg-white px-3.5 py-2.5 font-mono text-sm text-[#072B33] focus:border-[#137A5E] focus:outline-none"
                    />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-[#072B33]">
                      {t('Onaylı Teslimat Süreci', 'Verified Fulfillment')}
                    </p>
                    <p className="mt-2.5 text-xs text-[#46626A]">
                      {t(
                        'Ödeme, sözleşmedeki içerik teslimatları onaylandığında gerçekleşir.',
                        'Payout is released once contracted campaign deliverables are approved.'
                      )}
                    </p>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="offer-note"
                    className="block text-xs font-medium text-[#072B33]"
                  >
                    {t('Kampanya Özeti ve Beklentiler', 'Campaign Brief & Expectations')}
                  </label>
                  <textarea
                    id="offer-note"
                    rows={3}
                    value={campaignNote}
                    onChange={(e) => setCampaignNote(e.target.value)}
                    placeholder={t(
                      'Örn: Haziran lansmanımız için 2 Reels ve 30 günlük performans linki planlıyoruz...',
                      'e.g. Planning 2 Instagram Reels and a 30-day tracked link for our June launch...'
                    )}
                    className="mt-1.5 w-full rounded-xl border border-[#DAE6E9] bg-white px-3.5 py-2.5 text-sm text-[#072B33] placeholder:text-[#647E86] focus:border-[#137A5E] focus:outline-none"
                  />
                </div>

                {formError && (
                  <p className="text-xs font-medium text-[#B91C1C]" role="alert">
                    {formError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="cta-luminous inline-flex w-full items-center justify-center rounded-full px-6 py-3.5 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {submitting
                    ? t('Gönderiliyor...', 'Sending...')
                    : t('Doğrudan Teklif Gönder', 'Send Direct Offer')}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
