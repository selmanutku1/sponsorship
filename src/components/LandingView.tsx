import { ArrowRight, ArrowUpRight, Bookmark, Check } from 'lucide-react';
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'motion/react';
import { FormEvent, useMemo, useRef, useState } from 'react';
import { BLOG_CATEGORIES, BLOG_POSTS } from '../data/blogData';
import {
  CASE_STUDIES,
  PLAN_COMPARISON_ROWS,
  PRICING_TIERS,
  SPORT_CATEGORIES,
  formatCurrencyUsd,
} from '../data/marketplaceData';
import { createFirestoreConsultationLead } from '../firebase/firestoreService';
import { useLanguage } from '../i18n/LanguageContext';
import type { SponsorshipProperty, SportCategory } from '../types/sponsorship';
import { EditorialMedia } from './EditorialMedia';
import {
  ATHLETIC_EASE,
  AnimatedMetricValue,
  ScrollProgressBar,
  ScrollReveal,
} from './ScrollReveal';

interface LandingViewProps {
  properties: SponsorshipProperty[];
  shortlistIds: string[];
  onSelectProperty: (property: SponsorshipProperty) => void;
  onToggleShortlist: (propertyId: string) => void;
  onOpenMarketplace: (initialSport?: SportCategory) => void;
  onOpenNewCampaign: () => void;
  onOpenAccount: () => void;
  onOpenBlog: (slug?: string) => void;
}

const BRAND_CAPABILITIES_TR = [
  {
    index: '01.',
    title: 'Veri Odaklı Sporcu ve Kulüp Keşfi',
    description:
      '40.000’den fazla doğrulanmış sporcu, takım ve spor etkinliğini branş, şehir, kitle demografisi, gerçek etkileşim oranı ve başlangıç bütçesine göre saniyeler içinde filtreleyin.',
    metric: '150+ branşta gerçek zamanlı sosyal veri',
  },
  {
    index: '02.',
    title: 'Açık Kampanya İlanları ve Doğrudan Başvuru',
    description:
      'Kampanya hedefinizi, bütçenizi ve teslimat beklentilerinizi yayınlayın; ilgilenen sporcular ve menajerler fiyat teklifleri ile içerik önerilerini doğrudan panelinize iletsin.',
    metric: 'Ortalama 48 saatte ilk nitelikli başvurular',
  },
  {
    index: '03.',
    title: 'Güvenli Sözleşme ve Onaylı Ödeme Akışı',
    description:
      'Standart sponsorluk sözleşmeleri, içerik ön onayı ve şeffaf ödeme takibi tek akışta birleşir. Ödeme yalnızca onaylanan yayın tamamlandığında aktarılır.',
    metric: '%100 teslimat doğrulamalı ödeme akışı',
  },
  {
    index: '04.',
    title: 'Ölçülebilir ROI, EMV ve CPV Raporlaması',
    description:
      'Tüm sporcuların ürettiği izlenme, tıklama, dönüşüm ve kazanılmış medya değerini tek bir yönetici tablosunda izleyin; kampanya bitiminde tek tıkla raporlayın.',
    metric: 'Canlı performans ve CSV dışa aktarım',
  },
];

const BRAND_CAPABILITIES_EN = [
  {
    index: '01.',
    title: 'Data-Driven Athlete & Team Discovery',
    description:
      'Filter 40,000+ verified athletes, teams, and sports events by discipline, location, audience demographics, authentic engagement rate, and starting budget in seconds.',
    metric: 'Real-time audience insights across 150+ sports',
  },
  {
    index: '02.',
    title: 'Open Campaign Briefs & Direct Pitches',
    description:
      'Publish your campaign goals, budget, and deliverables so interested athletes and agents send tailored creative pitches and transparent pricing straight to your dashboard.',
    metric: 'First qualified pitches within 48 hours on average',
  },
  {
    index: '03.',
    title: 'Streamlined Contracts & Verified Payouts',
    description:
      'Standardized sponsorship agreements, creative pre-approval, and milestone-based payouts live in one workflow—payments release only once deliverables are approved.',
    metric: '100% deliverable-verified payout workflow',
  },
  {
    index: '04.',
    title: 'Measurable ROI, EMV & CPV Reporting',
    description:
      'Track views, clicks, conversions, and earned media value across every athlete in a single executive view and export campaign recaps in one click.',
    metric: 'Live performance tracking & CSV exports',
  },
];

const ATHLETE_CAPABILITIES_TR = [
  {
    index: '01.',
    title: 'Doğrudan Küresel ve Yerel Markalara Erişim',
    description:
      'Kişisel markanızı, kitle verilerinizi ve şeffaf paket ücretlerinizi binlerce aktif pazarlama ekibinin önüne çıkarın; sezon içi boş dönemlerinizi düzenli gelire dönüştürün.',
    metric: '4.500+ doğrulanmış marka ve ajans',
  },
  {
    index: '02.',
    title: 'Tek Tıkla Kampanya Başvurusu',
    description:
      'Branşınıza ve değerlerinize uygun açık marka ilanlarını görün, içerik fikriniz ve bütçe önerinizle aracısız başvuru gönderin.',
    metric: 'Sıfır üyelik ücreti ile ücretsiz profil',
  },
  {
    index: '03.',
    title: 'Garantili ve Zamanında Ödeme',
    description:
      'Anlaşma onaylandığında tüm teslimat ve ödeme takvimi sözleşme altına alınır. İçeriğiniz onaylandığı anda kazancınız gecikmeden hesabınıza geçer.',
    metric: 'Fatura ve ödeme takibi otomasyonu',
  },
  {
    index: '04.',
    title: 'Menajer ve Kulüp Kadro Yönetimi',
    description:
      'Temsilciler tüm sporcularının gelen tekliflerini, takvim çakışmalarını ve sözleşme yenilemelerini tek çalışma alanından yönetebilir.',
    metric: 'Çoklu sporcu portföy kontrolü',
  },
];

const ATHLETE_CAPABILITIES_EN = [
  {
    index: '01.',
    title: 'Direct Access to Global & Local Brands',
    description:
      'Showcase your personal brand, verified audience metrics, and transparent rate cards to thousands of active marketing teams throughout your season and off-season.',
    metric: '4,500+ verified brands and agencies',
  },
  {
    index: '02.',
    title: 'One-Click Campaign Applications',
    description:
      'Browse open brand briefs tailored to your sport and values, and submit your creative concept and fee proposal directly without middlemen.',
    metric: 'Free athlete profile with zero membership fees',
  },
  {
    index: '03.',
    title: 'Reliable, On-Time Payouts',
    description:
      'Every approved deal locks in clear deliverables and payout schedules. As soon as your content is approved, your earnings are settled without delay.',
    metric: 'Automated invoicing and payout tracking',
  },
  {
    index: '04.',
    title: 'Agent & Team Roster Management',
    description:
      'Representatives can manage incoming offers, schedule conflicts, and renewals for their entire athlete roster from one unified workspace.',
    metric: 'Multi-athlete portfolio control',
  },
];

interface SportShowcaseTile {
  sport: Exclude<SportCategory, 'Tümü'>;
  titleTr: string;
  titleEn: string;
  subtitleTr: string;
  subtitleEn: string;
  imageUrl?: string;
  imageAltTr: string;
  imageAltEn: string;
  imagePosition?: string;
}

