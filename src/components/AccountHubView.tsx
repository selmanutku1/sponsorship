import type { User } from 'firebase/auth';
import { ArrowLeft, Check, LogOut, Plus, ShieldCheck } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import {
  SPORT_CATEGORIES,
  formatCurrencyUsd,
  formatNumberTR,
} from '../data/marketplaceData';
import { useLanguage } from '../i18n/LanguageContext';
import {
  adminUpdateProfileVerification,
  createTalentProfile,
  estimateStartingBudget,
  saveUserAccount,
  updateFirestoreLeadStatus,
  updateFirestoreOfferStatus,
} from '../firebase/firestoreService';
import type {
  AccountType,
  ConsultationLead,
  DirectOffer,
  EntityType,
  SponsorshipProperty,
  SportCategory,
  UserAccount,
} from '../types/sponsorship';

type ValidSport = Exclude<SportCategory, 'Tümü'>;

interface AccountHubViewProps {
  firebaseUser: User | null;
  authLoading: boolean;
  userAccount: UserAccount | null;
  isAdmin: boolean;
  myProfiles: SponsorshipProperty[];
  adminProfiles: SponsorshipProperty[];
  adminLeads: ConsultationLead[];
  receivedOffers: DirectOffer[];
  onSignInWithGoogle: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onAccountSaved: (account: UserAccount) => void;
  onNavigateMarketplace: () => void;
  onNavigateCampaigns: () => void;
  onBackToLanding: () => void;
}

const ROLE_OPTIONS: {
  id: AccountType;
  title: string;
  titleEn: string;
  subtitle: string;
  subtitleEn: string;
  description: string;
  descriptionEn: string;
}[] = [
  {
    id: 'brand',
    title: 'Marka / Ajans',
    titleEn: 'Brand / Agency',
    subtitle: 'Sponsor arayan şirketler',
    subtitleEn: 'Companies seeking partnerships',
    description:
      'Açık kampanya ilanları yayınlayın, sporculara doğrudan teklif gönderin ve şeffaf ROI takibi yapın.',
    descriptionEn:
      'Publish open campaign briefs, send direct proposals to athletes, and track transparent ROI.',
  },
  {
    id: 'athlete',
    title: 'Sporcu / İçerik Üreticisi',
    titleEn: 'Athlete / Creator',
    subtitle: 'Ücretsiz sporcu hesabı',
    subtitleEn: 'Free athlete account',
    description:
      'Profilinizi ve sosyal metriklerinizi ekleyin, doğrulama sonrası açık marka kampanyalarına aracısız başvurun.',
    descriptionEn:
      'Add your profile and social metrics, get verified, and apply directly to open brand campaigns.',
  },
  {
    id: 'agent',
    title: 'Menajer / Temsilci',
    titleEn: 'Agent / Representative',
    subtitle: 'Çoklu sporcu kadrosu',
    subtitleEn: 'Multi-athlete roster',
    description:
      'Tek panelden temsil ettiğiniz tüm sporcuların profillerini oluşturun, gelen teklifleri onlar adına yönetin.',
    descriptionEn:
      'Manage profiles for all athletes you represent and handle incoming offers from one dashboard.',
  },
  {
    id: 'team_event',
    title: 'Kulüp / Etkinlik',
    titleEn: 'Team / Event',
    subtitle: 'Takımlar, ligler, turnuvalar',
    subtitleEn: 'Clubs, leagues, tournaments',
    description:
      'Forma, saha içi LED ekran ve etkinlik sponsorluk envanterlerinizi doğrudan markaların önüne çıkarın.',
    descriptionEn:
      'Showcase jersey, stadium LED, and event sponsorship inventory directly in front of brands.',
  },
];

const CHANNEL_CHOICES = [
  'Instagram',
  'TikTok',
  'YouTube',
  'Twitch',
  'Forma / Saha İçi',
  'Etkinlik Katılımı',
];

const ROLE_LABELS: Record<AccountType, string> = {
  brand: 'Marka / Ajans',
  athlete: 'Sporcu / İçerik Üreticisi',
  agent: 'Menajer / Temsilci',
  team_event: 'Kulüp / Etkinlik',
};

