import { BLOG_CATEGORIES, BLOG_POSTS } from '../data/blogData';
import type { AppView } from '../components/Header';
import type { Language } from '../i18n/LanguageContext';
import type { SponsorshipProperty, SportCategory } from '../types/sponsorship';
import { DEFAULT_OG_IMAGE, type SeoMetaConfig } from './seo';

export interface ParsedAppRoute {
  view: AppView;
  sport: SportCategory;
  blogSlug: string | null;
  propertyId: string | null;
  sectionId: string | null;
}

export const SPORT_TO_SLUG: Record<Exclude<SportCategory, 'Tümü'>, string> = {
  Basketbol: 'basketbol',
  Futbol: 'futbol',
  Tenis: 'tenis',
  Atletizm: 'atletizm',
  'Motor Sporları': 'motor-sporlari',
  Voleybol: 'voleybol',
  Espor: 'espor',
};

export const SLUG_TO_SPORT: Record<string, Exclude<SportCategory, 'Tümü'>> = {
  basketbol: 'Basketbol',
  basketball: 'Basketbol',
  futbol: 'Futbol',
  soccer: 'Futbol',
  football: 'Futbol',
  tenis: 'Tenis',
  tennis: 'Tenis',
  atletizm: 'Atletizm',
  running: 'Atletizm',
  'motor-sporlari': 'Motor Sporları',
  motorsport: 'Motor Sporları',
  voleybol: 'Voleybol',
  volleyball: 'Voleybol',
  espor: 'Espor',
  esports: 'Espor',
};

const SPORT_OG_IMAGES: Record<Exclude<SportCategory, 'Tümü'>, string> = {
  Basketbol: '/src/assets/images/athlete_basketball_pro_1796365976912.jpg',
  Futbol: '/src/assets/images/athlete_football_pitch_1796365977606.jpg',
  Tenis: '/src/assets/images/athlete_tennis_court_1796365975709.jpg',
  Atletizm: '/src/assets/images/hero_sponsorship_stadium_1796365974524.jpg',
  'Motor Sporları': '/src/assets/images/athlete_motorsport_paddock_1796365978377.jpg',
  Voleybol: '/src/assets/images/case_study_arena_campaign_1796365978776.jpg',
  Espor: '/src/assets/images/case_study_arena_campaign_1796365978776.jpg',
};

const SPORT_EN_NAMES: Record<Exclude<SportCategory, 'Tümü'>, string> = {
  Basketbol: 'Basketball',
  Futbol: 'Football & Soccer',
  Tenis: 'Tennis',
  Atletizm: 'Athletics & Running',
  'Motor Sporları': 'Motorsport',
  Voleybol: 'Volleyball',
  Espor: 'Esports',
};

export function buildRouteUrl(params: {
  view: AppView;
  sport?: SportCategory;
  blogSlug?: string | null;
  propertyId?: string | null;
  sectionId?: string | null;
}): string {
  const { view, sport = 'Tümü', blogSlug, propertyId, sectionId } = params;

  if (view === 'marketplace') {
    const base =
      sport !== 'Tümü' && SPORT_TO_SLUG[sport]
        ? `/pazaryeri/${SPORT_TO_SLUG[sport]}`
        : '/pazaryeri';
    return propertyId ? `${base}?profil=${encodeURIComponent(propertyId)}` : base;
  }

  if (view === 'campaigns') {
    return '/kampanyalar';
  }

  if (view === 'blog') {
    return blogSlug ? `/blog/${encodeURIComponent(blogSlug)}` : '/blog';
  }

  if (view === 'account') {
    return '/hesabim';
  }

  if (sectionId) {
    return `/#${sectionId}`;
  }

  return propertyId ? `/?profil=${encodeURIComponent(propertyId)}` : '/';
}