const SPORT_SHOWCASE_TILES: SportShowcaseTile[] = [
  {
    sport: 'Futbol',
    titleTr: 'Futbol Sponsorluğu',
    titleEn: 'Sponsor Soccer',
    subtitleTr: 'Süper Lig, Avrupa ligleri ve milli sporcular',
    subtitleEn: 'Top leagues, clubs, and national-team players',
    imageUrl: '/src/assets/images/athlete_football_pitch_1796365977606.jpg',
    imageAltTr: 'Stadyum çim sahasında profesyonel futbol sponsorlukları',
    imageAltEn: 'Professional soccer sponsorship on stadium pitch',
    imagePosition: 'object-top',
  },
  {
    sport: 'Basketbol',
    titleTr: 'Basketbol Sponsorluğu',
    titleEn: 'Sponsor Basketball',
    subtitleTr: 'EuroLeague, parke yıldızları ve kulüpler',
    subtitleEn: 'EuroLeague stars, pro teams, and arena partners',
    imageUrl: '/src/assets/images/athlete_basketball_pro_1796365976912.jpg',
    imageAltTr: 'Profesyonel basketbol oyuncuları ve salon sponsorlukları',
    imageAltEn: 'Professional basketball athlete sponsorship',
    imagePosition: 'object-top',
  },
  {
    sport: 'Tenis',
    titleTr: 'Tenis Sponsorluğu',
    titleEn: 'Sponsor Tennis',
    subtitleTr: 'WTA, ATP tur oyuncuları ve kort aktivasyonları',
    subtitleEn: 'WTA & ATP tour players and court activations',
    imageUrl: '/src/assets/images/athlete_tennis_court_1796365975709.jpg',
    imageAltTr: 'Toprak kortta profesyonel tenis sponsorlukları',
    imageAltEn: 'Professional tennis court sponsorship',
    imagePosition: 'object-top',
  },
  {
    sport: 'Atletizm',
    titleTr: 'Atletizm ve Koşu',
    titleEn: 'Sponsor Running',
    subtitleTr: 'Maraton, pist branşları ve dayanıklılık sporları',
    subtitleEn: 'Track athletes, marathons, and endurance creators',
    imageUrl: '/src/assets/images/hero_sponsorship_stadium_1796365974524.jpg',
    imageAltTr: 'Stadyum koşu pistinde atletizm ve koşu sponsorlukları',
    imageAltEn: 'Track and running sponsorship in modern stadium',
    imagePosition: 'object-center',
  },
  {
    sport: 'Motor Sporları',
    titleTr: 'Motor Sporları',
    titleEn: 'Sponsor Motorsport',
    subtitleTr: 'GT serileri, padok VIP deneyimi ve pist yarışları',
    subtitleEn: 'GT series drivers, paddock hospitality, and racing',
    imageUrl: '/src/assets/images/athlete_motorsport_paddock_1796365978377.jpg',
    imageAltTr: 'Yarış garajı ve motor sporları pilot sponsorlukları',
    imageAltEn: 'Motorsport driver and paddock sponsorship',
    imagePosition: 'object-top',
  },
  {
    sport: 'Voleybol',
    titleTr: 'Voleybol ve Arena',
    titleEn: 'Sponsor Volleyball',
    subtitleTr: 'Salon şampiyonaları, takım ve maç günü görünürlüğü',
    subtitleEn: 'Championship indoor arenas and match-day rights',
    imageUrl: '/src/assets/images/case_study_arena_campaign_1796365978776.jpg',
    imageAltTr: 'Kapalı spor arenasında voleybol ve salon sporu sponsorlukları',
    imageAltEn: 'Indoor volleyball arena sponsorship activation',
    imagePosition: 'object-center',
  },
  {
    sport: 'Espor',
    titleTr: 'Espor ve Dijital Arenalar',
    titleEn: 'Sponsor Esports',
    subtitleTr: 'Turnuva takımları, yayıncılar ve canlı yayın entegrasyonu',
    subtitleEn: 'Pro rosters, streamers, and live broadcast drops',
    imageAltTr: 'Espor turnuva sahnesi ve dijital yayın sponsorlukları',
    imageAltEn: 'Esports arena and digital broadcast sponsorship',
  },
];

const PRICING_EN_MAP: Record<
  string,
  {
    name: string;
    audience: string;
    summary: string;
    ctaLabel: string;
    highlights: string[];
  }
> = {
  starter: {
    name: 'Starter',
    audience: 'For brands launching their first athlete deal',
    summary:
      'Explore the marketplace, inspect verified audience metrics, and launch single-athlete deals with confidence.',
    ctaLabel: 'Create Free Account',
    highlights: [
      'Search access to 40,000+ verified athlete profiles',
      'Up to 3 direct sponsorship offers per month',
      'Verified contracts & approved payout workflow (5% fee)',
      'Standard sponsorship agreement templates',
    ],
  },
  'self-service': {
    name: 'Self-Service Pro',
    audience: 'For growth teams running recurring campaigns',
    summary:
      'Publish open campaign briefs, compare incoming athlete pitches, and manage your full pipeline from one hub.',
    ctaLabel: 'Start Pro Plan',
    highlights: [
      'Unlimited open campaign briefs & applicant management',
      'Full audience demographics & authenticity checks',
      'Centralized messaging, approvals, and secure payouts',
      'Real-time ROI, EMV, and CPV campaign reporting',
    ],
  },
  'full-service': {
    name: 'Full-Service & Elite',
    audience: 'For organizations scaling sports sponsorship',
    summary:
      'Partner with a dedicated sports marketing strategist to handle sourcing, negotiation, production, and multi-athlete execution.',
    ctaLabel: 'Book a Strategy Call',
    highlights: [
      'Dedicated Senior Sports Marketing Account Director',
      'Custom rate negotiation & existing roster integration',
      'Paid media whitelisting & on-site event activations',
      'Monthly executive reporting & budget optimization',
    ],
  },
};

const COMPARISON_EN_ROWS = [
  {
    feature: 'Athlete & Team Database',
    starter: '40,000+ Profiles',
    pro: '40,000+ Profiles + Advanced Filters',
    enterprise: 'Full Access + Custom Scouting',
  },
  {
    feature: 'Open Campaign Briefs',
    starter: '1 Active Draft',
    pro: 'Unlimited Briefs',
    enterprise: 'Unlimited + Managed Curation',
  },
  {
    feature: 'Platform Service Fee',
    starter: '5%',
    pro: '2.5%',
    enterprise: '0% (Included)',
  },
  {
    feature: 'Audience Demographics & ROI Suite',
    starter: 'Core Metrics',
    pro: 'Live EMV / CPV & CSV Export',
    enterprise: 'Executive Recaps + API',
  },
  {
    feature: 'Dedicated Account Support',
    starter: 'Email Support',
    pro: 'Priority Support',
    enterprise: 'Dedicated Strategist',
  },
];

