import type { User } from 'firebase/auth';
import { ArrowLeft, Check, Plus, Send, X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import {
  SPORT_CATEGORIES,
  formatCurrencyUsd,
  formatNumberTR,
} from '../data/marketplaceData';
import {
  submitCampaignApplication,
  subscribeCampaignApplications,
  updateFirestoreApplicationStatus,
  updateFirestoreOfferStatus,
} from '../firebase/firestoreService';
import { useLanguage } from '../i18n/LanguageContext';
import type {
  CampaignApplicant,
  CampaignBrief,
  DirectOffer,
  SponsorshipProperty,
  SportCategory,
  UserAccount,
} from '../types/sponsorship';

type ValidSport = Exclude<SportCategory, 'Tümü'>;

interface CampaignsViewProps {
  firebaseUser: User | null;
  userAccount: UserAccount | null;
  isAdmin: boolean;
  myProfiles: SponsorshipProperty[];
  campaigns: CampaignBrief[];
  sentOffers: DirectOffer[];
  receivedOffers: DirectOffer[];
  initialShowCreator: boolean;
  onCreateCampaign: (payload: {
    title: string;
    brandName: string;
    objective: string;
    sports: string[];
    channels: string[];
    budgetUsd: number;
    deadline: string;
    deliverableSummary: string;
  }) => Promise<string>;
  onUpdateLocalApplicantStatus: (
    campaignId: string,
    applicantId: string,
    status: CampaignApplicant['status']
  ) => void;
  onRequireSignIn: () => void;
  onOpenMarketplace: () => void;
  onBackToLanding: () => void;
}

const CHANNEL_OPTIONS = [
  'Instagram Reels',
  'TikTok',
  'YouTube',
  'Twitch Canlı Overlay',
  'Forma / Saha İçi LED',
  'Etkinlik Katılımı',
];

export function CampaignsView({
  firebaseUser,
  userAccount,
  isAdmin,
  myProfiles,
  campaigns,
  sentOffers,
  receivedOffers,
  initialShowCreator,
  onCreateCampaign,
  onUpdateLocalApplicantStatus,
  onRequireSignIn,
  onOpenMarketplace,
  onBackToLanding,
}: CampaignsViewProps) {
  const { t, sportLabel, offerStatusLabel } = useLanguage();
  const [activeTab, setActiveTab] = useState<'briefs' | 'offers'>('briefs');
  const [showCreator, setShowCreator] = useState(initialShowCreator);
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>(
    campaigns[0]?.id ?? ''
  );

  // Live subcollection applications for selected Firestore campaign
  const [liveApplications, setLiveApplications] = useState<CampaignApplicant[]>([]);

  // Brief builder state
  const [title, setTitle] = useState('');
  const [brandName, setBrandName] = useState(userAccount?.companyOrOrg ?? '');
  const [objective, setObjective] = useState('');
  const [budgetUsd, setBudgetUsd] = useState('15000');
  const [deadline, setDeadline] = useState('2026-08-01');
  const [selectedSports, setSelectedSports] = useState<string[]>(['Basketbol', 'Atletizm']);
  const [selectedChannels, setSelectedChannels] = useState<string[]>(['Instagram Reels']);
  const [deliverableSummary, setDeliverableSummary] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Athlete / Agent application pitch state
  const [selectedProfileId, setSelectedProfileId] = useState<string>(
    myProfiles[0]?.id ?? ''
  );
  const [pitchFee, setPitchFee] = useState('3500');
  const [pitchNote, setPitchNote] = useState('');
  const [applying, setApplying] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);
  const [applySuccess, setApplySuccess] = useState<string | null>(null);

  const activeCampaign =
    campaigns.find((c) => c.id === selectedCampaignId) ?? campaigns[0] ?? null;

  const isOwnerOfActiveCampaign = Boolean(
    firebaseUser &&
      activeCampaign?.isFirestoreDoc &&
      activeCampaign.ownerId === firebaseUser.uid
  );

  useEffect(() => {
    if (!selectedProfileId && myProfiles[0]) {
      setSelectedProfileId(myProfiles[0].id);
      setPitchFee(String(myProfiles[0].startingBudgetUsd));
    }
  }, [myProfiles, selectedProfileId]);

  useEffect(() => {
    if (!firebaseUser || !activeCampaign?.isFirestoreDoc) {
      setLiveApplications([]);
      return;
    }
    const unsub = subscribeCampaignApplications(
      activeCampaign.id,
      firebaseUser.uid,
      activeCampaign.ownerId === firebaseUser.uid,
      isAdmin,
      (apps) => setLiveApplications(apps)
    );
    return () => unsub();
  }, [firebaseUser, activeCampaign?.id, activeCampaign?.isFirestoreDoc, activeCampaign?.ownerId, isAdmin]);

  const displayedApplicants = activeCampaign?.isFirestoreDoc
    ? liveApplications
    : (activeCampaign?.applicants ?? []);

  const toggleSelection = (list: string[], value: string, setter: (v: string[]) => void) => {
    if (list.includes(value)) {
      if (list.length === 1) return;
      setter(list.filter((item) => item !== value));
    } else {
      setter([...list, value]);
    }
  };

  const handleCreateSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) {
      onRequireSignIn();
      return;
    }
    const numericBudget = Number(budgetUsd);
    if (title.trim().length < 5) {
      setError('Lütfen en az 5 karakter uzunluğunda bir kampanya başlığı girin.');
      return;
    }
    if (brandName.trim().length < 2) {
      setError('Lütfen marka adınızı girin.');
      return;
    }
    if (!Number.isFinite(numericBudget) || numericBudget < 1000) {
      setError('Kampanya bütçesi en az $1.000 olmalıdır.');
      return;
    }
    if (objective.trim().length < 10) {
      setError('Lütfen kampanya hedefinizi en az 10 karakterle açıklayın.');
      return;
    }

    setCreating(true);
    setError(null);
    try {
      const createdId = await onCreateCampaign({
        title: title.trim(),
        brandName: brandName.trim(),
        objective: objective.trim(),
        sports: selectedSports,
        channels: selectedChannels,
        budgetUsd: numericBudget,
        deadline,
        deliverableSummary:
          deliverableSummary.trim() ||
          '2 dikey video, 3 hikaye paylaşımı ve 30 gün dijital kullanım hakkı',
      });
      setSelectedCampaignId(createdId);
      setShowCreator(false);
      setActiveTab('briefs');
      setTitle('');
      setObjective('');
      setDeliverableSummary('');
    } catch {
      setError('Kampanya yayınlanırken bir hata oluştu. Lütfen tekrar deneyin.');
    } finally {
      setCreating(false);
    }
  };

  const handleApplyToCampaign = async (e: FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !activeCampaign) {
      onRequireSignIn();
      return;
    }
    if (!activeCampaign.isFirestoreDoc || !activeCampaign.ownerId) {
      setApplyError(
        'Örnek vitrin ilanları salt okunurdur. Kendi yayınladığınız veya başka markaların Firestore ilanlarına canlı başvuru gönderebilirsiniz.'
      );
      return;
    }
    const fee = Number(pitchFee);
    if (!Number.isFinite(fee) || fee < 250) {
      setApplyError('Lütfen en az $250 geçerli bir teklif tutarı girin.');
      return;
    }
    if (pitchNote.trim().length < 10) {
      setApplyError('Lütfen içerik fikrinizi en az 10 karakterle özetleyin.');
      return;
    }

    const chosenProfile = myProfiles.find((p) => p.id === selectedProfileId) ?? myProfiles[0];
    const fallbackSport: ValidSport =
      (SPORT_CATEGORIES.find((s) => s === userAccount?.industryOrSport) as ValidSport) ||
      'Basketbol';

    setApplying(true);
    setApplyError(null);
    setApplySuccess(null);
    try {
      await submitCampaignApplication(
        activeCampaign.id,
        activeCampaign.ownerId,
        firebaseUser.uid,
        {
          propertyId: chosenProfile?.id ?? `acct-${firebaseUser.uid.slice(0, 12)}`,
          propertyName:
            chosenProfile?.name ?? userAccount?.displayName ?? firebaseUser.displayName ?? 'Sporcu',
          sport: chosenProfile?.sport ?? fallbackSport,
          followers: chosenProfile?.totalFollowers ?? 25000,
          engagementRate: chosenProfile?.engagementRate ?? 4.2,
          proposedFeeUsd: fee,
          pitchNote: pitchNote.trim(),
        }
      );
      setApplySuccess('Başvurunuz marka paneline canlı olarak iletildi.');
      setPitchNote('');
    } catch {
      setApplyError('Başvuru kaydedilemedi. Lütfen alanları kontrol edip tekrar deneyin.');
    } finally {
      setApplying(false);
    }
  };

  const handleStatusChange = async (
    campaignId: string,
    applicantId: string,
    status: CampaignApplicant['status']
  ) => {
    if (activeCampaign?.isFirestoreDoc) {
      await updateFirestoreApplicationStatus(campaignId, applicantId, status);
    } else {
      onUpdateLocalApplicantStatus(campaignId, applicantId, status);
    }
  };

  const allOffers = [...sentOffers, ...receivedOffers];
  const totalOfferVolume = allOffers.reduce((sum, offer) => sum + offer.budgetUsd, 0);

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
                {t('Kampanya ve Teklif Yönetimi', 'Campaign & Offer Management')}
              </h1>
              <p className="mt-1.5 text-sm text-[#C7DFE4]">
                {t(
                  'Markalar açık sponsorluk ilanları yayınlar; sporcular, menajerler ve kulüpler doğrudan fiyat teklifi ve içerik önerisiyle başvurur.',
                  'Brands publish open sponsorship briefs while athletes, agents, and clubs apply directly with pricing and creative pitches.'
                )}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                if (!firebaseUser) {
                  onRequireSignIn();
                } else {
                  setShowCreator((prev) => !prev);
                }
              }}
              className="cta-luminous inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold text-white transition-all whitespace-nowrap shrink-0 self-start md:self-auto"
            >
              {showCreator ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {showCreator
                ? t('Formu Kapat', 'Close Form')
                : t('Yeni Kampanya İlanı Yayınla', 'Post New Campaign Brief')}
            </button>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-6 border-t border-white/12 pt-6 lg:grid-cols-4">
            <div>
              <p className="text-xs text-[#A8C8D0]">
                {t('Aktif Kampanya İlanı', 'Active Campaign Briefs')}
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold text-white tabular-nums">
                {campaigns.length}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#A8C8D0]">
                {t('Seçili İlandaki Başvuru', 'Applicants on Selected Brief')}
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold text-white tabular-nums">
                {displayedApplicants.length}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#A8C8D0]">
                {t('Gönderilen / Gelen Teklif', 'Sent / Received Offers')}
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[#8BE234] tabular-nums">
                {sentOffers.length} / {receivedOffers.length}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#A8C8D0]">
                {t('Toplam Teklif Hacmi', 'Total Offer Volume')}
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold text-white tabular-nums">
                {formatCurrencyUsd(totalOfferVolume)}
              </p>
            </div>
          </div>

          <div className="mt-6 flex items-center gap-2 border-t border-white/12 pt-5">
            <div className="inline-flex rounded-full bg-white/10 p-1">
              <button
                type="button"
                onClick={() => setActiveTab('briefs')}
                className={`rounded-full px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  activeTab === 'briefs'
                    ? 'bg-white text-[#072B33]'
                    : 'text-[#D2E6EA] hover:text-white'
                }`}
              >
                {t('Açık Kampanya İlanları', 'Open Campaign Briefs')} ({campaigns.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('offers')}
                className={`rounded-full px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  activeTab === 'offers'
                    ? 'bg-white text-[#072B33]'
                    : 'text-[#D2E6EA] hover:text-white'
                }`}
              >
                {t('Doğrudan Teklifler', 'Direct Offers')} ({allOffers.length})
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1240px] px-6 pt-8">
        {showCreator && (
          <section className="mb-10 rounded-xl border border-[#0B1215] bg-white p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4 border-b border-[#E2E6EA] pb-5">
              <div>
                <h2 className="font-display text-xl font-bold text-[#0B1215]">
                  Yeni Açık Kampanya İlanı Oluştur
                </h2>
                <p className="mt-1 text-xs text-[#66727E]">
                  İlanınız Firestore veritabanında yayınlanır ve tüm kayıtlı sporcular doğrudan
                  başvuru gönderebilir.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreator(false)}
                aria-label="Formu kapat"
                className="rounded-lg border border-[#E2E6EA] p-2 text-[#66727E] hover:text-[#0B1215]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="mt-6 space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="camp-title"
                    className="block text-xs font-medium text-[#0B1215]"
                  >
                    Kampanya Başlığı
                  </label>
                  <input
                    id="camp-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Örn: 2026 Sonbahar Koşu Ekipmanı Lansmanı"
                    className="mt-1.5 w-full rounded-lg border border-[#E2E6EA] px-3.5 py-2.5 text-sm text-[#0B1215] focus:border-[#0A7B4F] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="camp-brand"
                    className="block text-xs font-medium text-[#0B1215]"
                  >
                    Marka Adı
                  </label>
                  <input
                    id="camp-brand"
                    type="text"
                    value={brandName}
                    onChange={(e) => setBrandName(e.target.value)}
                    placeholder="Örn: AeroStep Türkiye"
                    className="mt-1.5 w-full rounded-lg border border-[#E2E6EA] px-3.5 py-2.5 text-sm text-[#0B1215] focus:border-[#0A7B4F] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="camp-budget"
                    className="block text-xs font-medium text-[#0B1215]"
                  >
                    Toplam Kampanya Bütçesi (USD)
                  </label>
                  <input
                    id="camp-budget"
                    type="number"
                    min={1000}
                    step={500}
                    value={budgetUsd}
                    onChange={(e) => setBudgetUsd(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#E2E6EA] px-3.5 py-2.5 font-mono text-sm text-[#0B1215] focus:border-[#0A7B4F] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="camp-deadline"
                    className="block text-xs font-medium text-[#0B1215]"
                  >
                    Son Başvuru Tarihi
                  </label>
                  <input
                    id="camp-deadline"
                    type="date"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#E2E6EA] px-3.5 py-2.5 font-mono text-sm text-[#0B1215] focus:border-[#0A7B4F] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="camp-deliverables"
                    className="block text-xs font-medium text-[#0B1215]"
                  >
                    Beklenen Teslimat Özeti
                  </label>
                  <input
                    id="camp-deliverables"
                    type="text"
                    value={deliverableSummary}
                    onChange={(e) => setDeliverableSummary(e.target.value)}
                    placeholder="Örn: 2 Reels + 3 Hikaye + Etkinlik"
                    className="mt-1.5 w-full rounded-lg border border-[#E2E6EA] px-3.5 py-2.5 text-sm text-[#0B1215] focus:border-[#0A7B4F] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-[#0B1215]">Hedef Spor Branşları</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {SPORT_CATEGORIES.filter((s) => s !== 'Tümü').map((sport) => {
                    const active = selectedSports.includes(sport);
                    return (
                      <button
                        key={sport}
                        type="button"
                        onClick={() =>
                          toggleSelection(selectedSports, sport, setSelectedSports)
                        }
                        className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                          active
                            ? 'bg-[#0B1215] text-white'
                            : 'border border-[#E2E6EA] bg-white text-[#4A5560] hover:text-[#0B1215]'
                        }`}
                      >
                        {sport}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-[#0B1215]">Yayın ve Aktivasyon Kanalları</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {CHANNEL_OPTIONS.map((channel) => {
                    const active = selectedChannels.includes(channel);
                    return (
                      <button
                        key={channel}
                        type="button"
                        onClick={() =>
                          toggleSelection(selectedChannels, channel, setSelectedChannels)
                        }
                        className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                          active
                            ? 'bg-[#0A7B4F] text-white'
                            : 'border border-[#E2E6EA] bg-white text-[#4A5560] hover:text-[#0B1215]'
                        }`}
                      >
                        {channel}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="camp-objective"
                  className="block text-xs font-medium text-[#0B1215]"
                >
                  Kampanya Hedefi ve Mesaj
                </label>
                <textarea
                  id="camp-objective"
                  rows={3}
                  value={objective}
                  onChange={(e) => setObjective(e.target.value)}
                  placeholder="Markanızın hedeflediği kitleyi, temel ürün faydasını ve başarı metriklerini özetleyin..."
                  className="mt-1.5 w-full rounded-lg border border-[#E2E6EA] px-3.5 py-2.5 text-sm text-[#0B1215] focus:border-[#0A7B4F] focus:outline-none"
                />
              </div>

              {error && (
                <p className="text-xs font-medium text-[#B91C1C]" role="alert">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-end gap-3 border-t border-[#E2E6EA] pt-5">
                <button
                  type="button"
                  onClick={() => setShowCreator(false)}
                  className="rounded-lg border border-[#E2E6EA] px-4 py-2.5 text-xs font-medium text-[#4A5560] hover:text-[#0B1215]"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="rounded-lg bg-[#0A7B4F] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#08633F] disabled:opacity-60"
                >
                  {creating ? 'Yayınlanıyor...' : 'Kampanyayı Yayınla'}
                </button>
              </div>
            </form>
          </section>
        )}

        {activeTab === 'briefs' ? (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Campaign Briefs List */}
            <div className="space-y-3 lg:col-span-4">
              {campaigns.map((brief) => {
                const selected = activeCampaign?.id === brief.id;
                return (
                  <button
                    key={brief.id}
                    type="button"
                    onClick={() => {
                      setSelectedCampaignId(brief.id);
                      setApplyError(null);
                      setApplySuccess(null);
                    }}
                    className={`w-full rounded-xl border p-5 text-left transition-colors ${
                      selected
                        ? 'border-[#0B1215] bg-white'
                        : 'border-[#E2E6EA] bg-white/75 hover:bg-white'
                    }`}
                  >
                    <p className="text-xs text-[#66727E]">
                      {brief.brandName} · {brief.status} · {brief.createdAt}
                    </p>
                    <h2 className="mt-1.5 font-display text-base font-semibold text-[#0B1215]">
                      {brief.title}
                    </h2>
                    <div className="mt-4 flex items-center justify-between border-t border-[#E2E6EA] pt-3 text-xs">
                      <span className="font-mono font-semibold text-[#0B1215] tabular-nums">
                        {formatCurrencyUsd(brief.budgetUsd)}
                      </span>
                      <span className="font-medium text-[#0A7B4F]">
                        {brief.isFirestoreDoc ? 'Canlı İlan' : `${brief.applicants.length} örnek başvuru`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Campaign Detail + Application Form / Review */}
            <div className="lg:col-span-8 space-y-6">
              {activeCampaign ? (
                <div className="rounded-xl border border-[#E2E6EA] bg-white">
                  <div className="border-b border-[#E2E6EA] p-6 sm:p-8">
                    <p className="text-xs text-[#66727E]">
                      {activeCampaign.brandName} · Durum: {activeCampaign.status} · Son Başvuru:{' '}
                      <span className="font-mono">{activeCampaign.deadline}</span>
                    </p>
                    <h2 className="mt-2 font-display text-2xl font-bold text-[#0B1215]">
                      {activeCampaign.title}
                    </h2>
                    <p className="mt-3 text-sm leading-relaxed text-[#4A5560]">
                      {activeCampaign.objective}
                    </p>

                    <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[#E2E6EA] pt-5 text-xs sm:grid-cols-3">
                      <div>
                        <p className="text-[#66727E]">Toplam Bütçe</p>
                        <p className="mt-1 font-mono text-base font-semibold text-[#0B1215] tabular-nums">
                          {formatCurrencyUsd(activeCampaign.budgetUsd)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[#66727E]">Branşlar</p>
                        <p className="mt-1 font-medium text-[#0B1215]">
                          {activeCampaign.sports.join(' · ')}
                        </p>
                      </div>
                      <div>
                        <p className="text-[#66727E]">Kanallar</p>
                        <p className="mt-1 font-medium text-[#0B1215]">
                          {activeCampaign.channels.join(' · ')}
                        </p>
                      </div>
                    </div>
                    <p className="mt-4 text-xs text-[#66727E]">
                      Teslimat Kapsamı:{' '}
                      <span className="text-[#0B1215]">{activeCampaign.deliverableSummary}</span>
                    </p>
                  </div>

                  {/* Athlete / Agent / Team Pitch Form on live Firestore campaigns */}
                  {activeCampaign.isFirestoreDoc && (
                    <div className="border-b border-[#E2E6EA] bg-[#F8F9FA] p-6 sm:p-8">
                      <h3 className="font-display text-base font-semibold text-[#0B1215]">
                        Sporcu / Menajer Olarak Bu Kampanyaya Başvur
                      </h3>
                      <p className="mt-1 text-xs text-[#66727E]">
                        İçerik önerinizi ve teklif ücretinizi doğrudan marka değerlendirme paneline
                        iletin.
                      </p>

                      {!firebaseUser ? (
                        <button
                          type="button"
                          onClick={onRequireSignIn}
                          className="mt-4 rounded-lg bg-[#0B1215] px-4 py-2 text-xs font-medium text-white hover:bg-[#0A7B4F]"
                        >
                          Başvurmak İçin Giriş Yap / Kayıt Ol
                        </button>
                      ) : (
                        <form onSubmit={handleApplyToCampaign} className="mt-4 space-y-4">
                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                              <label className="block text-xs font-medium text-[#0B1215]">
                                Başvurulacak Profil
                              </label>
                              {myProfiles.length > 0 ? (
                                <select
                                  value={selectedProfileId}
                                  onChange={(e) => {
                                    setSelectedProfileId(e.target.value);
                                    const found = myProfiles.find((p) => p.id === e.target.value);
                                    if (found) setPitchFee(String(found.startingBudgetUsd));
                                  }}
                                  className="mt-1.5 w-full rounded-lg border border-[#E2E6EA] bg-white px-3.5 py-2.5 text-sm text-[#0B1215]"
                                >
                                  {myProfiles.map((p) => (
                                    <option key={p.id} value={p.id}>
                                      {p.name} ({p.sport})
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <p className="mt-2 text-xs text-[#4A5560]">
                                  Hesabınız ({userAccount?.displayName || firebaseUser.displayName})
                                  ile başvurulacak.
                                </p>
                              )}
                            </div>

                            <div>
                              <label className="block text-xs font-medium text-[#0B1215]">
                                Talep Edilen Ücret (USD)
                              </label>
                              <input
                                type="number"
                                min={250}
                                step={100}
                                value={pitchFee}
                                onChange={(e) => setPitchFee(e.target.value)}
                                className="mt-1.5 w-full rounded-lg border border-[#E2E6EA] bg-white px-3.5 py-2.5 font-mono text-sm text-[#0B1215]"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-xs font-medium text-[#0B1215]">
                              İçerik Öneriniz ve Mesajınız
                            </label>
                            <textarea
                              rows={2}
                              value={pitchNote}
                              onChange={(e) => setPitchNote(e.target.value)}
                              placeholder="Marka için üreteceğiniz video/etkinlik konseptini kısaca anlatın..."
                              className="mt-1.5 w-full rounded-lg border border-[#E2E6EA] bg-white px-3.5 py-2.5 text-sm text-[#0B1215]"
                            />
                          </div>

                          {applyError && (
                            <p className="text-xs font-medium text-[#B91C1C]" role="alert">
                              {applyError}
                            </p>
                          )}
                          {applySuccess && (
                            <p className="text-xs font-medium text-[#0A7B4F]">{applySuccess}</p>
                          )}

                          <button
                            type="submit"
                            disabled={applying}
                            className="inline-flex items-center gap-2 rounded-lg bg-[#0A7B4F] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#08633F] disabled:opacity-60"
                          >
                            <Send className="h-3.5 w-3.5" />
                            {applying ? 'Gönderiliyor...' : 'Başvuruyu Gönder'}
                          </button>
                        </form>
                      )}
                    </div>
                  )}

                  {/* Applications Review / Tracking */}
                  <div className="p-6 sm:p-8">
                    <h3 className="font-display text-base font-semibold text-[#0B1215]">
                      {activeCampaign.isFirestoreDoc && !isOwnerOfActiveCampaign && !isAdmin
                        ? `Bu İlana Gönderdiğiniz Başvurular (${displayedApplicants.length})`
                        : `Gelen Sporcu Başvuruları (${displayedApplicants.length})`}
                    </h3>

                    {displayedApplicants.length === 0 ? (
                      <p className="mt-4 text-xs text-[#66727E]">
                        Bu ilan için henüz başvuru bulunmuyor.
                      </p>
                    ) : (
                      <div className="mt-5 divide-y divide-[#E2E6EA] border-t border-[#E2E6EA]">
                        {displayedApplicants.map((applicant) => (
                          <div key={applicant.id} className="py-5">
                            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                              <div>
                                <p className="text-xs text-[#66727E]">
                                  {applicant.sport} · Erişim:{' '}
                                  <span className="font-mono text-[#0B1215] tabular-nums">
                                    {formatNumberTR(applicant.followers)}
                                  </span>{' '}
                                  · Etkileşim:{' '}
                                  <span className="font-mono text-[#0A7B4F] tabular-nums">
                                    %{applicant.engagementRate.toFixed(1).replace('.', ',')}
                                  </span>
                                </p>
                                <h4 className="mt-1 font-display text-base font-semibold text-[#0B1215]">
                                  {applicant.propertyName}
                                </h4>
                              </div>

                              <div className="text-left sm:text-right">
                                <p className="font-mono text-base font-semibold text-[#0B1215] tabular-nums">
                                  {formatCurrencyUsd(applicant.proposedFeeUsd)}
                                </p>
                                <p
                                  className={`mt-0.5 text-xs font-medium ${
                                    applicant.status === 'Onaylandı'
                                      ? 'text-[#0A7B4F]'
                                      : applicant.status === 'Reddedildi'
                                        ? 'text-[#B91C1C]'
                                        : 'text-[#66727E]'
                                  }`}
                                >
                                  Durum: {applicant.status}
                                </p>
                              </div>
                            </div>

                            <p className="mt-3 text-sm leading-relaxed text-[#4A5560]">
                              “{applicant.pitchNote}”
                            </p>

                            {(!activeCampaign.isFirestoreDoc ||
                              isOwnerOfActiveCampaign ||
                              isAdmin) &&
                              (applicant.status === 'Beklemede' ||
                                applicant.status === 'Kısa Listede' ||
                                isAdmin) && (
                                <div className="mt-4 flex flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleStatusChange(
                                        activeCampaign.id,
                                        applicant.id,
                                        'Onaylandı'
                                      )
                                    }
                                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
                                      applicant.status === 'Onaylandı'
                                        ? 'bg-[#0A7B4F] text-white'
                                        : 'border border-[#E2E6EA] bg-white text-[#0B1215] hover:border-[#0A7B4F] hover:text-[#0A7B4F]'
                                    }`}
                                  >
                                    <Check className="h-3.5 w-3.5" />
                                    Anlaşmayı Onayla
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleStatusChange(
                                        activeCampaign.id,
                                        applicant.id,
                                        'Kısa Listede'
                                      )
                                    }
                                    className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
                                      applicant.status === 'Kısa Listede'
                                        ? 'bg-[#0B1215] text-white'
                                        : 'border border-[#E2E6EA] bg-white text-[#4A5560] hover:text-[#0B1215]'
                                    }`}
                                  >
                                    Kısa Listeye Al
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleStatusChange(
                                        activeCampaign.id,
                                        applicant.id,
                                        'Reddedildi'
                                      )
                                    }
                                    className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
                                      applicant.status === 'Reddedildi'
                                        ? 'bg-[#B91C1C] text-white'
                                        : 'border border-[#E2E6EA] bg-white text-[#66727E] hover:text-[#B91C1C]'
                                    }`}
                                  >
                                    Reddet
                                  </button>
                                </div>
                              )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="overflow-hidden rounded-xl border border-[#E2E6EA] bg-white">
              <div className="flex flex-col justify-between gap-4 border-b border-[#E2E6EA] p-6 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#072B33]">
                    {t('Gönderilen Teklifler ve Sözleşme Takibi', 'Sent Offers & Contract Status')}
                  </h2>
                  <p className="mt-1 text-xs text-[#647F87]">
                    {t(
                      'Marka hesabınızla Pazaryerinden gönderdiğiniz teklifler burada canlı izlenir.',
                      'Track direct sponsorship offers sent from your brand account in real time.'
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenMarketplace}
                  className="rounded-full border border-[#DAE6E9] bg-[#F3F8F9] px-4 py-2 text-xs font-semibold text-[#072B33] hover:bg-[#07343E] hover:text-white whitespace-nowrap shrink-0"
                >
                  {t('Pazaryerinden Sporcu Seç', 'Select Athlete from Marketplace')}
                </button>
              </div>

              {!firebaseUser ? (
                <div className="p-10 text-center">
                  <p className="text-sm font-medium text-[#072B33]">
                    {t(
                      'Tekliflerinizi görüntülemek için oturum açın',
                      'Sign in to view your sponsorship offers'
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={onRequireSignIn}
                    className="cta-luminous mt-4 rounded-full px-5 py-2.5 text-xs font-semibold text-white"
                  >
                    {t('Giriş Yap / Kayıt Ol', 'Sign In / Sign Up')}
                  </button>
                </div>
              ) : sentOffers.length === 0 ? (
                <div className="p-10 text-center">
                  <p className="text-sm font-medium text-[#072B33]">
                    {t(
                      'Henüz gönderilmiş bir teklif bulunmuyor',
                      'No direct offers sent yet'
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={onOpenMarketplace}
                    className="cta-luminous mt-4 rounded-full px-5 py-2.5 text-xs font-semibold text-white"
                  >
                    {t('Pazaryerini Keşfet', 'Explore Marketplace')}
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#DAE6E9] bg-[#F3F8F9] text-xs font-medium text-[#647F87]">
                        <th className="px-6 py-3.5">{t('Sporcu / Kulüp', 'Athlete / Team')}</th>
                        <th className="px-6 py-3.5">{t('Teslimat Paketi', 'Deliverable Package')}</th>
                        <th className="px-6 py-3.5">{t('Tarih', 'Date')}</th>
                        <th className="px-6 py-3.5">{t('Teklif Durumu', 'Offer Status')}</th>
                        <th className="px-6 py-3.5 text-right">{t('Bütçe', 'Budget')}</th>
                        <th className="px-6 py-3.5 text-right">{t('İşlem', 'Action')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6EFF1]">
                      {sentOffers.map((offer) => (
                        <tr key={offer.id} className="hover:bg-[#F3F8F9]">
                          <td className="px-6 py-4">
                            <p className="font-semibold text-[#072B33]">{offer.propertyName}</p>
                            <p className="text-xs text-[#647F87]">{sportLabel(offer.sport)}</p>
                          </td>
                          <td className="px-6 py-4">
                            <p className="text-sm text-[#072B33]">{offer.deliverableLabel}</p>
                            <p className="mt-0.5 line-clamp-1 text-xs text-[#647F87]">
                              {offer.campaignNote}
                            </p>
                          </td>
                          <td className="px-6 py-4 text-xs text-[#46626A]">{offer.createdAt}</td>
                          <td className="px-6 py-4 text-xs font-medium text-[#137A5E]">
                            {offerStatusLabel(offer.escrowStatus)}
                          </td>
                          <td className="px-6 py-4 text-right font-mono font-semibold text-[#072B33] tabular-nums">
                            {formatCurrencyUsd(offer.budgetUsd)}
                          </td>
                          <td className="px-6 py-4 text-right text-xs">
                            {(offer.escrowStatus === 'Emanet Onayı Bekliyor' ||
                              offer.escrowStatus === 'Emanet Hesabında Güvende') && (
                              <button
                                type="button"
                                onClick={() =>
                                  void updateFirestoreOfferStatus(offer.id, 'Tamamlandı')
                                }
                                className="font-semibold text-[#137A5E] hover:underline"
                              >
                                {t('Teslimatı Onayla', 'Approve Delivery')}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