export function AccountHubView({
  firebaseUser,
  authLoading,
  userAccount,
  isAdmin,
  myProfiles,
  adminProfiles,
  adminLeads,
  receivedOffers,
  onSignInWithGoogle,
  onSignOut,
  onAccountSaved,
  onNavigateMarketplace,
  onNavigateCampaigns,
  onBackToLanding,
}: AccountHubViewProps) {
  const { t, offerStatusLabel } = useLanguage();
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<
    'overview' | 'roster' | 'offers' | 'settings' | 'admin'
  >(isAdmin ? 'admin' : 'overview');
  const [adminBypassOnboarding, setAdminBypassOnboarding] = useState(false);

  // Onboarding / settings state
  const [selectedRole, setSelectedRole] = useState<AccountType>(
    userAccount?.accountType ?? 'athlete'
  );
  const [displayName, setDisplayName] = useState(
    userAccount?.displayName ?? firebaseUser?.displayName ?? ''
  );
  const [companyOrOrg, setCompanyOrOrg] = useState(userAccount?.companyOrOrg ?? '');
  const [industryOrSport, setIndustryOrSport] = useState(
    userAccount?.industryOrSport ?? 'Basketbol'
  );
  const [websiteUrl, setWebsiteUrl] = useState(userAccount?.websiteUrl ?? '');
  const [savingAccount, setSavingAccount] = useState(false);
  const [accountMessage, setAccountMessage] = useState<string | null>(null);

  // Talent / Roster profile creation state
  const [showProfileForm, setShowProfileForm] = useState(false);
  const [profName, setProfName] = useState(firebaseUser?.displayName ?? '');
  const [profEntityType, setProfEntityType] = useState<EntityType>('Sporcu');
  const [profSport, setProfSport] = useState<ValidSport>('Basketbol');
  const [profLeague, setProfLeague] = useState('');
  const [profLocation, setProfLocation] = useState('İstanbul, TR');
  const [profSocialHandle, setProfSocialHandle] = useState('');
  const [profFollowers, setProfFollowers] = useState('45000');
  const [profEngagement, setProfEngagement] = useState('4.5');
  const [profBudget, setProfBudget] = useState('');
  const [profChannels, setProfChannels] = useState<string[]>(['Instagram', 'TikTok']);
  const [profBio, setProfBio] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);

  const suggestedBudget = useMemo(() => {
    const f = Math.max(100, Number(profFollowers) || 10000);
    const e = Math.max(0.5, Number(profEngagement) || 4.0);
    return estimateStartingBudget(f, e, profEntityType);
  }, [profFollowers, profEngagement, profEntityType]);

  const handleGoogleLogin = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await onSignInWithGoogle();
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Google giriş penceresi kapatıldı veya engellendi. Lütfen tekrar deneyin.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  const toggleChannel = (ch: string) => {
    if (profChannels.includes(ch)) {
      if (profChannels.length === 1) return;
      setProfChannels(profChannels.filter((c) => c !== ch));
    } else {
      setProfChannels([...profChannels, ch]);
    }
  };

  const handleOnboardingSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    if (displayName.trim().length < 2) {
      setAccountMessage('Lütfen en az 2 karakterlik ad soyad girin.');
      return;
    }

    setSavingAccount(true);
    setAccountMessage(null);
    try {
      const nextAccount: UserAccount = {
        uid: firebaseUser.uid,
        email: firebaseUser.email ?? '',
        displayName: displayName.trim(),
        accountType: selectedRole,
        companyOrOrg: companyOrOrg.trim(),
        industryOrSport: industryOrSport.trim(),
        websiteUrl: websiteUrl.trim(),
        onboardingCompleted: true,
        shortlistIds: userAccount?.shortlistIds ?? [],
      };
      await saveUserAccount(
        firebaseUser.uid,
        firebaseUser.email ?? '',
        nextAccount,
        Boolean(userAccount)
      );
      onAccountSaved(nextAccount);
      setAccountMessage('Hesap bilgileriniz kaydedildi.');
      if (selectedRole !== 'brand' && myProfiles.length === 0) {
        setProfEntityType(selectedRole === 'team_event' ? 'Kulüp' : 'Sporcu');
        setProfName(
          selectedRole === 'team_event'
            ? companyOrOrg.trim() || displayName.trim()
            : displayName.trim()
        );
        setShowProfileForm(true);
        setActiveTab('roster');
      }
    } catch {
      setAccountMessage('Hesap kaydedilirken bir hata oluştu. Lütfen tekrar deneyin.');
    } finally {
      setSavingAccount(false);
    }
  };

  const handleCreateProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    const followersNum = Number(profFollowers);
    const engNum = Number(profEngagement);
    const budgetNum = Number(profBudget) || suggestedBudget;

    if (profName.trim().length < 2) {
      setProfileError('Lütfen sporcu, kulüp veya etkinlik adını girin.');
      return;
    }
    if (profLeague.trim().length < 2) {
      setProfileError('Lütfen lig, pozisyon veya organizasyon tanımını girin.');
      return;
    }
    if (!Number.isFinite(followersNum) || followersNum < 100) {
      setProfileError('Toplam takipçi sayısı en az 100 olmalıdır.');
      return;
    }
    if (!Number.isFinite(engNum) || engNum < 0.1 || engNum > 50) {
      setProfileError('Etkileşim oranı %0,1 ile %50 arasında olmalıdır.');
      return;
    }
    if (profBio.trim().length < 10) {
      setProfileError('Lütfen en az 10 karakterlik kısa bir biyografi ve iş birliği özeti yazın.');
      return;
    }

    setSavingProfile(true);
    setProfileError(null);
    setProfileSuccess(null);
    try {
      await createTalentProfile(firebaseUser.uid, {
        managerName:
          userAccount?.accountType === 'agent'
            ? userAccount.companyOrOrg || userAccount.displayName
            : '',
        name: profName.trim(),
        roleOrLeague: profLeague.trim(),
        entityType: profEntityType,
        sport: profSport,
        location: profLocation.trim() || 'İstanbul, TR',
        bio: profBio.trim(),
        socialHandle: profSocialHandle.trim(),
        totalFollowers: followersNum,
        engagementRate: engNum,
        startingBudgetUsd: Math.max(250, budgetNum),
        channels: profChannels,
        visibility: 'public',
      });
      setProfileSuccess(
        'Profiliniz Pazaryerinde yayınlandı ve doğrulama kuyruğuna alındı. Açık marka kampanyalarına hemen başvurabilirsiniz.'
      );
      setShowProfileForm(false);
      setProfLeague('');
      setProfBio('');
      setProfSocialHandle('');
      setProfBudget('');
    } catch {
      setProfileError('Profil kaydedilirken bir hata oluştu. Lütfen alanları kontrol edin.');
    } finally {
      setSavingProfile(false);
    }
  };

  if (authLoading) {
    return (
      <main className="mx-auto max-w-[1240px] px-6 py-20">
        <div className="rounded-xl border border-[#E2E6EA] bg-white p-12 text-center">
          <p className="text-sm text-[#4A5560]">Oturum durumu kontrol ediliyor...</p>
        </div>
      </main>
    );
  }

  // 1. SIGNED-OUT VIEW: OpenSponsorship-style Registration & Role Overview
  if (!firebaseUser) {
    return (
      <main className="hero-ocean-surface min-h-[calc(100vh-4.5rem)] py-14 text-white">
        <div className="mx-auto max-w-[1060px] px-6">
          <button
            type="button"
            onClick={onBackToLanding}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A8C8D0] hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t('Ana Sayfaya Dön', 'Back to Home')}
          </button>

          <div className="mt-6 grid grid-cols-1 gap-8 rounded-2xl border border-white/14 bg-white/6 p-7 backdrop-blur-md sm:p-10 lg:grid-cols-12">
            <div className="lg:col-span-5 flex flex-col justify-between">
              <div>
                <p className="text-xs font-semibold text-[#8BE234]">
                  {t('Sponsorship Üyelik ve Doğrulama', 'Sponsorship Membership & Verification')}
                </p>
                <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-white">
                  {t(
                    'Marka, sporcu veya menajer olarak katılın',
                    'Join as a brand, athlete, or agent'
                  )}
                </h1>
                <p className="mt-3 text-sm leading-relaxed text-[#C7DFE4]">
                  {t(
                    'Google hesabınızla güvenli oturum açtıktan sonra hesap türünüzü seçip birkaç dakikada profilinizi veya ilk sponsorluk kampanyanızı oluşturabilirsiniz.',
                    'Sign in securely with Google, choose your account type, and create your profile or first sponsorship campaign in minutes.'
                  )}
                </p>
              </div>

              <div className="mt-8 border-t border-white/12 pt-6">
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={handleGoogleLogin}
                  className="cta-luminous inline-flex w-full items-center justify-center rounded-full px-6 py-3.5 text-sm font-semibold text-white transition-all disabled:opacity-60"
                >
                  {signingIn
                    ? t('Giriş yapılıyor...', 'Signing in...')
                    : t('Google ile Devam Et', 'Continue with Google')}
                </button>
                <p className="mt-3 text-xs text-[#A8C8D0]">
                  {t(
                    'Sporcular, menajerler ve kulüpler için kayıt ve profil yayınlama tamamen ücretsizdir.',
                    'Registration and profile listing are completely free for athletes, agents, and clubs.'
                  )}
                </p>
                {authError && (
                  <p className="mt-3 text-xs font-medium text-[#FCA5A5]" role="alert">
                    {authError}
                  </p>
                )}
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {ROLE_OPTIONS.map((role) => (
                <div
                  key={role.id}
                  className="rounded-2xl border border-white/12 bg-[#062B34]/65 p-5"
                >
                  <p className="text-xs font-semibold text-[#8BE234]">
                    {t(role.subtitle, role.subtitleEn)}
                  </p>
                  <h2 className="mt-1 font-display text-base font-semibold text-white">
                    {t(role.title, role.titleEn)}
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-[#C7DFE4]">
                    {t(role.description, role.descriptionEn)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    );
  }

  // 2. FIRST-TIME ONBOARDING WIZARD (Role Selection + Initial Profile Setup)
  if ((!userAccount || !userAccount.onboardingCompleted) && !(isAdmin && adminBypassOnboarding)) {
    return (
      <main className="min-h-[calc(100vh-4rem)] bg-[#F8F9FA] py-14">
        <div className="mx-auto max-w-[960px] px-6">
          <div className="rounded-xl border border-[#E2E6EA] bg-white p-7 sm:p-10">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2E6EA] pb-6">
              <div>
                <p className="text-xs font-medium text-[#0A7B4F]">
                  {t('Hoş geldiniz', 'Welcome')} · {firebaseUser.email}
                </p>
                <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-[#0B1215] sm:text-3xl">
                  {t(
                    'Hesap türünüzü seçin ve profilinizi tamamlayın',
                    'Choose your account type and complete your profile'
                  )}
                </h1>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setAdminBypassOnboarding(true);
                      setActiveTab('admin');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#74CC1C] px-4 py-2 text-xs font-semibold text-[#062930] hover:bg-[#82DB28] whitespace-nowrap shrink-0"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {t('Yönetici Panelini Aç', 'Open Admin Panel')} (
                    {adminLeads.length + adminProfiles.length})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void onSignOut()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E6EA] px-3 py-2 text-xs font-medium text-[#4A5560] hover:text-[#0B1215] whitespace-nowrap shrink-0"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  {t('Çıkış Yap', 'Sign Out')}
                </button>
              </div>
            </div>

            <form onSubmit={handleOnboardingSubmit} className="mt-6 space-y-6">
              <div>
                <p className="text-xs font-semibold text-[#0B1215]">
                  {t('1. Hesap Türü', '1. Account Type')}
                </p>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {ROLE_OPTIONS.map((role) => {
                    const active = selectedRole === role.id;
                    return (
                      <button
                        key={role.id}
                        type="button"
                        onClick={() => setSelectedRole(role.id)}
                        className={`rounded-xl border p-4 text-left transition-colors ${
                          active
                            ? 'border-[#0A7B4F] bg-[#0A7B4F]/6'
                            : 'border-[#E2E6EA] bg-white hover:bg-[#F8F9FA]'
                        }`}
                      >
                        <p className="text-xs font-medium text-[#0A7B4F]">
                          {t(role.subtitle, role.subtitleEn)}
                        </p>
                        <p className="mt-1 font-display text-sm font-semibold text-[#0B1215]">
                          {t(role.title, role.titleEn)}
                        </p>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#4A5560]">
                          {t(role.description, role.descriptionEn)}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 border-t border-[#E2E6EA] pt-6 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="onb-name"
                    className="block text-xs font-medium text-[#0B1215]"
                  >
                    Ad Soyad
                  </label>
                  <input
                    id="onb-name"
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Adınız Soyadınız"
                    className="mt-1.5 w-full rounded-lg border border-[#E2E6EA] px-3.5 py-2.5 text-sm text-[#0B1215] focus:border-[#0A7B4F] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="onb-org"
                    className="block text-xs font-medium text-[#0B1215]"
                  >
                    {selectedRole === 'brand'
                      ? 'Marka / Şirket Adı'
                      : selectedRole === 'agent'
                        ? 'Menajerlik Ajansı Adı'
                        : selectedRole === 'team_event'
                          ? 'Kulüp / Organizasyon Adı'
                          : 'Takım / Lig (İsteğe Bağlı)'}
                  </label>
                  <input
                    id="onb-org"
                    type="text"
                    value={companyOrOrg}
                    onChange={(e) => setCompanyOrOrg(e.target.value)}
                    placeholder={
                      selectedRole === 'brand'
                        ? 'Örn: HydroPeak Türkiye'
                        : 'Örn: Boğaziçi Spor Kulübü'
                    }
                    className="mt-1.5 w-full rounded-lg border border-[#E2E6EA] px-3.5 py-2.5 text-sm text-[#0B1215] focus:border-[#0A7B4F] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="onb-sector"
                    className="block text-xs font-medium text-[#0B1215]"
                  >
                    {selectedRole === 'brand' ? 'Sektör' : 'Ana Spor Branşı'}
                  </label>
                  {selectedRole === 'brand' ? (
                    <input
                      id="onb-sector"
                      type="text"
                      value={industryOrSport}
                      onChange={(e) => setIndustryOrSport(e.target.value)}
                      placeholder="Örn: Spor Giyim, Fintech, Otomotiv"
                      className="mt-1.5 w-full rounded-lg border border-[#E2E6EA] px-3.5 py-2.5 text-sm text-[#0B1215] focus:border-[#0A7B4F] focus:outline-none"
                    />
                  ) : (
                    <select
                      id="onb-sector"
                      value={industryOrSport}
                      onChange={(e) => setIndustryOrSport(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-[#E2E6EA] bg-white px-3.5 py-2.5 text-sm text-[#0B1215] focus:border-[#0A7B4F] focus:outline-none"
                    >
                      {SPORT_CATEGORIES.filter((s) => s !== 'Tümü').map((sport) => (
                        <option key={sport} value={sport}>
                          {sport}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="onb-web"
                    className="block text-xs font-medium text-[#0B1215]"
                  >
                    Web Sitesi veya Sosyal Profil URL (İsteğe Bağlı)
                  </label>
                  <input
                    id="onb-web"
                    type="text"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    placeholder="https://..."
                    className="mt-1.5 w-full rounded-lg border border-[#E2E6EA] px-3.5 py-2.5 text-sm text-[#0B1215] focus:border-[#0A7B4F] focus:outline-none"
                  />
                </div>
              </div>

              {accountMessage && (
                <p className="text-xs font-medium text-[#B91C1C]" role="alert">
                  {accountMessage}
                </p>
              )}

              <div className="flex items-center justify-end border-t border-[#E2E6EA] pt-6">
                <button
                  type="submit"
                  disabled={savingAccount}
                  className="rounded-lg bg-[#0A7B4F] px-6 py-3 text-sm font-medium text-white hover:bg-[#08633F] disabled:opacity-60"
                >
                  {savingAccount ? 'Kaydediliyor...' : 'Kaydı Tamamla ve Panele Geç'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </main>
    );
  }

  // 3. AUTHENTICATED MULTI-ROLE ACCOUNT WORKSPACE
  const effectiveAccount: UserAccount = userAccount ?? {
    uid: firebaseUser.uid,
    email: firebaseUser.email ?? '',
    displayName: firebaseUser.displayName ?? 'Yönetici',
    accountType: 'brand',
    companyOrOrg: 'Sponsorship',
    industryOrSport: 'Sponsorluk',
    websiteUrl: '',
    onboardingCompleted: true,
    shortlistIds: [],
  };
  const isTalentRole = effectiveAccount.accountType !== 'brand';

  return (
    <main className="min-h-[calc(100vh-4.5rem)] bg-[#F3F8F9] pb-20">
      <div className="hero-ocean-surface border-b border-white/10 text-white">
        <div className="mx-auto max-w-[1240px] px-6 py-9">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="text-xs text-[#A8C8D0]">
                {ROLE_LABELS[effectiveAccount.accountType]} · {effectiveAccount.email}
                {effectiveAccount.companyOrOrg ? ` · ${effectiveAccount.companyOrOrg}` : ''}
                {isAdmin ? ` · ${t('Yönetici', 'Admin')}` : ''}
              </p>
              <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-white">
                {effectiveAccount.displayName}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setActiveTab('admin')}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#74CC1C] px-5 py-2.5 text-xs font-semibold text-[#062930] hover:bg-[#82DB28] transition-all whitespace-nowrap shrink-0"
                >
                  <ShieldCheck className="h-4 w-4" />
                  {t('Yönetici Paneli', 'Admin Panel')} ({adminLeads.length + adminProfiles.length})
                </button>
              )}

              {isTalentRole ? (
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('roster');
                    setShowProfileForm(true);
                  }}
                  className="cta-luminous inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold text-white transition-all whitespace-nowrap shrink-0"
                >
                  <Plus className="h-4 w-4" />
                  {effectiveAccount.accountType === 'agent'
                    ? t('Kadroya Sporcu Ekle', 'Add Athlete to Roster')
                    : t('Pazaryeri Profili Oluştur', 'Create Marketplace Profile')}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onNavigateCampaigns}
                  className="cta-luminous inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold text-white transition-all whitespace-nowrap shrink-0"
                >
                  {t('Kampanyalarımı Yönet', 'Manage Campaigns')}
                </button>
              )}

              <button
                type="button"
                onClick={() => void onSignOut()}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/8 px-4 py-2.5 text-xs font-medium text-white hover:bg-white/15 whitespace-nowrap shrink-0"
              >
                <LogOut className="h-3.5 w-3.5" />
                {t('Çıkış Yap', 'Sign Out')}
              </button>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-2 border-t border-white/12 pt-5">
            {isAdmin && (
              <button
                type="button"
                onClick={() => setActiveTab('admin')}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'admin'
                    ? 'bg-[#74CC1C] text-[#062930]'
                    : 'border border-[#74CC1C]/50 bg-[#74CC1C]/12 text-[#8BE234] hover:bg-[#74CC1C]/22'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                {t('Yönetici Paneli', 'Admin Panel')} ({adminLeads.length + adminProfiles.length})
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className={`rounded-full px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'overview'
                  ? 'bg-white text-[#072B33] font-semibold'
                  : 'border border-white/18 bg-white/6 text-[#D2E6EA] hover:bg-white/14 hover:text-white'
              }`}
            >
              {t('Genel Bakış', 'Overview')}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('roster')}
              className={`rounded-full px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'roster'
                  ? 'bg-white text-[#072B33] font-semibold'
                  : 'border border-white/18 bg-white/6 text-[#D2E6EA] hover:bg-white/14 hover:text-white'
              }`}
            >
              {effectiveAccount.accountType === 'agent'
                ? `${t('Sporcu Kadrom', 'My Roster')} (${myProfiles.length})`
                : `${t('Pazaryeri Profilim', 'My Profile')} (${myProfiles.length})`}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('offers')}
              className={`rounded-full px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'offers'
                  ? 'bg-white text-[#072B33] font-semibold'
                  : 'border border-white/18 bg-white/6 text-[#D2E6EA] hover:bg-white/14 hover:text-white'
              }`}
            >
              {t('Gelen Teklifler', 'Incoming Offers')} ({receivedOffers.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`rounded-full px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'settings'
                  ? 'bg-white text-[#072B33] font-semibold'
                  : 'border border-white/18 bg-white/6 text-[#D2E6EA] hover:bg-white/14 hover:text-white'
              }`}
            >
              {t('Rol ve Hesap Ayarları', 'Role & Account Settings')}
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1240px] px-6 pt-8">
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="rounded-xl border border-[#E2E6EA] bg-white p-6">
              <p className="text-xs text-[#66727E]">Hesap Rolü</p>
              <p className="mt-2 font-display text-xl font-bold text-[#0B1215]">
                {ROLE_LABELS[effectiveAccount.accountType]}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[#46626A]">
                {isTalentRole
                  ? t(
                      'Açık marka kampanyalarına başvurabilir, Pazaryerinde yayınlanan profilleriniz üzerinden doğrudan teklif alabilirsiniz.',
                      'Apply to open brand campaigns and receive direct offers on your published marketplace profiles.'
                    )
                  : t(
                      'Pazaryerindeki sporculara doğrudan teklif gönderebilir ve açık kampanya ilanı yayınlayabilirsiniz.',
                      'Send direct sponsorship offers to verified athletes and publish open brand campaign briefs.'
                    )}
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('settings')}
                className="mt-4 text-xs font-medium text-[#137A5E] underline underline-offset-4"
              >
                {t('Hesap rolünü değiştir', 'Switch account role')}
              </button>
            </div>

            <div className="rounded-xl border border-[#E2E6EA] bg-white p-6">
              <p className="text-xs text-[#66727E]">Aktif Pazaryeri Profili</p>
              <p className="mt-2 font-mono text-3xl font-semibold text-[#0B1215] tabular-nums">
                {myProfiles.length}
              </p>
              <p className="mt-2 text-xs text-[#4A5560]">
                Doğrulanan:{' '}
                <span className="font-mono font-semibold text-[#0A7B4F] tabular-nums">
                  {myProfiles.filter((p) => p.verificationStatus === 'Doğrulandı').length}
                </span>{' '}
                · İncelemede:{' '}
                <span className="font-mono font-semibold text-[#0B1215] tabular-nums">
                  {myProfiles.filter((p) => p.verificationStatus !== 'Doğrulandı').length}
                </span>
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('roster');
                  setShowProfileForm(true);
                }}
                className="mt-4 text-xs font-medium text-[#0B1215] underline underline-offset-4 hover:text-[#0A7B4F]"
              >
                Yeni profil ekle
              </button>
            </div>

            <div className="rounded-xl border border-[#E2E6EA] bg-white p-6">
              <p className="text-xs text-[#66727E]">Hızlı İşlemler</p>
              <div className="mt-4 space-y-2.5">
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('admin')}
                    className="flex w-full items-center justify-between rounded-lg bg-[#07333D] px-4 py-2.5 text-left text-xs font-semibold text-white hover:bg-[#0B5A68]"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck className="h-4 w-4 text-[#8BE234]" />
                      {t('Yönetici Paneli & Gelen Talepler', 'Admin Panel & Inbound Leads')}
                    </span>
                    <span className="font-mono text-[#8BE234] tabular-nums">
                      {adminLeads.length}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onNavigateMarketplace}
                  className="w-full rounded-lg border border-[#E2E6EA] bg-[#F8F9FA] px-4 py-2.5 text-left text-xs font-medium text-[#0B1215] hover:bg-[#0B1215] hover:text-white"
                >
                  Pazaryerindeki Sporcuları Keşfet
                </button>
                <button
                  type="button"
                  onClick={onNavigateCampaigns}
                  className="w-full rounded-lg border border-[#E2E6EA] bg-[#F8F9FA] px-4 py-2.5 text-left text-xs font-medium text-[#0B1215] hover:bg-[#0B1215] hover:text-white"
                >
                  {isTalentRole
                    ? 'Açık Marka Kampanyalarına Başvur'
                    : 'Kampanya Yayınla ve Başvuruları Yönet'}
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'roster' && (
          <div className="space-y-6">
            {profileSuccess && (
              <div className="flex items-start gap-3 rounded-xl border border-[#0A7B4F]/30 bg-[#0A7B4F]/5 p-5">
                <Check className="mt-0.5 h-5 w-5 shrink-0 text-[#0A7B4F]" />
                <p className="text-sm text-[#0B1215]">{profileSuccess}</p>
              </div>
            )}

            {showProfileForm && (
              <section className="rounded-xl border border-[#0B1215] bg-white p-6 sm:p-8">
                <h2 className="font-display text-xl font-bold text-[#0B1215]">
                  Pazaryeri Profili ve Sosyal Metrik Doğrulama Formu
                </h2>
                <p className="mt-1 text-xs text-[#66727E]">
                  Takipçi ve etkileşim bilgilerinize göre Sponsorship otomatik başlangıç bütçesi
                  önerir. Kaydedilen profil Pazaryerinde yayınlanır ve doğrulama kuyruğuna girer.
                </p>

                <form onSubmit={handleCreateProfile} className="mt-6 space-y-5">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <label className="block text-xs font-medium text-[#0B1215]">
                        Sporcu / Kulüp / Etkinlik Adı
                      </label>
                      <input
                        type="text"
                        required
                        value={profName}
                        onChange={(e) => setProfName(e.target.value)}
                        placeholder="Ad Soyad veya Kurum Adı"
                        className="mt-1.5 w-full rounded-lg border border-[#E2E6EA] px-3.5 py-2.5 text-sm text-[#0B1215] focus:border-[#0A7B4F] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#0B1215]">
                        Profil Türü
                      </label>
                      <select
                        value={profEntityType}
                        onChange={(e) => setProfEntityType(e.target.value as EntityType)}
                        className="mt-1.5 w-full rounded-lg border border-[#E2E6EA] bg-white px-3.5 py-2.5 text-sm text-[#0B1215] focus:border-[#0A7B4F] focus:outline-none"
                      >
                        <option value="Sporcu">Sporcu</option>
                        <option value="Kulüp">Kulüp</option>
                        <option value="Etkinlik">Etkinlik</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#0B1215]">
                        Spor Branşı
                      </label>
                      <select
                        value={profSport}
                        onChange={(e) => setProfSport(e.target.value as ValidSport)}
                        className="mt-1.5 w-full rounded-lg border border-[#E2E6EA] bg-white px-3.5 py-2.5 text-sm text-[#0B1215] focus:border-[#0A7B4F] focus:outline-none"
                      >
                        {SPORT_CATEGORIES.filter((s) => s !== 'Tümü').map((sport) => (
                          <option key={sport} value={sport}>
                            {sport}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <label className="block text-xs font-medium text-[#0B1215]">
                        Lig / Pozisyon / Unvan
                      </label>
                      <input
                        type="text"
                        required
                        value={profLeague}
                        onChange={(e) => setProfLeague(e.target.value)}
                        placeholder="Örn: Basketbol Süper Ligi · Şutör Guard"
                        className="mt-1.5 w-full rounded-lg border border-[#E2E6EA] px-3.5 py-2.5 text-sm text-[#0B1215] focus:border-[#0A7B4F] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#0B1215]">
                        Şehir / Ülke
                      </label>
                      <input
                        type="text"
                        value={profLocation}
                        onChange={(e) => setProfLocation(e.target.value)}
                        placeholder="İstanbul, TR"
                        className="mt-1.5 w-full rounded-lg border border-[#E2E6EA] px-3.5 py-2.5 text-sm text-[#0B1215] focus:border-[#0A7B4F] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#0B1215]">
                        Ana Sosyal Medya Hesabı
                      </label>
                      <input
                        type="text"
                        value={profSocialHandle}
                        onChange={(e) => setProfSocialHandle(e.target.value)}
                        placeholder="@kullaniciadi"
                        className="mt-1.5 w-full rounded-lg border border-[#E2E6EA] px-3.5 py-2.5 text-sm text-[#0B1215] focus:border-[#0A7B4F] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <label className="block text-xs font-medium text-[#0B1215]">
                        Toplam Takipçi Sayısı
                      </label>
                      <input
                        type="number"
                        min={100}
                        value={profFollowers}
                        onChange={(e) => setProfFollowers(e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-[#E2E6EA] px-3.5 py-2.5 font-mono text-sm text-[#0B1215] focus:border-[#0A7B4F] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#0B1215]">
                        Ortalama Etkileşim Oranı (%)
                      </label>
                      <input
                        type="number"
                        min={0.1}
                        max={50}
                        step={0.1}
                        value={profEngagement}
                        onChange={(e) => setProfEngagement(e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-[#E2E6EA] px-3.5 py-2.5 font-mono text-sm text-[#0B1215] focus:border-[#0A7B4F] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#0B1215]">
                        Başlangıç Paket Ücreti (USD) · Öneri:{' '}
                        <span className="font-mono text-[#0A7B4F]">
                          {formatCurrencyUsd(suggestedBudget)}
                        </span>
                      </label>
                      <input
                        type="number"
                        min={250}
                        step={100}
                        value={profBudget}
                        onChange={(e) => setProfBudget(e.target.value)}
                        placeholder={String(suggestedBudget)}
                        className="mt-1.5 w-full rounded-lg border border-[#E2E6EA] px-3.5 py-2.5 font-mono text-sm text-[#0B1215] focus:border-[#0A7B4F] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-medium text-[#0B1215]">
                      Sponsorluk Kanalları
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {CHANNEL_CHOICES.map((ch) => {
                        const active = profChannels.includes(ch);
                        return (
                          <button
                            key={ch}
                            type="button"
                            onClick={() => toggleChannel(ch)}
                            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                              active
                                ? 'bg-[#0B1215] text-white'
                                : 'border border-[#E2E6EA] bg-white text-[#4A5560]'
                            }`}
                          >
                            {ch}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#0B1215]">
                      Kısa Biyografi ve Tercih Edilen Marka Kategorileri
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={profBio}
                      onChange={(e) => setProfBio(e.target.value)}
                      placeholder="Spor kariyeriniz, içerik tarzınız ve iş birliği yapmak istediğiniz sektörleri yazın..."
                      className="mt-1.5 w-full rounded-lg border border-[#E2E6EA] px-3.5 py-2.5 text-sm text-[#0B1215] focus:border-[#0A7B4F] focus:outline-none"
                    />
                  </div>

                  {profileError && (
                    <p className="text-xs font-medium text-[#B91C1C]" role="alert">
                      {profileError}
                    </p>
                  )}

                  <div className="flex items-center justify-end gap-3 border-t border-[#E2E6EA] pt-5">
                    <button
                      type="button"
                      onClick={() => setShowProfileForm(false)}
                      className="rounded-lg border border-[#E2E6EA] px-4 py-2.5 text-xs font-medium text-[#4A5560]"
                    >
                      Vazgeç
                    </button>
                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="rounded-lg bg-[#0A7B4F] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#08633F] disabled:opacity-60"
                    >
                      {savingProfile ? 'Yayınlanıyor...' : 'Profili Pazaryerinde Yayınla'}
                    </button>
                  </div>
                </form>
              </section>
            )}

            <div className="overflow-hidden rounded-xl border border-[#E2E6EA] bg-white">
              <div className="flex items-center justify-between border-b border-[#E2E6EA] p-6">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#0B1215]">
                    Kayıtlı Profilleriniz
                  </h2>
                  <p className="mt-1 text-xs text-[#66727E]">
                    Burada oluşturduğunuz profiller Firestore veritabanına kaydedilir ve Pazaryerinde
                    markalar tarafından keşfedilebilir.
                  </p>
                </div>
                {!showProfileForm && (
                  <button
                    type="button"
                    onClick={() => setShowProfileForm(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1215] px-4 py-2 text-xs font-medium text-white hover:bg-[#0A7B4F]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Yeni Profil Ekle
                  </button>
                )}
              </div>

              {myProfiles.length === 0 ? (
                <div className="p-10 text-center">
                  <p className="text-sm font-medium text-[#0B1215]">
                    Henüz Pazaryerinde yayınlanmış bir profiliniz yok
                  </p>
                  <p className="mt-1 text-xs text-[#66727E]">
                    Sporcu, kulüp veya menajerlik kadronuz için ilk profili oluşturarak marka
                    teklifleri almaya başlayın.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowProfileForm(true)}
                    className="mt-4 rounded-lg bg-[#0A7B4F] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#08633F]"
                  >
                    İlk Profilimi Oluştur
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#E2E6EA] bg-[#F8F9FA] text-xs font-medium text-[#66727E]">
                        <th className="px-6 py-3">Profil Adı</th>
                        <th className="px-6 py-3">Branş / Tip</th>
                        <th className="px-6 py-3 text-right">Erişim</th>
                        <th className="px-6 py-3 text-right">Başlangıç</th>
                        <th className="px-6 py-3">Doğrulama Durumu</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E6EA]">
                      {myProfiles.map((p) => (
                        <tr key={p.id}>
                          <td className="px-6 py-4">
                            <p className="font-semibold text-[#0B1215]">{p.name}</p>
                            <p className="text-xs text-[#66727E]">{p.roleOrLeague}</p>
                          </td>
                          <td className="px-6 py-4 text-xs text-[#4A5560]">
                            {p.sport} · {p.entityType}
                          </td>
                          <td className="px-6 py-4 text-right font-mono text-xs tabular-nums text-[#0B1215]">
                            {formatNumberTR(p.totalFollowers)}
                          </td>
                          <td className="px-6 py-4 text-right font-mono text-xs font-semibold tabular-nums text-[#0B1215]">
                            {formatCurrencyUsd(p.startingBudgetUsd)}
                          </td>
                          <td className="px-6 py-4 text-xs font-medium">
                            <span
                              className={
                                p.verificationStatus === 'Doğrulandı'
                                  ? 'text-[#0A7B4F]'
                                  : 'text-[#B45309]'
                              }
                            >
                              {p.verificationStatus ?? 'Doğrulama Bekliyor'}
                            </span>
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

        {activeTab === 'offers' && (
          <div className="overflow-hidden rounded-xl border border-[#E2E6EA] bg-white">
            <div className="border-b border-[#DAE6E9] p-6">
              <h2 className="font-display text-lg font-semibold text-[#072B33]">
                {t(
                  'Profillerinize Gelen Doğrudan Marka Teklifleri',
                  'Direct Brand Offers to Your Profiles'
                )}
              </h2>
              <p className="mt-1 text-xs text-[#647F87]">
                {t(
                  'Markaların Pazaryeri üzerinden gönderdiği doğrudan teklifleri buradan onaylayabilir veya reddedebilirsiniz.',
                  'Review, accept, or decline direct sponsorship offers sent by brands from the marketplace.'
                )}
              </p>
            </div>

            {receivedOffers.length === 0 ? (
              <div className="p-10 text-center">
                <p className="text-sm font-medium text-[#072B33]">
                  {t(
                    'Henüz gelen doğrudan teklif bulunmuyor',
                    'No incoming direct offers yet'
                  )}
                </p>
                <p className="mt-1 text-xs text-[#647F87]">
                  {t(
                    'Markalar Pazaryeri üzerinden profilinizi seçip teklif gönderdiğinde burada canlı olarak listelenir.',
                    'When brands send a direct offer on your profile, it will appear here in real time.'
                  )}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#E6EFF1]">
                {receivedOffers.map((offer) => (
                  <div
                    key={offer.id}
                    className="flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="text-xs text-[#647F87]">
                        {t('Marka:', 'Brand:')} {offer.brandName || t('Marka Hesabı', 'Brand Account')} ·{' '}
                        {t('Hedef Profil:', 'Target Profile:')} {offer.propertyName} ·{' '}
                        {offer.createdAt}
                      </p>
                      <p className="mt-1 font-display text-base font-semibold text-[#072B33]">
                        {offer.deliverableLabel}
                      </p>
                      <p className="mt-1 text-xs text-[#46626A]">{offer.campaignNote}</p>
                    </div>
                    <div className="flex flex-col items-start gap-2 sm:items-end shrink-0">
                      <p className="font-mono text-lg font-semibold text-[#072B33] tabular-nums">
                        {formatCurrencyUsd(offer.budgetUsd)}
                      </p>
                      <p className="text-xs font-medium text-[#137A5E]">
                        {offerStatusLabel(offer.escrowStatus)}
                      </p>
                      {offer.escrowStatus === 'Emanet Onayı Bekliyor' && (
                        <div className="mt-1 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              void updateFirestoreOfferStatus(
                                offer.id,
                                'Emanet Hesabında Güvende'
                              )
                            }
                            className="rounded-full bg-[#137A5E] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0E634C]"
                          >
                            {t('Teklifi Kabul Et', 'Accept Offer')}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void updateFirestoreOfferStatus(offer.id, 'İptal Edildi')
                            }
                            className="rounded-full border border-[#DAE6E9] px-4 py-1.5 text-xs font-medium text-[#647F87] hover:text-[#B91C1C]"
                          >
                            {t('Reddet', 'Decline')}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="max-w-2xl rounded-xl border border-[#E2E6EA] bg-white p-6 sm:p-8">
            <h2 className="font-display text-lg font-semibold text-[#0B1215]">
              Hesap Rolü ve Kurum Bilgileri
            </h2>
            <p className="mt-1 text-xs text-[#66727E]">
              Platformun hem Marka hem Sporcu/Menajer deneyimini test etmek için rolünüzü istediğiniz
              zaman güncelleyebilirsiniz.
            </p>
            <form onSubmit={handleOnboardingSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#0B1215]">Hesap Türü</label>
                <select
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value as AccountType)}
                  className="mt-1.5 w-full rounded-lg border border-[#E2E6EA] bg-white px-3.5 py-2.5 text-sm text-[#0B1215] focus:border-[#0A7B4F] focus:outline-none"
                >
                  <option value="brand">Marka / Ajans</option>
                  <option value="athlete">Sporcu / İçerik Üreticisi</option>
                  <option value="agent">Menajer / Temsilci</option>
                  <option value="team_event">Kulüp / Etkinlik</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#0B1215]">Ad Soyad</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#E2E6EA] px-3.5 py-2.5 text-sm text-[#0B1215]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#0B1215]">
                  Marka / Ajans / Kulüp Adı
                </label>
                <input
                  type="text"
                  value={companyOrOrg}
                  onChange={(e) => setCompanyOrOrg(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#E2E6EA] px-3.5 py-2.5 text-sm text-[#0B1215]"
                />
              </div>
              {accountMessage && (
                <p className="text-xs font-medium text-[#0A7B4F]">{accountMessage}</p>
              )}
              <button
                type="submit"
                disabled={savingAccount}
                className="rounded-lg bg-[#0B1215] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#0A7B4F] disabled:opacity-60"
              >
                {savingAccount ? 'Güncelleniyor...' : 'Değişiklikleri Kaydet'}
              </button>
            </form>
          </div>
        )}

        {activeTab === 'admin' && isAdmin && (
          <div className="space-y-8">
            <div className="overflow-hidden rounded-xl border border-[#E2E6EA] bg-white">
              <div className="border-b border-[#E2E6EA] p-6">
                <h2 className="font-display text-lg font-semibold text-[#0B1215]">
                  {t(
                    `Strateji & Demo Talepleri (${adminLeads.length})`,
                    `Strategy & Demo Requests (${adminLeads.length})`
                  )}
                </h2>
                <p className="mt-1 text-xs text-[#66727E]">
                  {t(
                    'Ana sayfadaki “Strateji ve Demo” formundan gönderilen tüm marka başvuruları anlık olarak buraya düşer.',
                    'All brand inquiries submitted via the homepage Strategy & Demo form appear here in real time.'
                  )}
                </p>
              </div>
              {adminLeads.length === 0 ? (
                <div className="p-10 text-center text-sm text-[#4A5560]">
                  {t(
                    'Henüz gelen bir strateji veya demo talebi bulunmuyor.',
                    'No strategy or demo requests submitted yet.'
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#E2E6EA] bg-[#F8F9FA] text-xs font-medium text-[#66727E]">
                        <th className="px-6 py-3">{t('Ad Soyad & E-posta', 'Contact')}</th>
                        <th className="px-6 py-3">{t('Marka / Kurum', 'Brand / Org')}</th>
                        <th className="px-6 py-3">{t('Plan & Bütçe', 'Plan & Budget')}</th>
                        <th className="px-6 py-3">{t('Durum', 'Status')}</th>
                        <th className="px-6 py-3 text-right">{t('İşlem', 'Action')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E6EA]">
                      {adminLeads.map((lead) => (
                        <tr key={lead.id}>
                          <td className="px-6 py-4">
                            <p className="font-semibold text-[#0B1215]">{lead.name}</p>
                            <a
                              href={`mailto:${lead.email}`}
                              className="text-xs text-[#0B5A68] hover:underline"
                            >
                              {lead.email}
                            </a>
                          </td>
                          <td className="px-6 py-4">
                            <p className="text-xs font-medium text-[#0B1215]">{lead.company}</p>
                            <p className="text-[11px] text-[#66727E]">{lead.createdAt}</p>
                          </td>
                          <td className="px-6 py-4 text-xs text-[#4A5560]">
                            <p className="font-medium text-[#0B1215]">{lead.plan}</p>
                            <p className="font-mono text-[11px] tabular-nums">{lead.budgetRange}</p>
                          </td>
                          <td className="px-6 py-4 text-xs font-medium">
                            <span
                              className={
                                lead.status === 'Tamamlandı'
                                  ? 'text-[#0A7B4F]'
                                  : lead.status === 'İletişime Geçildi'
                                    ? 'text-[#0B5A68]'
                                    : 'text-[#B45309]'
                              }
                            >
                              {lead.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="inline-flex items-center gap-2">
                              {lead.status === 'Yeni' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void updateFirestoreLeadStatus(
                                      lead.id,
                                      'İletişime Geçildi'
                                    )
                                  }
                                  className="rounded-lg bg-[#07333D] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#0B5A68]"
                                >
                                  {t('İletişime Geçildi', 'Mark Contacted')}
                                </button>
                              )}
                              {lead.status !== 'Tamamlandı' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void updateFirestoreLeadStatus(lead.id, 'Tamamlandı')
                                  }
                                  className="rounded-lg bg-[#0A7B4F] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#08633F]"
                                >
                                  {t('Tamamlandı', 'Complete')}
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="overflow-hidden rounded-xl border border-[#E2E6EA] bg-white">
              <div className="border-b border-[#E2E6EA] p-6">
                <h2 className="font-display text-lg font-semibold text-[#0B1215]">
                  {t(
                    'Yönetici Profil Doğrulama Kuyruğu',
                    'Admin Profile Verification Queue'
                  )}
                </h2>
                <p className="mt-1 text-xs text-[#66727E]">
                  {t(
                    'Yeni kayıt olan sporcu, kulüp ve etkinlik profillerinin sosyal doğrulama durumlarını onaylayın.',
                    'Approve verification statuses for newly registered athlete, club, and event profiles.'
                  )}
                </p>
              </div>
              {adminProfiles.length === 0 ? (
                <div className="p-10 text-center text-sm text-[#4A5560]">
                  {t(
                    'Veritabanında henüz kullanıcı tarafından oluşturulmuş profil bulunmuyor.',
                    'No user-created profiles in the database yet.'
                  )}
                </div>
              ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E2E6EA] bg-[#F8F9FA] text-xs font-medium text-[#66727E]">
                      <th className="px-6 py-3">Profil</th>
                      <th className="px-6 py-3">Branş / Hesap</th>
                      <th className="px-6 py-3 text-right">Takipçi</th>
                      <th className="px-6 py-3">Durum</th>
                      <th className="px-6 py-3 text-right">Doğrulama İşlemi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E6EA]">
                    {adminProfiles.map((p) => (
                      <tr key={p.id}>
                        <td className="px-6 py-4">
                          <p className="font-semibold text-[#0B1215]">{p.name}</p>
                          <p className="text-xs text-[#66727E]">{p.roleOrLeague}</p>
                        </td>
                        <td className="px-6 py-4 text-xs text-[#4A5560]">
                          {p.sport} · {p.socialHandle || 'Belirtilmedi'}
                        </td>
                        <td className="px-6 py-4 text-right font-mono text-xs tabular-nums">
                          {formatNumberTR(p.totalFollowers)}
                        </td>
                        <td className="px-6 py-4 text-xs font-medium">
                          <span
                            className={
                              p.verificationStatus === 'Doğrulandı'
                                ? 'text-[#0A7B4F]'
                                : 'text-[#B45309]'
                            }
                          >
                            {p.verificationStatus}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          {p.verificationStatus === 'Doğrulandı' ? (
                            <button
                              type="button"
                              onClick={() =>
                                void adminUpdateProfileVerification(p.id, 'Doğrulama Bekliyor')
                              }
                              className="text-xs font-medium text-[#66727E] hover:text-[#0B1215]"
                            >
                              İncelemeye Al
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                void adminUpdateProfileVerification(p.id, 'Doğrulandı')
                              }
                              className="rounded-lg bg-[#0A7B4F] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#08633F]"
                            >
                              Profili Doğrula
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