export function parseLocationToRoute(
  pathname: string,
  search: string,
  hash: string
): ParsedAppRoute {
  const cleanPath = pathname.replace(/\/+$/, '') || '/';
  const segments = cleanPath.split('/').filter(Boolean);
  const searchParams = new URLSearchParams(search);
  const propertyId = searchParams.get('profil') || searchParams.get('profile');
  const sectionId = hash ? hash.replace(/^#/, '') : null;

  const first = (segments[0] || '').toLowerCase();
  const second = segments[1] ? decodeURIComponent(segments[1]) : '';

  if (first === 'pazaryeri' || first === 'marketplace') {
    const matchedSport = second ? SLUG_TO_SPORT[second.toLowerCase()] : undefined;
    return {
      view: 'marketplace',
      sport: matchedSport ?? 'Tümü',
      blogSlug: null,
      propertyId,
      sectionId: null,
    };
  }

  if (first === 'kampanyalar' || first === 'campaigns') {
    return {
      view: 'campaigns',
      sport: 'Tümü',
      blogSlug: null,
      propertyId: null,
      sectionId: null,
    };
  }

  if (first === 'blog') {
    const matchedPost = second
      ? BLOG_POSTS.find((p) => p.slug === second)
      : undefined;
    return {
      view: 'blog',
      sport: 'Tümü',
      blogSlug: matchedPost ? matchedPost.slug : null,
      propertyId: null,
      sectionId: null,
    };
  }

  if (first === 'hesabim' || first === 'account' || first === 'yonetici') {
    return {
      view: 'account',
      sport: 'Tümü',
      blogSlug: null,
      propertyId: null,
      sectionId: null,
    };
  }

  return {
    view: 'landing',
    sport: 'Tümü',
    blogSlug: null,
    propertyId,
    sectionId,
  };
}

export function getSeoConfigForRoute(params: {
  view: AppView;
  lang: Language;
  sport?: SportCategory;
  blogSlug?: string | null;
  selectedProperty?: SponsorshipProperty | null;
  sectionId?: string | null;
}): SeoMetaConfig {
  const {
    view,
    lang,
    sport = 'Tümü',
    blogSlug,
    selectedProperty,
    sectionId,
  } = params;
  const locale = lang === 'tr' ? 'tr_TR' : 'en_US';

  // Selected athlete / club / event profile detail
  if (selectedProperty) {
    return {
      title:
        lang === 'tr'
          ? `${selectedProperty.name} (${selectedProperty.sport}) — Sponsorship`
          : `${selectedProperty.name} (${selectedProperty.sport}) — Sponsorship`,
      description:
        lang === 'tr'
          ? `${selectedProperty.name} (${selectedProperty.roleOrLeague}) kitle verilerini, etkileşim oranını ve sponsorluk paketlerini inceleyip doğrudan teklif gönderin.`
          : `Inspect verified audience metrics, engagement rate, and sponsorship packages for ${selectedProperty.name} (${selectedProperty.roleOrLeague}).`,
      image: selectedProperty.imageUrl || DEFAULT_OG_IMAGE,
      imageAlt: selectedProperty.imageAlt,
      type: 'profile',
      locale,
      canonicalPath: buildRouteUrl({
        view,
        sport,
        propertyId: selectedProperty.id,
      }),
      schemaType: 'ProfilePage',
    };
  }

  // Individual blog article
  if (view === 'blog' && blogSlug) {
    const post = BLOG_POSTS.find((p) => p.slug === blogSlug);
    if (post) {
      const cat = BLOG_CATEGORIES.find((c) => c.id === post.category);
      const section = cat
        ? lang === 'tr'
          ? cat.labelTr
          : cat.labelEn
        : post.category;

      return {
        title: `${lang === 'tr' ? post.titleTr : post.titleEn} | Sponsorship Blog`,
        description:
          lang === 'tr' ? post.seoDescriptionTr : post.seoDescriptionEn,
        image: post.coverImage,
        imageAlt: lang === 'tr' ? post.coverImageAltTr : post.coverImageAltEn,
        type: 'article',
        locale,
        canonicalPath: `/blog/${post.slug}`,
        schemaType: 'BlogPosting',
        articleMeta: {
          publishedTime: post.publishedAt,
          author: post.authorName,
          authorUrl: post.authorUrl,
          section,
          tags: lang === 'tr' ? post.tagsTr : post.tagsEn,
        },
      };
    }
  }

  // Blog index
  if (view === 'blog') {
    return {
      title:
        lang === 'tr'
          ? 'Blog ve Rehberler — Sponsorship Spor Sponsorluğu'
          : 'Blog & Playbooks — Sponsorship Insights',
      description:
        lang === 'tr'
          ? 'Markalar, sporcular ve kulüpler için spor sponsorluğu stratejileri, ROI ölçümleme, medya kiti ve sözleşme rehberleri.'
          : 'In-depth sports sponsorship guides for brands, athletes, and clubs covering ROI measurement, media kits, and contracts.',
      image: '/src/assets/images/hero_sponsorship_stadium_1796365974524.jpg',
      imageAlt:
        lang === 'tr'
          ? 'Sponsorship Blog — Spor sponsorluğu rehberleri ve analizleri'
          : 'Sponsorship Blog — Sports sponsorship guides and analytics',
      type: 'website',
      locale,
      canonicalPath: '/blog',
      schemaType: 'CollectionPage',
    };
  }

  // Marketplace (all or sport-specific)
  if (view === 'marketplace') {
    if (sport !== 'Tümü') {
      const enSport = SPORT_EN_NAMES[sport] ?? sport;
      return {
        title:
          lang === 'tr'
            ? `${sport} Sponsorluğu ve Sporcu Pazaryeri — Sponsorship`
            : `${enSport} Sponsorship Marketplace — Sponsorship`,
        description:
          lang === 'tr'
            ? `${sport} branşındaki doğrulanmış sporcuları, kulüpleri ve etkinlikleri kitle verileriyle filtreleyin, bütçenize uygun doğrudan teklif gönderin.`
            : `Filter verified ${enSport.toLowerCase()} athletes, teams, and events by audience data and budget, then send direct sponsorship offers.`,
        image: SPORT_OG_IMAGES[sport] ?? DEFAULT_OG_IMAGE,
        imageAlt:
          lang === 'tr'
            ? `${sport} sponsorluk pazaryeri — Sponsorship`
            : `${enSport} sponsorship marketplace — Sponsorship`,
        type: 'website',
        locale,
        canonicalPath: `/pazaryeri/${SPORT_TO_SLUG[sport]}`,
        schemaType: 'CollectionPage',
      };
    }

    return {
      title:
        lang === 'tr'
          ? 'Sporcu ve Kulüp Pazaryeri — Sponsorship'
          : 'Athlete & Team Marketplace — Sponsorship',
      description:
        lang === 'tr'
          ? '40.000+ doğrulanmış sporcu, kulüp ve spor etkinliğini kitle verileri ve başlangıç bütçeleriyle filtreleyip doğrudan teklif gönderin.'
          : 'Filter 40,000+ verified athletes, teams, and sports events by audience data and budget, then send direct offers.',
      image: '/src/assets/images/athlete_basketball_pro_1796365976912.jpg',
      imageAlt:
        lang === 'tr'
          ? 'Sponsorship doğrulanmış sporcu ve kulüp pazaryeri'
          : 'Sponsorship verified athlete and team marketplace',
      type: 'website',
      locale,
      canonicalPath: '/pazaryeri',
      schemaType: 'CollectionPage',
    };
  }

  // Campaigns
  if (view === 'campaigns') {
    return {
      title:
        lang === 'tr'
          ? 'Açık Sponsorluk Kampanyaları — Sponsorship'
          : 'Open Sponsorship Campaigns — Sponsorship',
      description:
        lang === 'tr'
          ? 'Marka kampanya ilanlarına başvurun, doğrudan sponsorluk tekliflerini yönetin ve kampanya süreçlerini tek panelden takip edin.'
          : 'Apply to open brand campaign briefs, manage direct sponsorship offers, and track deliverables in one workspace.',
      image: '/src/assets/images/case_study_arena_campaign_1796365978776.jpg',
      imageAlt:
        lang === 'tr'
          ? 'Sponsorship açık marka kampanyaları ve teklif yönetimi'
          : 'Sponsorship open brand campaigns and offer management',
      type: 'website',
      locale,
      canonicalPath: '/kampanyalar',
      schemaType: 'CollectionPage',
    };
  }

  // Account & Registration
  if (view === 'account') {
    return {
      title:
        lang === 'tr'
          ? 'Marka ve Sporcu Hesap Paneli — Sponsorship'
          : 'Brand & Athlete Account Hub — Sponsorship',
      description:
        lang === 'tr'
          ? 'Marka, sporcu, menajer veya kulüp hesabınızla giriş yapın; pazaryeri profilinizi yayınlayın, teklifleri ve kampanyaları yönetin.'
          : 'Sign in as a brand, athlete, agent, or club to publish your profile, review direct offers, and manage sponsorships.',
      image: DEFAULT_OG_IMAGE,
      imageAlt:
        lang === 'tr'
          ? 'Sponsorship üyelik ve hesap yönetim paneli'
          : 'Sponsorship membership and account dashboard',
      type: 'website',
      locale,
      canonicalPath: '/hesabim',
      schemaType: 'WebPage',
    };
  }

  // Landing section-aware metadata
  if (sectionId === 'planlar') {
    return {
      title:
        lang === 'tr'
          ? 'Fiyatlandırma ve Planlar — Sponsorship'
          : 'Pricing & Plans — Sponsorship',
      description:
        lang === 'tr'
          ? 'Başlangıç, Self-Servis Pro ve Tam Hizmet Elite sponsorluk planlarını karşılaştırın. Sporcular ve kulüpler için kayıt ücretsizdir.'
          : 'Compare Starter, Self-Service Pro, and Full-Service Elite sponsorship plans. Registration is free for athletes and clubs.',
      image: DEFAULT_OG_IMAGE,
      imageAlt:
        lang === 'tr'
          ? 'Sponsorship fiyatlandırma ve abonelik planları'
          : 'Sponsorship pricing and subscription plans',
      type: 'website',
      locale,
      canonicalPath: '/',
      schemaType: 'WebPage',
    };
  }

  if (sectionId === 'vaka-calismalari') {
    return {
      title:
        lang === 'tr'
          ? 'Sponsorluk Vaka Çalışmaları ve ROI — Sponsorship'
          : 'Sponsorship Case Studies & ROI — Sponsorship',
      description:
        lang === 'tr'
          ? 'Markaların sporcu, kulüp ve arena sponsorluklarıyla elde ettiği gerçek erişim, etkileşim ve yatırım getirisi sonuçlarını inceleyin.'
          : 'Explore verified reach, engagement, and ROI results brands achieved through athlete, club, and arena sponsorships.',
      image: '/src/assets/images/case_study_arena_campaign_1796365978776.jpg',
      imageAlt:
        lang === 'tr'
          ? 'Sponsorship marka sponsorluk vaka çalışmaları'
          : 'Sponsorship brand case studies',
      type: 'website',
      locale,
      canonicalPath: '/',
      schemaType: 'WebPage',
    };
  }

  // Default Home
  return {
    title:
      lang === 'tr'
        ? 'Sponsorship — Sporcu ve Marka Sponsorluk Pazaryeri'
        : 'Sponsorship — Athlete & Brand Sponsorship Marketplace',
    description:
      lang === 'tr'
        ? '40.000+ doğrulanmış sporcu, kulüp ve etkinlikle doğrudan sponsorluk kurun. Kampanya yönetimi, sözleşme ve ROI takibi tek platformda.'
        : 'Connect directly with 40,000+ verified athletes, teams, and sports events. Campaign briefs, contracts, and ROI tracking in one platform.',
    image: DEFAULT_OG_IMAGE,
    imageAlt:
      lang === 'tr'
        ? 'Sponsorship — Sporcular, kulüpler ve markalar için modern sponsorluk pazaryeri'
        : 'Sponsorship — Modern sports sponsorship marketplace for brands and athletes',
    type: 'website',
    locale,
    canonicalPath: '/',
    schemaType: 'WebPage',
  };
}