export function LandingView({
  properties,
  shortlistIds,
  onSelectProperty,
  onToggleShortlist,
  onOpenMarketplace,
  onOpenNewCampaign,
  onOpenAccount,
  onOpenBlog,
}: LandingViewProps) {
  const { lang, t, sportLabel, entityLabel, formatCount } = useLanguage();
  const prefersReducedMotion = useReducedMotion();
  const heroSectionRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress: heroScrollProgress } = useScroll({
    target: heroSectionRef,
    offset: ['start start', 'end start'],
  });
  const heroWallY = useTransform(heroScrollProgress, [0, 1], [0, 44]);
  const heroCopyY = useTransform(heroScrollProgress, [0, 1], [0, 18]);

  const [selectedSport, setSelectedSport] = useState<SportCategory>('Tümü');
  const [mechanismRole, setMechanismRole] = useState<'brands' | 'athletes'>('brands');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('annual');

  const [leadName, setLeadName] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [leadCompany, setLeadCompany] = useState('');
  const [leadBudget, setLeadBudget] = useState('$10.000 – $25.000');
  const [leadPlan, setLeadPlan] = useState('Self-Servis Pro');
  const [leadError, setLeadError] = useState<string | null>(null);
  const [leadSubmitting, setLeadSubmitting] = useState(false);
  const [leadSubmitted, setLeadSubmitted] = useState(false);

  // Build 3 balanced column pools for the smoothly animated vertical hero portrait wall
  const heroColumns = useMemo(() => {
    const withPhotos = properties.filter((p) => Boolean(p.imageUrl));
    const pool = withPhotos.length >= 6 ? withPhotos : [...withPhotos, ...properties];
    const safePool = pool.length > 0 ? pool : [];
    const pick = (indices: number[]) =>
      indices
        .map((idx) => safePool[idx % safePool.length])
        .filter((item): item is SponsorshipProperty => Boolean(item));

    return [
      { id: 'col-1', items: pick([0, 3, 1]), animationClass: 'hero-marquee-up' },
      { id: 'col-2', items: pick([1, 4, 2]), animationClass: 'hero-marquee-down' },
      { id: 'col-3', items: pick([2, 5, 0]), animationClass: 'hero-marquee-up-slow' },
    ];
  }, [properties]);

  const previewProperties = useMemo(() => {
    const filtered =
      selectedSport === 'Tümü'
        ? properties
        : properties.filter((item) => item.sport === selectedSport);
    return filtered.slice(0, 6);
  }, [properties, selectedSport]);

  const capabilities =
    mechanismRole === 'brands'
      ? lang === 'tr'
        ? BRAND_CAPABILITIES_TR
        : BRAND_CAPABILITIES_EN
      : lang === 'tr'
        ? ATHLETE_CAPABILITIES_TR
        : ATHLETE_CAPABILITIES_EN;

  const comparisonRows = lang === 'tr' ? PLAN_COMPARISON_ROWS : COMPARISON_EN_ROWS;

  const handlePlanSelect = (planName: string) => {
    setLeadPlan(planName);
    setLeadSubmitted(false);
    const contactEl = document.getElementById('iletisim');
    if (contactEl) {
      contactEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleLeadSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (leadName.trim().length < 2) {
      setLeadError(
        t('Lütfen ad ve soyadınızı girin.', 'Please enter your full name.')
      );
      return;
    }
    if (!emailPattern.test(leadEmail.trim())) {
      setLeadError(
        t(
          'Lütfen geçerli bir kurumsal e-posta adresi girin.',
          'Please enter a valid work email address.'
        )
      );
      return;
    }
    if (leadCompany.trim().length < 2) {
      setLeadError(
        t(
          'Lütfen marka veya kurum adınızı belirtin.',
          'Please enter your brand or organization name.'
        )
      );
      return;
    }

    setLeadError(null);
    setLeadSubmitting(true);
    try {
      await createFirestoreConsultationLead({
        name: leadName,
        email: leadEmail,
        company: leadCompany,
        plan: leadPlan,
        budgetRange: leadBudget,
      });
      setLeadSubmitted(true);
    } catch {
      setLeadError(
        t(
          'Talep gönderilirken bir hata oluştu. Lütfen tekrar deneyin veya hi@sponsorship.com.tr adresine yazın.',
          'Something went wrong while submitting. Please try again or email hi@sponsorship.com.tr.'
        )
      );
    } finally {
      setLeadSubmitting(false);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <main id="top" className="overflow-x-clip">
        <ScrollProgressBar />

        {/* 1. SOFT OCEAN-TEAL HERO WITH ANIMATED 3-COLUMN ATHLETE MASONRY */}
        <section
          ref={heroSectionRef}
          className="hero-ocean-surface relative overflow-hidden border-b border-white/10 text-white"
        >
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.07]"
            viewBox="0 0 1440 760"
            fill="none"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
          >
            <path d="M-120 760L520 -40" stroke="white" strokeWidth="1.5" />
            <path d="M120 760L760 -40" stroke="white" strokeWidth="1.5" />
            <path d="M360 760L1000 -40" stroke="white" strokeWidth="1.5" />
            <path d="M600 760L1240 -40" stroke="white" strokeWidth="1.5" />
            <path d="M840 760L1480 -40" stroke="white" strokeWidth="1.5" />
            <path d="M1080 760L1720 -40" stroke="white" strokeWidth="1.5" />
          </svg>

          <div className="relative mx-auto max-w-[1240px] px-6 pt-12 pb-12 lg:pt-16 lg:pb-14">
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
              <motion.div
                style={prefersReducedMotion ? undefined : { y: heroCopyY }}
                className="lg:col-span-6"
              >
                <motion.p
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.48, ease: ATHLETIC_EASE }}
                  className="text-xs font-medium tracking-wide text-[#92E443]"
                >
                  {t(
                    'Sporcu, Kulüp ve Etkinlik Sponsorluk Pazaryeri',
                    'Athlete, Team & Sports Event Sponsorship Marketplace'
                  )}
                </motion.p>
                <motion.h1
                  initial={{ opacity: 0, y: 22 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.62, delay: 0.08, ease: ATHLETIC_EASE }}
                  className="mt-4 font-display text-[clamp(2.35rem,4.3vw,3.75rem)] font-extrabold leading-[1.06] tracking-tight text-white"
                >
                  {lang === 'tr' ? (
                    <>
                      Sporun Gücünü{' '}
                      <span className="text-[#8BE234]">Ölçülebilir Marka Büyümesine</span>{' '}
                      Dönüştürün.
                    </>
                  ) : (
                    <>
                      Turn the Power of Sport Into{' '}
                      <span className="text-[#8BE234]">Measurable Brand Growth.</span>
                    </>
                  )}
                </motion.h1>
                <motion.p
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.58, delay: 0.16, ease: ATHLETIC_EASE }}
                  className="mt-6 max-w-xl text-base leading-relaxed text-[#C7DFE4]"
                >
                  {t(
                    '40.000’den fazla doğrulanmış sporcu, içerik üreticisi ve kulüple doğrudan bağlantı kurun — eşleştirme, açık kampanya ilanları, sözleşme ve raporlama tek platformda. Geleneksel ajans maliyeti olmadan daha yüksek etki.',
                    'Connect directly with 40,000+ verified athletes, sports creators, and clubs — matching, open campaign briefs, contracts, and reporting in one platform. Stronger results without traditional agency overhead.'
                  )}
                </motion.p>

                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.55, delay: 0.24, ease: ATHLETIC_EASE }}
                  className="mt-9 flex flex-wrap items-center gap-4"
                >
                  <motion.button
                    type="button"
                    whileHover={{ y: -2, scale: 1.015 }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ duration: 0.16, ease: ATHLETIC_EASE }}
                    onClick={() => onOpenMarketplace('Tümü')}
                    className="cta-luminous inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold text-white transition-shadow whitespace-nowrap shrink-0"
                  >
                    {t('Sporcuları Keşfet', 'Explore Our Network')}
                    <ArrowRight className="h-4 w-4" />
                  </motion.button>
                  <motion.button
                    type="button"
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ duration: 0.16, ease: ATHLETIC_EASE }}
                    onClick={onOpenAccount}
                    className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/8 px-7 py-3.5 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/15 whitespace-nowrap shrink-0"
                  >
                    {t('Marka veya Sporcu Kaydı', 'Brand or Athlete Sign Up')}
                  </motion.button>
                </motion.div>
              </motion.div>

              {/* Right: Animated 3-Column Vertical Portrait Wall (Pauses on Hover + Subtle Scroll Depth) */}
              <motion.div
                initial={{ opacity: 0, scale: 0.97, y: 16 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.72, delay: 0.14, ease: ATHLETIC_EASE }}
                style={prefersReducedMotion ? undefined : { y: heroWallY }}
                className="relative lg:col-span-6"
              >
                <div className="hero-marquee-stage relative h-[430px] overflow-hidden sm:h-[490px]">
                  <div
                    className="pointer-events-none absolute inset-x-0 top-0 z-10 h-16 bg-gradient-to-b from-[#093C46] via-[#093C46]/70 to-transparent"
                    aria-hidden="true"
                  />
                  <div
                    className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-20 bg-gradient-to-t from-[#08353F] via-[#08353F]/80 to-transparent"
                    aria-hidden="true"
                  />

                  <div className="grid h-full grid-cols-3 gap-3.5 sm:gap-4">
                    {heroColumns.map((col, colIndex) => (
                      <div
                        key={col.id}
                        className={`overflow-hidden ${colIndex === 1 ? 'pt-5' : ''}`}
                      >
                        <div className={`hero-marquee-track flex flex-col ${col.animationClass}`}>
                          {[0, 1].map((dupIndex) => (
                            <div
                              key={dupIndex}
                              aria-hidden={dupIndex === 1}
                              className="flex flex-col gap-3.5 pb-3.5 sm:gap-4 sm:pb-4"
                            >
                              {col.items.map((item, itemIndex) => (
                                <button
                                  key={`${col.id}-${dupIndex}-${item.id}-${itemIndex}`}
                                  type="button"
                                  tabIndex={dupIndex === 1 ? -1 : 0}
                                  onClick={() => onSelectProperty(item)}
                                  className="group relative block w-full overflow-hidden rounded-2xl border border-white/15 bg-[#0A3A44] text-left shadow-[0_18px_38px_-14px_rgba(3,20,25,0.65)] transition-transform duration-300 hover:scale-[1.02]"
                                >
                                  <div className="aspect-[3/4] w-full overflow-hidden">
                                    <img
                                      src={item.imageUrl}
                                      alt={item.imageAlt}
                                      referrerPolicy="no-referrer"
                                      className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                                    />
                                  </div>
                                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#041D24]/92 via-[#041D24]/40 to-transparent p-3">
                                    <p className="truncate text-xs font-semibold text-white">
                                      {item.name}
                                    </p>
                                    <p className="truncate text-[11px] text-[#B8D7DE]">
                                      {sportLabel(item.sport)} · {formatCount(item.totalFollowers)}
                                    </p>
                                  </div>
                                </button>
                              ))}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            </div>

            <div className="mt-10 grid grid-cols-2 gap-6 border-t border-white/12 pt-8 lg:grid-cols-4">
              <ScrollReveal delay={0.04} y={16} duration={0.5}>
                <p className="font-mono text-2xl font-semibold text-white tabular-nums sm:text-3xl">
                  <AnimatedMetricValue
                    target={40000}
                    format={(val) =>
                      `${Math.round(val).toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-US')}+`
                    }
                  />
                </p>
                <p className="mt-1 text-xs text-[#A8C8D0]">
                  {t(
                    'Doğrulanmış sporcu, kulüp ve organizasyon',
                    'Verified athletes, teams, and organizations'
                  )}
                </p>
              </ScrollReveal>
              <ScrollReveal delay={0.1} y={16} duration={0.5}>
                <p className="font-mono text-2xl font-semibold text-white tabular-nums sm:text-3xl">
                  <AnimatedMetricValue target={150} format={(val) => `${Math.round(val)}+`} />
                </p>
                <p className="mt-1 text-xs text-[#A8C8D0]">
                  {t(
                    'Olimpik, profesyonel ve espor branşı',
                    'Olympic, professional, and esports disciplines'
                  )}
                </p>
              </ScrollReveal>
              <ScrollReveal delay={0.16} y={16} duration={0.5}>
                <p className="font-mono text-2xl font-semibold text-white tabular-nums sm:text-3xl">
                  <AnimatedMetricValue
                    target={42}
                    format={(val) =>
                      lang === 'tr' ? `${Math.round(val)} Ülke` : `${Math.round(val)} Countries`
                    }
                  />
                </p>
                <p className="mt-1 text-xs text-[#A8C8D0]">
                  {t(
                    'Yerel ve küresel kampanya kapsama ağı',
                    'Local and international campaign coverage'
                  )}
                </p>
              </ScrollReveal>
              <ScrollReveal delay={0.22} y={16} duration={0.5}>
                <p className="font-mono text-2xl font-semibold text-[#8BE234] tabular-nums sm:text-3xl">
                  <AnimatedMetricValue
                    target={3.8}
                    format={(val) =>
                      lang === 'tr'
                        ? `%${val.toFixed(1).replace('.', ',')}`
                        : `${val.toFixed(1)}%`
                    }
                  />
                </p>
                <p className="mt-1 text-xs text-[#A8C8D0]">
                  {t(
                    'Platform geneli ortalama organik etkileşim',
                    'Platform-wide average organic engagement'
                  )}
                </p>
              </ScrollReveal>
            </div>
          </div>
        </section>

        {/* 2. VISUAL SPORT SPONSORSHIP CATEGORY GRID */}
        <section className="border-b border-[#DAE6E9] bg-white py-16 sm:py-20">
          <div className="mx-auto max-w-[1240px] px-6">
            <ScrollReveal className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold text-[#137A5E]">
                  {t('Branşa Göre Keşif', 'Browse by Sport')}
                </p>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#072B33] sm:text-4xl">
                  {t(
                    'Hedef kitlenizin tutkulu olduğu spora sponsor olun',
                    'Sponsor the sports your audience loves most'
                  )}
                </h2>
              </div>
              <p className="max-w-sm text-sm leading-relaxed text-[#46626A]">
                {t(
                  'İlgilendiğiniz branşa tıklayarak o alandaki doğrulanmış sporcu, kulüp ve etkinlikleri anında filtreleyin.',
                  'Select any sport to immediately filter verified athletes, clubs, and events in the marketplace.'
                )}
              </p>
            </ScrollReveal>

            <div className="mt-9 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {SPORT_SHOWCASE_TILES.map((tile, tileIdx) => {
                const count = properties.filter((p) => p.sport === tile.sport).length;
                return (
                  <motion.button
                    key={tile.sport}
                    type="button"
                    initial={{ opacity: 0, y: 28, scale: 0.96 }}
                    whileInView={{ opacity: 1, y: 0, scale: 1 }}
                    viewport={{ once: true, amount: 0.14 }}
                    transition={{
                      duration: 0.56,
                      delay: tileIdx * 0.055,
                      ease: ATHLETIC_EASE,
                    }}
                    whileHover={{ y: -5 }}
                    whileTap={{ scale: 0.985 }}
                    onClick={() => onOpenMarketplace(tile.sport)}
                    className="group relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-[#07333D] text-left shadow-[0_14px_30px_-16px_rgba(6,45,54,0.38)] transition-shadow duration-300 hover:shadow-[0_22px_40px_-14px_rgba(6,45,54,0.5)]"
                  >
                  {tile.imageUrl ? (
                    <img
                      src={tile.imageUrl}
                      alt={lang === 'tr' ? tile.imageAltTr : tile.imageAltEn}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      className={`h-full w-full object-cover ${tile.imagePosition ?? 'object-center'} transition-transform duration-500 ease-out group-hover:scale-[1.06]`}
                    />
                  ) : (
                    <div className="hero-ocean-surface relative h-full w-full overflow-hidden">
                      <svg
                        className="h-full w-full opacity-45 transition-transform duration-500 ease-out group-hover:scale-105"
                        viewBox="0 0 400 250"
                        fill="none"
                        preserveAspectRatio="xMidYMid slice"
                        aria-hidden="true"
                      >
                        <circle
                          cx="295"
                          cy="78"
                          r="84"
                          stroke="#74CC1C"
                          strokeOpacity="0.4"
                          strokeWidth="1.2"
                        />
                        <circle
                          cx="295"
                          cy="78"
                          r="46"
                          stroke="#8BE234"
                          strokeOpacity="0.45"
                          strokeWidth="1.2"
                          strokeDasharray="5 5"
                        />
                        <path
                          d="M-20 185L160 15"
                          stroke="white"
                          strokeOpacity="0.22"
                          strokeWidth="1.2"
                        />
                        <path
                          d="M40 265L255 50"
                          stroke="white"
                          strokeOpacity="0.16"
                          strokeWidth="1.2"
                        />
                        <path
                          d="M125 270L360 35"
                          stroke="#74CC1C"
                          strokeOpacity="0.25"
                          strokeWidth="1.2"
                        />
                        <rect
                          x="28"
                          y="28"
                          width="128"
                          height="72"
                          rx="10"
                          stroke="white"
                          strokeOpacity="0.24"
                          strokeWidth="1.2"
                        />
                        <line
                          x1="48"
                          y1="64"
                          x2="136"
                          y2="64"
                          stroke="#8BE234"
                          strokeOpacity="0.5"
                          strokeWidth="1.5"
                        />
                      </svg>
                    </div>
                  )}

                  <div
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#04303B]/95 via-[#073E4B]/48 to-[#062E38]/12 transition-opacity duration-300 group-hover:from-[#042A34]/95"
                    aria-hidden="true"
                  />

                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4 sm:p-5">
                    <div className="min-w-0">
                      <p className="font-display text-base font-bold tracking-tight text-white sm:text-lg">
                        {lang === 'tr' ? tile.titleTr : tile.titleEn}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-[#C4DFE5]">
                        {count > 0
                          ? t(`${count} aktif profil · `, `${count} active profiles · `)
                          : ''}
                        {lang === 'tr' ? tile.subtitleTr : tile.subtitleEn}
                      </p>
                    </div>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-[#8BE234] opacity-80 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
                  </div>
                  </motion.button>
                );
              })}

              <motion.button
                type="button"
                initial={{ opacity: 0, y: 28, scale: 0.96 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, amount: 0.14 }}
                transition={{
                  duration: 0.56,
                  delay: SPORT_SHOWCASE_TILES.length * 0.055,
                  ease: ATHLETIC_EASE,
                }}
                whileHover={{ y: -5 }}
                whileTap={{ scale: 0.985 }}
                onClick={() => onOpenMarketplace('Tümü')}
                className="hero-ocean-surface group relative flex aspect-[16/10] w-full flex-col justify-between overflow-hidden rounded-2xl border border-[#0E5663] p-5 text-left text-white shadow-[0_14px_30px_-16px_rgba(6,45,54,0.38)] transition-shadow duration-300 hover:shadow-[0_22px_40px_-14px_rgba(6,45,54,0.5)]"
              >
              <svg
                className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.12]"
                viewBox="0 0 400 250"
                fill="none"
                preserveAspectRatio="xMidYMid slice"
                aria-hidden="true"
              >
                <path d="M40 260L260 -20" stroke="white" strokeWidth="1.5" />
                <path d="M140 260L360 -20" stroke="white" strokeWidth="1.5" />
                <path d="M240 260L460 -20" stroke="white" strokeWidth="1.5" />
              </svg>

              <div className="relative z-10 flex items-center justify-between">
                <span className="font-mono text-xs font-medium text-[#8BE234] tabular-nums">
                  {t('150+ Branş', '150+ Sports')}
                </span>
                <ArrowUpRight className="h-5 w-5 text-[#8BE234] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>

              <div className="relative z-10">
                <p className="font-display text-base font-bold tracking-tight text-white sm:text-lg">
                  {t('Tüm Branşları Keşfet', 'Explore All Sports')}
                </p>
                <p className="mt-0.5 text-xs text-[#C4DFE5]">
                  {t(
                    'Pazaryerindeki tüm doğrulanmış profilleri inceleyin',
                    'Browse every verified profile in the marketplace'
                  )}
                </p>
              </div>
              </motion.button>
            </div>
          </div>
        </section>

        {/* 3. FEATURED MARKETPLACE PREVIEW */}
        <section className="border-b border-[#DAE6E9] bg-[#F3F8F9] py-20">
          <div className="mx-auto max-w-[1240px] px-6">
            <ScrollReveal className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold text-[#137A5E]">
                  {t('Canlı Pazaryeri Önizlemesi', 'Live Marketplace Preview')}
                </p>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#072B33] sm:text-4xl">
                  {t(
                    'Şeffaf verilerle doğru sponsorluk ortağını seçin',
                    'Choose the right sponsorship partner with transparent data'
                  )}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#46626A]">
                  {t(
                    'Her profilde doğrulanmış erişim, etkileşim oranı ve başlangıç paket ücretleri açıkça listelenir. Detayları incelemek veya teklif göndermek için bir profile tıklayın.',
                    'Every profile lists verified reach, engagement rates, and starting package fees upfront. Click any profile to review demographics or send an offer.'
                  )}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onOpenMarketplace(selectedSport)}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#072B33] underline decoration-[#74CC1C] decoration-2 underline-offset-4 hover:text-[#137A5E] whitespace-nowrap shrink-0"
              >
                {t(
                  `Tüm Pazaryerini Aç (${properties.length} Profil)`,
                  `Open Full Marketplace (${properties.length} Profiles)`
                )}
                <ArrowUpRight className="h-4 w-4" />
              </button>
            </ScrollReveal>

            <ScrollReveal delay={0.08} y={18}>
              <div
                role="tablist"
                aria-label={t('Spor branşı filtresi', 'Sport category filter')}
                className="mt-8 flex items-center gap-2 overflow-x-auto pb-2"
              >
                {SPORT_CATEGORIES.map((sport) => {
                  const active = selectedSport === sport;
                  return (
                    <button
                      key={sport}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedSport(sport)}
                      className={`relative rounded-full px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'text-white'
                          : 'border border-[#DAE6E9] bg-white text-[#46626A] hover:border-[#07343E]/40 hover:text-[#072B33]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="landing-sport-tab"
                          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                          className="absolute inset-0 rounded-full bg-[#07343E]"
                        />
                      )}
                      <span className="relative z-10">{sportLabel(sport)}</span>
                    </button>
                  );
                })}
              </div>
            </ScrollReveal>

            {previewProperties.length === 0 ? (
              <div className="soft-card mt-8 rounded-2xl border border-[#DAE6E9] bg-white p-10 text-center">
                <p className="text-sm font-medium text-[#072B33]">
                  {t(
                    'Bu branşta öne çıkan profil bulunamadı.',
                    'No featured profiles found in this sport.'
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => setSelectedSport('Tümü')}
                  className="mt-4 rounded-full bg-[#07343E] px-5 py-2 text-xs font-medium text-white"
                >
                  {t('Tüm Branşları Göster', 'Show All Sports')}
                </button>
              </div>
            ) : (
              <AnimatePresence mode="wait">
                <motion.div
                  key={selectedSport}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.28, ease: ATHLETIC_EASE }}
                  className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
                >
                  {previewProperties.map((property, cardIdx) => {
                    const isSaved = shortlistIds.includes(property.id);
                    return (
                      <motion.article
                        key={property.id}
                        initial={{ opacity: 0, y: 26 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.12 }}
                        transition={{
                          duration: 0.52,
                          delay: cardIdx * 0.06,
                          ease: ATHLETIC_EASE,
                        }}
                        whileHover={{ y: -4 }}
                        className="soft-card group flex flex-col overflow-hidden rounded-2xl border border-[#DAE6E9] bg-white transition-colors hover:border-[#137A5E]/45"
                      >
                    <button
                      type="button"
                      onClick={() => onSelectProperty(property)}
                      className="block w-full text-left focus-visible:outline-none"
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
                            <h3 className="mt-1 font-display text-lg font-semibold text-[#072B33] group-hover:text-[#137A5E] transition-colors">
                              {property.name}
                            </h3>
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
                      </div>

                      <div className="mt-5 grid grid-cols-3 gap-2 border-t border-[#E6EFF1] pt-4">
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
                            {lang === 'tr'
                              ? `%${property.engagementRate.toFixed(1).replace('.', ',')}`
                              : `${property.engagementRate.toFixed(1)}%`}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-[11px] text-[#647F87]">{t('Başlangıç', 'Starting')}</p>
                          <p className="mt-0.5 font-mono text-sm font-semibold text-[#072B33] tabular-nums">
                            {formatCurrencyUsd(property.startingBudgetUsd)}
                          </p>
                        </div>
                      </div>
                    </div>
                      </motion.article>
                    );
                  })}
                </motion.div>
              </AnimatePresence>
            )}
          </div>
        </section>

        {/* 4. MECHANISM / CAPABILITIES */}
        <section id="nasil-calisir" className="border-b border-[#DAE6E9] bg-white py-20">
          <div className="mx-auto max-w-[1240px] px-6">
            <ScrollReveal className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold text-[#137A5E]">
                  {t('Nasıl Çalışır?', 'How It Works')}
                </p>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#072B33] sm:text-4xl">
                  {t(
                    'Aracısız, şeffaf ve uçtan uca sponsorluk yönetimi',
                    'Direct, transparent, end-to-end sponsorship management'
                  )}
                </h2>
              </div>

              <div className="inline-flex rounded-full bg-[#EAF2F4] p-1 self-start md:self-auto">
                <button
                  type="button"
                  onClick={() => setMechanismRole('brands')}
                  className={`relative rounded-full px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    mechanismRole === 'brands'
                      ? 'text-white'
                      : 'text-[#46626A] hover:text-[#072B33]'
                  }`}
                >
                  {mechanismRole === 'brands' && (
                    <motion.span
                      layoutId="mechanism-role-tab"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-full bg-[#07343E]"
                    />
                  )}
                  <span className="relative z-10">
                    {t('Markalar ve Ajanslar İçin', 'For Brands & Agencies')}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setMechanismRole('athletes')}
                  className={`relative rounded-full px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    mechanismRole === 'athletes'
                      ? 'text-white'
                      : 'text-[#46626A] hover:text-[#072B33]'
                  }`}
                >
                  {mechanismRole === 'athletes' && (
                    <motion.span
                      layoutId="mechanism-role-tab"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-full bg-[#07343E]"
                    />
                  )}
                  <span className="relative z-10">
                    {t('Sporcular ve Menajerler İçin', 'For Athletes & Agents')}
                  </span>
                </button>
              </div>
            </ScrollReveal>

            <AnimatePresence mode="wait">
              <motion.div
                key={mechanismRole}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.28, ease: ATHLETIC_EASE }}
                className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-12"
              >
                {capabilities.map((cap, idx) => {
                  const wide = idx === 0 || idx === 3;
                  return (
                    <motion.div
                      key={cap.title}
                      initial={{ opacity: 0, y: 26 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.14 }}
                      transition={{
                        duration: 0.54,
                        delay: idx * 0.07,
                        ease: ATHLETIC_EASE,
                      }}
                      whileHover={{ y: -3 }}
                      className={`flex flex-col justify-between rounded-2xl border border-[#DAE6E9] p-7 transition-colors hover:border-[#137A5E]/40 sm:p-8 ${
                        wide ? 'lg:col-span-7 bg-[#F3F8F9]' : 'lg:col-span-5 bg-white soft-card'
                      }`}
                    >
                      <div>
                        <p className="font-mono text-xs font-semibold text-[#137A5E]">
                          {cap.index}
                        </p>
                        <h3 className="mt-3 font-display text-xl font-semibold tracking-tight text-[#072B33]">
                          {cap.title}
                        </h3>
                        <p className="mt-3 text-sm leading-relaxed text-[#46626A]">
                          {cap.description}
                        </p>
                      </div>

                      <p className="mt-8 border-t border-[#DAE6E9] pt-4 text-xs font-semibold text-[#072B33]">
                        {cap.metric}
                      </p>
                    </motion.div>
                  );
                })}
              </motion.div>
            </AnimatePresence>

          <ScrollReveal
            delay={0.1}
            y={18}
            className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[#E6EFF1] pt-7"
          >
            <p className="text-sm text-[#46626A]">
              {mechanismRole === 'brands'
                ? t(
                    'Marka hesabınızla ilk kampanya ilanınızı birkaç dakikada yayına alın.',
                    'Launch your first open brand campaign brief in just a few minutes.'
                  )
                : t(
                    'Sporcu, menajer veya kulüp profilinizi ücretsiz oluşturup doğrulama sürecini başlatın.',
                    'Create your free athlete, agent, or club profile and begin verification today.'
                  )}
            </p>
            <button
              type="button"
              onClick={mechanismRole === 'brands' ? onOpenNewCampaign : onOpenAccount}
              className="inline-flex items-center gap-2 rounded-full bg-[#07343E] px-6 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#137A5E] whitespace-nowrap shrink-0"
            >
              {mechanismRole === 'brands'
                ? t('Marka Kampanyası Yayınla', 'Post a Brand Campaign')
                : t('Ücretsiz Sporcu / Menajer Kaydı', 'Free Athlete / Agent Sign Up')}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </ScrollReveal>
        </div>
      </section>

      {/* 5. PROOF OF IMPACT / CASE STUDIES */}
      <section id="vaka-calismalari" className="border-b border-[#DAE6E9] bg-[#F3F8F9] py-20">
        <div className="mx-auto max-w-[1240px] px-6">
          <ScrollReveal className="max-w-2xl">
            <p className="text-xs font-semibold text-[#137A5E]">
              {t('Doğrulanmış Sonuçlar', 'Verified Impact')}
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#072B33] sm:text-4xl">
              {t(
                'Ölçülebilir büyüme üreten sponsorluk kampanyaları',
                'Sponsorship campaigns engineered for measurable growth'
              )}
            </h2>
          </ScrollReveal>

          <div className="mt-12 space-y-10">
            {CASE_STUDIES.map((study, index) => (
              <motion.article
                key={study.id}
                initial={{ opacity: 0, y: 28, x: index % 2 === 0 ? -24 : 24 }}
                whileInView={{ opacity: 1, y: 0, x: 0 }}
                viewport={{ once: true, amount: 0.14 }}
                transition={{ duration: 0.64, ease: ATHLETIC_EASE }}
                className="soft-card grid grid-cols-1 items-stretch overflow-hidden rounded-2xl border border-[#DAE6E9] bg-white lg:grid-cols-12"
              >
                <div className={`lg:col-span-5 ${index % 2 === 1 ? 'lg:order-2' : ''}`}>
                  <EditorialMedia
                    imageUrl={study.imageUrl}
                    alt={study.imageAlt}
                    title={study.brand}
                    subtitle={study.sector}
                    accentTone={index % 2 === 0 ? 'emerald' : 'slate'}
                    className="h-full min-h-[260px] w-full"
                  />
                </div>

                <div className="flex flex-col justify-between p-7 sm:p-10 lg:col-span-7">
                  <div>
                    <p className="text-xs text-[#647F87]">
                      {study.brand} · {study.sector} · {study.timeframe}
                    </p>
                    <h3 className="mt-3 font-display text-2xl font-bold tracking-tight text-[#072B33]">
                      {study.title}
                    </h3>
                    <p className="mt-4 text-sm leading-relaxed text-[#46626A]">
                      {study.summary}
                    </p>

                    <div className="mt-7 grid grid-cols-2 gap-6 border-y border-[#E6EFF1] py-5">
                      <div>
                        <p className="font-mono text-2xl font-semibold text-[#137A5E] tabular-nums sm:text-3xl">
                          {study.primaryMetricValue}
                        </p>
                        <p className="mt-1 text-xs text-[#647F87]">
                          {study.primaryMetricLabel}
                        </p>
                      </div>
                      <div>
                        <p className="font-mono text-2xl font-semibold text-[#072B33] tabular-nums sm:text-3xl">
                          {study.secondaryMetricValue}
                        </p>
                        <p className="mt-1 text-xs text-[#647F87]">
                          {study.secondaryMetricLabel}
                        </p>
                      </div>
                    </div>
                  </div>

                  <blockquote className="mt-6">
                    <p className="text-sm italic leading-relaxed text-[#072B33]">
                      “{study.quote}”
                    </p>
                    <footer className="mt-3 text-xs text-[#647F87]">
                      {study.quoteAuthor ? (
                        <>
                          <span className="font-semibold text-[#072B33]">{study.quoteAuthor}</span> ·{' '}
                          {study.quoteRole}
                        </>
                      ) : (
                        <span className="font-semibold text-[#072B33]">{study.quoteRole}</span>
                      )}
                    </footer>
                  </blockquote>
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      {/* 6. PRICING & COMPARISON MATRIX */}
      <section id="planlar" className="border-b border-[#DAE6E9] bg-white py-20">
        <div className="mx-auto max-w-[1240px] px-6">
          <ScrollReveal className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-[#137A5E]">
                {t('Şeffaf Planlar', 'Transparent Pricing')}
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#072B33] sm:text-4xl">
                {t(
                  'Self-servis hızından tam yönetilen programa kadar',
                  'From self-service speed to fully managed programs'
                )}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#46626A]">
                {t(
                  'Sporcular ve menajerler için Sponsorship tamamen ücretsizdir. Markalar kampanya ölçeğine göre aşağıdaki planlardan birini seçebilir.',
                  'Sponsorship is completely free for athletes and agents. Brands can choose the plan that matches their campaign scale.'
                )}
              </p>
            </div>

            <div className="inline-flex rounded-full bg-[#EAF2F4] p-1 self-start md:self-auto">
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                className={`relative rounded-full px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  billingCycle === 'monthly'
                    ? 'text-white'
                    : 'text-[#46626A] hover:text-[#072B33]'
                }`}
              >
                {billingCycle === 'monthly' && (
                  <motion.span
                    layoutId="billing-cycle-tab"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-full bg-[#07343E]"
                  />
                )}
                <span className="relative z-10">
                  {t('Aylık Faturalandırma', 'Monthly Billing')}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('annual')}
                className={`relative rounded-full px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  billingCycle === 'annual'
                    ? 'text-white'
                    : 'text-[#46626A] hover:text-[#072B33]'
                }`}
              >
                {billingCycle === 'annual' && (
                  <motion.span
                    layoutId="billing-cycle-tab"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-full bg-[#07343E]"
                  />
                )}
                <span className="relative z-10">
                  {t('Yıllık (%20 İndirim)', 'Annual (Save 20%)')}
                </span>
              </button>
            </div>
          </ScrollReveal>

          <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {PRICING_TIERS.map((tier, tierIdx) => {
              const price =
                billingCycle === 'annual' ? tier.annualMonthlyUsd : tier.monthlyUsd;
              const enTier = PRICING_EN_MAP[tier.id];
              const name = lang === 'tr' ? tier.name : enTier?.name ?? tier.name;
              const audience =
                lang === 'tr' ? tier.audience : enTier?.audience ?? tier.audience;
              const summary = lang === 'tr' ? tier.summary : enTier?.summary ?? tier.summary;
              const ctaLabel =
                lang === 'tr' ? tier.ctaLabel : enTier?.ctaLabel ?? tier.ctaLabel;
              const highlights =
                lang === 'tr' ? tier.highlights : enTier?.highlights ?? tier.highlights;

              return (
                <motion.div
                  key={tier.id}
                  initial={{ opacity: 0, y: 30, scale: tier.highlighted ? 0.97 : 0.99 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, amount: 0.14 }}
                  transition={{
                    duration: 0.56,
                    delay: tierIdx * 0.08,
                    ease: ATHLETIC_EASE,
                  }}
                  whileHover={{ y: -4 }}
                  className={`flex flex-col justify-between rounded-2xl border p-7 ${
                    tier.highlighted
                      ? 'hero-ocean-surface border-[#0C4B57] text-white shadow-[0_20px_44px_-18px_rgba(6,45,54,0.45)]'
                      : 'soft-card border-[#DAE6E9] bg-white text-[#072B33]'
                  }`}
                >
                  <div>
                    <p
                      className={`text-xs font-semibold ${
                        tier.highlighted ? 'text-[#8BE234]' : 'text-[#137A5E]'
                      }`}
                    >
                      {audience}
                    </p>
                    <h3 className="mt-2 font-display text-2xl font-bold tracking-tight">
                      {name}
                    </h3>
                    <div className="mt-5 flex items-baseline gap-1.5">
                      <motion.span
                        key={`${tier.id}-${billingCycle}`}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.25, ease: ATHLETIC_EASE }}
                        className="font-mono text-4xl font-semibold tabular-nums"
                      >
                        {price === 0 ? '$0' : formatCurrencyUsd(price)}
                      </motion.span>
                      <span
                        className={`text-xs ${
                          tier.highlighted ? 'text-[#B8D7DE]' : 'text-[#647F87]'
                        }`}
                      >
                        {t('/ ay', '/ mo')}{' '}
                        {price > 0 && billingCycle === 'annual'
                          ? t('(yıllık ödeme)', '(billed annually)')
                          : ''}
                      </span>
                    </div>
                    <p
                      className={`mt-4 text-sm leading-relaxed ${
                        tier.highlighted ? 'text-[#CEE3E8]' : 'text-[#46626A]'
                      }`}
                    >
                      {summary}
                    </p>

                    <ul
                      className={`mt-6 space-y-3 border-t pt-6 text-sm ${
                        tier.highlighted
                          ? 'border-white/15 text-white/90'
                          : 'border-[#E6EFF1] text-[#46626A]'
                      }`}
                    >
                      {highlights.map((line) => (
                        <li key={line} className="flex items-start gap-2.5">
                          <Check
                            className={`mt-0.5 h-4 w-4 shrink-0 ${
                              tier.highlighted ? 'text-[#8BE234]' : 'text-[#137A5E]'
                            }`}
                          />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => handlePlanSelect(tier.name)}
                    className={`mt-8 inline-flex w-full items-center justify-center rounded-full px-5 py-3 text-sm font-semibold transition-all ${
                      tier.highlighted
                        ? 'cta-luminous text-white'
                        : 'border border-[#DAE6E9] bg-[#F3F8F9] text-[#072B33] hover:bg-[#07343E] hover:text-white'
                    }`}
                  >
                    {ctaLabel}
                  </button>
                </motion.div>
              );
            })}
          </div>

          <ScrollReveal
            delay={0.08}
            y={24}
            className="soft-card mt-14 overflow-x-auto rounded-2xl border border-[#DAE6E9]"
          >
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#DAE6E9] bg-[#F3F8F9] text-xs font-semibold text-[#647F87]">
                  <th className="px-5 py-3.5">{t('Özellik ve Kapsam', 'Feature & Scope')}</th>
                  <th className="px-5 py-3.5">{t('Başlangıç', 'Starter')}</th>
                  <th className="px-5 py-3.5 text-[#072B33]">
                    {t('Self-Servis Pro', 'Self-Service Pro')}
                  </th>
                  <th className="px-5 py-3.5">
                    {t('Tam Hizmet & Elite', 'Full-Service & Elite')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6EFF1] bg-white">
                {comparisonRows.map((row) => (
                  <tr key={row.feature} className="hover:bg-[#F3F8F9]/70">
                    <td className="px-5 py-3.5 font-medium text-[#072B33]">{row.feature}</td>
                    <td className="px-5 py-3.5 text-[#46626A]">{row.starter}</td>
                    <td className="px-5 py-3.5 font-semibold text-[#072B33]">{row.pro}</td>
                    <td className="px-5 py-3.5 text-[#46626A]">{row.enterprise}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ScrollReveal>
        </div>
      </section>

      {/* 6.5 EDITORIAL BLOG & GUIDES PREVIEW */}
      <section id="blog" className="border-b border-[#DCE8EB] bg-[#F8FBFC] py-20">
        <div className="mx-auto max-w-[1240px] px-6">
          <ScrollReveal className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold text-[#137A5E]">
                {t('Blog ve Rehberler', 'Blog & Insights')}
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#072B33] sm:text-4xl">
                {t(
                  'Spor sponsorluğunda güncel strateji ve analizler',
                  'Latest playbooks & insights in sports sponsorship'
                )}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onOpenBlog()}
              className="inline-flex items-center gap-2 rounded-full border border-[#CBE0E5] bg-white px-5 py-2.5 text-xs font-semibold text-[#072B33] transition-colors hover:border-[#0B5A68] hover:text-[#0B5A68]"
            >
              {t('Tüm Blog Yazılarını Gör', 'View All Articles')}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </ScrollReveal>

          <div className="mt-10 grid grid-cols-1 gap-7 md:grid-cols-3">
            {BLOG_POSTS.slice(0, 3).map((post, postIdx) => {
              const cat = BLOG_CATEGORIES.find((c) => c.id === post.category);
              const catLabel = cat
                ? lang === 'tr'
                  ? cat.labelTr
                  : cat.labelEn
                : post.category;

              return (
                <motion.article
                  key={post.id}
                  initial={{ opacity: 0, y: 28 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.14 }}
                  transition={{
                    duration: 0.54,
                    delay: postIdx * 0.08,
                    ease: ATHLETIC_EASE,
                  }}
                  whileHover={{ y: -4 }}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-[#DCE8EB] bg-white transition-colors hover:border-[#9EC4CD] hover:shadow-[0_18px_36px_-22px_rgba(7,43,51,0.2)]"
                >
                  <button
                    type="button"
                    onClick={() => onOpenBlog(post.slug)}
                    className="aspect-[16/10] w-full overflow-hidden bg-[#072B33] text-left"
                  >
                    <img
                      src={post.coverImage}
                      alt={t(post.coverImageAltTr, post.coverImageAltEn)}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </button>

                  <div className="flex flex-1 flex-col p-6">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#0B5A68]">{catLabel}</span>
                      <span className="text-[#5D7C85]">
                        {post.readMinutes} {t('dk okuma', 'min read')}
                      </span>
                    </div>

                    <h3 className="mt-3 font-display text-lg font-bold leading-snug text-[#072B33]">
                      <button
                        type="button"
                        onClick={() => onOpenBlog(post.slug)}
                        className="text-left transition-colors group-hover:text-[#0B5A68]"
                      >
                        {t(post.titleTr, post.titleEn)}
                      </button>
                    </h3>

                    <p className="mt-3 flex-1 line-clamp-3 text-sm leading-relaxed text-[#46626A]">
                      {t(post.excerptTr, post.excerptEn)}
                    </p>

                    <div className="mt-5 flex items-center justify-between border-t border-[#EBF2F4] pt-4">
                      <span className="text-xs text-[#5B7B84]">
                        {t(post.dateLabelTr, post.dateLabelEn)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenBlog(post.slug)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B5A68] transition-transform group-hover:translate-x-0.5"
                      >
                        {t('Yazıyı Oku', 'Read Guide')}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. LEAD CAPTURE / STRATEGY CONSULTATION */}
      <section id="iletisim" className="bg-[#F3F8F9] py-20">
        <div className="mx-auto max-w-[1240px] px-6">
          <ScrollReveal
            y={30}
            scale={0.985}
            className="soft-card grid grid-cols-1 gap-12 rounded-2xl border border-[#DAE6E9] bg-white p-7 sm:p-12 lg:grid-cols-12"
          >
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold text-[#137A5E]">
                {t('Strateji ve Demo', 'Strategy & Demo')}
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#072B33]">
                {t(
                  'Bir sonraki spor sponsorluğu kampanyanızı birlikte kurgulayalım',
                  'Let’s design your next sports sponsorship campaign together'
                )}
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#46626A]">
                {t(
                  'Hedef kitlenizi ve bütçe aralığınızı paylaşın; 1 iş günü içinde markanıza uygun doğrulanmış sporcu seçkisi ve tahmini erişim projeksiyonuyla dönüş yapalım.',
                  'Share your target audience and budget range—within one business day we will send a curated roster of verified athletes and projected reach.'
                )}
              </p>

              <div className="mt-8 space-y-3 border-t border-[#E6EFF1] pt-6 text-xs text-[#647F87]">
                <p>
                  {t('Doğrudan iletişim:', 'Direct email:')}{' '}
                  <a
                    href="mailto:hi@sponsorship.com.tr"
                    className="font-semibold text-[#072B33] hover:text-[#137A5E] transition-colors"
                  >
                    hi@sponsorship.com.tr
                  </a>
                </p>
                <p>
                  {t('Merkez:', 'Headquarters:')}{' '}
                  <span className="font-semibold text-[#072B33]">
                    {t('İstanbul', 'Istanbul')}
                  </span>
                </p>
              </div>
            </div>

            <div className="lg:col-span-7">
              {leadSubmitted ? (
                <div className="flex h-full flex-col justify-center rounded-2xl border border-[#137A5E]/30 bg-[#137A5E]/5 p-8">
                  <div className="flex items-start gap-3">
                    <Check className="mt-0.5 h-5 w-5 shrink-0 text-[#137A5E]" />
                    <div>
                      <h3 className="font-display text-lg font-semibold text-[#072B33]">
                        {t(`Talebiniz alındı, ${leadName}`, `Request received, ${leadName}`)}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#46626A]">
                        {t(
                          `${leadCompany} için seçtiğiniz ${leadPlan} planı ve ${leadBudget} bütçe aralığına göre hazırlanan sporcu önerileri ${leadEmail} adresine gönderilecektir.`,
                          `Curated athlete recommendations for ${leadCompany} under the ${leadPlan} plan (${leadBudget}) will be sent to ${leadEmail}.`
                        )}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setLeadSubmitted(false);
                          setLeadName('');
                          setLeadEmail('');
                          setLeadCompany('');
                        }}
                        className="mt-5 text-xs font-semibold text-[#137A5E] underline underline-offset-4"
                      >
                        {t('Yeni talep oluştur', 'Submit another request')}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleLeadSubmit} className="space-y-4" noValidate>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="lead-name"
                        className="block text-xs font-medium text-[#072B33]"
                      >
                        {t('Ad Soyad', 'Full Name')}
                      </label>
                      <input
                        id="lead-name"
                        type="text"
                        required
                        value={leadName}
                        onChange={(e) => setLeadName(e.target.value)}
                        placeholder={t('Adınız Soyadınız', 'Your full name')}
                        className="mt-1.5 w-full rounded-xl border border-[#DAE6E9] bg-[#F8FBFC] px-3.5 py-2.5 text-sm text-[#072B33] placeholder:text-[#647F87] focus:border-[#137A5E] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="lead-email"
                        className="block text-xs font-medium text-[#072B33]"
                      >
                        {t('Kurumsal E-posta', 'Work Email')}
                      </label>
                      <input
                        id="lead-email"
                        type="email"
                        required
                        value={leadEmail}
                        onChange={(e) => setLeadEmail(e.target.value)}
                        placeholder="ad@marka.com.tr"
                        className="mt-1.5 w-full rounded-xl border border-[#DAE6E9] bg-[#F8FBFC] px-3.5 py-2.5 text-sm text-[#072B33] placeholder:text-[#647F87] focus:border-[#137A5E] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="lead-company"
                        className="block text-xs font-medium text-[#072B33]"
                      >
                        {t('Marka / Kurum Adı', 'Brand / Organization')}
                      </label>
                      <input
                        id="lead-company"
                        type="text"
                        required
                        value={leadCompany}
                        onChange={(e) => setLeadCompany(e.target.value)}
                        placeholder={t('Örn: Kinetix Lab', 'e.g. Kinetix Lab')}
                        className="mt-1.5 w-full rounded-xl border border-[#DAE6E9] bg-[#F8FBFC] px-3.5 py-2.5 text-sm text-[#072B33] placeholder:text-[#647F87] focus:border-[#137A5E] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="lead-plan"
                        className="block text-xs font-medium text-[#072B33]"
                      >
                        {t('İlgilenilen Plan', 'Selected Plan')}
                      </label>
                      <select
                        id="lead-plan"
                        value={leadPlan}
                        onChange={(e) => setLeadPlan(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-[#DAE6E9] bg-[#F8FBFC] px-3.5 py-2.5 text-sm text-[#072B33] focus:border-[#137A5E] focus:bg-white focus:outline-none"
                      >
                        <option value="Başlangıç">
                          {t('Başlangıç ($0 / ay)', 'Starter ($0 / mo)')}
                        </option>
                        <option value="Self-Servis Pro">
                          {t('Self-Servis Pro', 'Self-Service Pro')}
                        </option>
                        <option value="Tam Hizmet & Elite">
                          {t('Tam Hizmet & Elite', 'Full-Service & Elite')}
                        </option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="lead-budget"
                      className="block text-xs font-medium text-[#072B33]"
                    >
                      {t(
                        'Planlanan Çeyreklik Sponsorluk Bütçesi',
                        'Planned Quarterly Sponsorship Budget'
                      )}
                    </label>
                    <select
                      id="lead-budget"
                      value={leadBudget}
                      onChange={(e) => setLeadBudget(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[#DAE6E9] bg-[#F8FBFC] px-3.5 py-2.5 text-sm text-[#072B33] focus:border-[#137A5E] focus:bg-white focus:outline-none"
                    >
                      <option value="$3.000 – $10.000">$3.000 – $10.000</option>
                      <option value="$10.000 – $25.000">$10.000 – $25.000</option>
                      <option value="$25.000 – $75.000">$25.000 – $75.000</option>
                      <option value="$75.000+">$75.000+</option>
                    </select>
                  </div>

                  {leadError && (
                    <p className="text-xs font-medium text-[#B91C1C]" role="alert">
                      {leadError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={leadSubmitting}
                    className="cta-luminous inline-flex w-full items-center justify-center rounded-full px-7 py-3 text-sm font-semibold text-white transition-all disabled:opacity-60 sm:w-auto"
                  >
                    {leadSubmitting
                      ? t('Gönderiliyor...', 'Submitting...')
                      : t('Strateji Görüşmesi Planla', 'Book a Strategy Call')}
                  </button>
                </form>
              )}
            </div>
          </ScrollReveal>
        </div>
      </section>
      </main>
    </MotionConfig>
  );
}
