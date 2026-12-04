import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

interface StaticSeoRoute {
  routePath: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  ogType: 'website' | 'article';
  schemaType: 'CollectionPage' | 'BlogPosting' | 'WebPage';
  publishedTime?: string;
  author?: string;
  authorUrl?: string;
  section?: string;
}

const STATIC_SEO_ROUTES: StaticSeoRoute[] = [
  {
    routePath: '/pazaryeri',
    title: 'Sporcu ve Kulüp Pazaryeri — Sponsorship',
    description:
      '40.000+ doğrulanmış sporcu, kulüp ve spor etkinliğini kitle verileri ve başlangıç bütçeleriyle filtreleyip doğrudan teklif gönderin.',
    image: '/src/assets/images/athlete_basketball_pro_1796365976912.jpg',
    imageAlt: 'Sponsorship doğrulanmış sporcu ve kulüp pazaryeri',
    ogType: 'website',
    schemaType: 'CollectionPage',
  },
  {
    routePath: '/pazaryeri/basketbol',
    title: 'Basketbol Sponsorluğu ve Sporcu Pazaryeri — Sponsorship',
    description:
      'Basketbol branşındaki doğrulanmış sporcuları, kulüpleri ve etkinlikleri kitle verileriyle filtreleyin, bütçenize uygun doğrudan teklif gönderin.',
    image: '/src/assets/images/athlete_basketball_pro_1796365976912.jpg',
    imageAlt: 'Basketbol sponsorluk pazaryeri — Sponsorship',
    ogType: 'website',
    schemaType: 'CollectionPage',
  },
  {
    routePath: '/pazaryeri/futbol',
    title: 'Futbol Sponsorluğu ve Sporcu Pazaryeri — Sponsorship',
    description:
      'Futbol branşındaki doğrulanmış sporcuları, kulüpleri ve etkinlikleri kitle verileriyle filtreleyin, bütçenize uygun doğrudan teklif gönderin.',
    image: '/src/assets/images/athlete_football_pitch_1796365977606.jpg',
    imageAlt: 'Futbol sponsorluk pazaryeri — Sponsorship',
    ogType: 'website',
    schemaType: 'CollectionPage',
  },
  {
    routePath: '/pazaryeri/tenis',
    title: 'Tenis Sponsorluğu ve Sporcu Pazaryeri — Sponsorship',
    description:
      'Tenis branşındaki doğrulanmış sporcuları, kulüpleri ve etkinlikleri kitle verileriyle filtreleyin, bütçenize uygun doğrudan teklif gönderin.',
    image: '/src/assets/images/athlete_tennis_court_1796365975709.jpg',
    imageAlt: 'Tenis sponsorluk pazaryeri — Sponsorship',
    ogType: 'website',
    schemaType: 'CollectionPage',
  },
  {
    routePath: '/pazaryeri/atletizm',
    title: 'Atletizm Sponsorluğu ve Sporcu Pazaryeri — Sponsorship',
    description:
      'Atletizm branşındaki doğrulanmış sporcuları, kulüpleri ve etkinlikleri kitle verileriyle filtreleyin, bütçenize uygun doğrudan teklif gönderin.',
    image: '/src/assets/images/hero_sponsorship_stadium_1796365974524.jpg',
    imageAlt: 'Atletizm sponsorluk pazaryeri — Sponsorship',
    ogType: 'website',
    schemaType: 'CollectionPage',
  },
  {
    routePath: '/pazaryeri/motor-sporlari',
    title: 'Motor Sporları Sponsorluğu ve Sporcu Pazaryeri — Sponsorship',
    description:
      'Motor Sporları branşındaki doğrulanmış sporcuları, kulüpleri ve etkinlikleri kitle verileriyle filtreleyin, bütçenize uygun doğrudan teklif gönderin.',
    image: '/src/assets/images/athlete_motorsport_paddock_1796365978377.jpg',
    imageAlt: 'Motor Sporları sponsorluk pazaryeri — Sponsorship',
    ogType: 'website',
    schemaType: 'CollectionPage',
  },
  {
    routePath: '/pazaryeri/voleybol',
    title: 'Voleybol Sponsorluğu ve Sporcu Pazaryeri — Sponsorship',
    description:
      'Voleybol branşındaki doğrulanmış sporcuları, kulüpleri ve etkinlikleri kitle verileriyle filtreleyin, bütçenize uygun doğrudan teklif gönderin.',
    image: '/src/assets/images/case_study_arena_campaign_1796365978776.jpg',
    imageAlt: 'Voleybol sponsorluk pazaryeri — Sponsorship',
    ogType: 'website',
    schemaType: 'CollectionPage',
  },
  {
    routePath: '/pazaryeri/espor',
    title: 'Espor Sponsorluğu ve Sporcu Pazaryeri — Sponsorship',
    description:
      'Espor branşındaki doğrulanmış oyuncuları, takımları ve turnuvaları kitle verileriyle filtreleyin, bütçenize uygun doğrudan teklif gönderin.',
    image: '/src/assets/images/case_study_arena_campaign_1796365978776.jpg',
    imageAlt: 'Espor sponsorluk pazaryeri — Sponsorship',
    ogType: 'website',
    schemaType: 'CollectionPage',
  },
  {
    routePath: '/kampanyalar',
    title: 'Açık Sponsorluk Kampanyaları — Sponsorship',
    description:
      'Marka kampanya ilanlarına başvurun, doğrudan sponsorluk tekliflerini yönetin ve kampanya süreçlerini tek panelden takip edin.',
    image: '/src/assets/images/case_study_arena_campaign_1796365978776.jpg',
    imageAlt: 'Sponsorship açık marka kampanyaları ve teklif yönetimi',
    ogType: 'website',
    schemaType: 'CollectionPage',
  },
  {
    routePath: '/blog',
    title: 'Blog ve Rehberler — Sponsorship Spor Sponsorluğu',
    description:
      'Markalar, sporcular ve kulüpler için spor sponsorluğu stratejileri, ROI ölçümleme, medya kiti ve sözleşme rehberleri.',
    image: '/src/assets/images/hero_sponsorship_stadium_1796365974524.jpg',
    imageAlt: 'Sponsorship Blog — Spor sponsorluğu rehberleri ve analizleri',
    ogType: 'website',
    schemaType: 'CollectionPage',
  },
  {
    routePath: '/blog/markalar-icin-2026-sporcu-sponsorlugu-rehberi',
    title:
      'Markalar İçin 2026 Sporcu Sponsorluğu Rehberi: Doğru İsim, Doğru Kitle ve Yüksek Dönüşüm | Sponsorship Blog',
    description:
      'Markalar için 2026 sporcu sponsorluğu rehberi: doğru sporcu seçimi, kitle analizi, kampanya brief hazırlığı ve yüksek ROI stratejileri.',
    image: '/src/assets/images/hero_sponsorship_stadium_1796365974524.jpg',
    imageAlt: 'Gece aydınlatması altında modern spor stadyumu ve pist görünümü',
    ogType: 'article',
    schemaType: 'BlogPosting',
    publishedTime: '2026-03-18',
    author: 'Selman Utku',
    authorUrl: 'https://selmanutku.com',
    section: 'Marka Stratejisi',
  },
  {
    routePath: '/blog/spor-sponsorlugunda-roi-nasil-olculur',
    title:
      'Spor Sponsorluğunda ROI Nasıl Ölçülür? Medya Eşdeğerinin Ötesine Geçmek | Sponsorship Blog',
    description:
      'Spor sponsorluğunda ROI hesaplama rehberi: EMV, UTM atribüsyon, marka bilinirliği artışı ve dönüşüm bazlı sponsorluk ölçümleme metrikleri.',
    image: '/src/assets/images/case_study_arena_campaign_1796365978776.jpg',
    imageAlt: 'Kapalı spor arenasında tribünler ve LED saha kenarı sponsorluk panoları',
    ogType: 'article',
    schemaType: 'BlogPosting',
    publishedTime: '2026-03-11',
    author: 'Selman Utku',
    authorUrl: 'https://selmanutku.com',
    section: 'ROI & Ölçümleme',
  },
  {
    routePath: '/blog/sporcular-icin-marka-sponsorlugu-ve-medya-kiti-rehberi',
    title:
      'Profesyonel Sporcular İçin Marka Sponsorluğu Bulma ve Medya Kiti Hazırlama Rehberi | Sponsorship Blog',
    description:
      'Sporcular nasıl sponsor bulur? Etkili sporcu profili, sosyal medya kiti hazırlama, paket fiyatlandırma ve markalarla doğrudan iletişim rehberi.',
    image: '/src/assets/images/athlete_basketball_pro_1796365976912.jpg',
    imageAlt: 'Basketbol sahasında antrenman yapan profesyonel sporcu',
    ogType: 'article',
    schemaType: 'BlogPosting',
    publishedTime: '2026-03-04',
    author: 'Selman Utku',
    authorUrl: 'https://selmanutku.com',
    section: 'Sporcu Rehberi',
  },
  {
    routePath: '/blog/spor-sponsorlugu-sozlesmelerinde-8-kritik-madde',
    title:
      'Spor Sponsorluğu Sözleşmelerinde Mutlaka Bulunması Gereken 8 Kritik Madde | Sponsorship Blog',
    description:
      'Spor sponsorluğu sözleşmelerinde dikkat edilmesi gereken 8 kritik madde: telif ve reklam kullanım hakları, münhasırlık, teslimat takvimi ve ödeme koşulları.',
    image: '/src/assets/images/athlete_tennis_court_1796365975709.jpg',
    imageAlt: 'Toprak tenis kortunda servis atan profesyonel tenis sporcusu',
    ogType: 'article',
    schemaType: 'BlogPosting',
    publishedTime: '2026-02-25',
    author: 'Selman Utku',
    authorUrl: 'https://selmanutku.com',
    section: 'Hukuk & Sözleşme',
  },
  {
    routePath: '/blog/mikro-ve-yukselen-sporcularla-yuksek-etkilesimli-kampanyalar',
    title:
      'Mikro ve Yükselen Sporcularla Yüksek Etkileşimli Kampanyalar Kurmanın 5 Stratejisi | Sponsorship Blog',
    description:
      'Mikro ve yükselen sporcularla yüksek etkileşimli sponsorluk stratejileri: elçi programları, niş branşlar ve düşük maliyetli yüksek dönüşüm.',
    image: '/src/assets/images/athlete_football_pitch_1796365977606.jpg',
    imageAlt: 'Çim sahada futbol antrenmanı ve sponsorluk kampanya çekimi',
    ogType: 'article',
    schemaType: 'BlogPosting',
    publishedTime: '2026-02-16',
    author: 'Selman Utku',
    authorUrl: 'https://selmanutku.com',
    section: 'Marka Stratejisi',
  },
  {
    routePath: '/blog/kulup-ve-etkinlik-sponsorluklarini-dijitalle-birlestirmek',
    title:
      'Kulüp, Turnuva ve Saha İçi Aktivasyonları Dijital Kampanyalarla Nasıl Birleştirilir? | Sponsorship Blog',
    description:
      'Kulüp ve spor etkinliği sponsorluklarında dijital aktivasyon rehberi: saha içi görünürlüğü sporcu içerikleri ve lead toplama ile birleştirin.',
    image: '/src/assets/images/athlete_motorsport_paddock_1796365978377.jpg',
    imageAlt: 'Motor sporları yarış garajı ve padok alanı sponsorluk aktivasyonu',
    ogType: 'article',
    schemaType: 'BlogPosting',
    publishedTime: '2026-02-05',
    author: 'Selman Utku',
    authorUrl: 'https://selmanutku.com',
    section: 'ROI & Ölçümleme',
  },
  {
    routePath: '/hesabim',
    title: 'Marka ve Sporcu Hesap Paneli — Sponsorship',
    description:
      'Marka, sporcu, menajer veya kulüp hesabınızla giriş yapın; pazaryeri profilinizi yayınlayın, teklifleri ve kampanyaları yönetin.',
    image: '/og-image.jpg',
    imageAlt: 'Sponsorship üyelik ve hesap yönetim paneli',
    ogType: 'website',
    schemaType: 'WebPage',
  },
];

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function buildRouteHtml(templateHtml: string, route: StaticSeoRoute, siteOrigin: string): string {
  const canonicalUrl = `${siteOrigin}${route.routePath}`;
  const ogImageUrl = process.env.APP_URL ? `${siteOrigin}${route.image}` : route.image;
  const escapedTitle = escapeHtmlAttr(route.title);
  const escapedDesc = escapeHtmlAttr(route.description);
  const escapedImage = escapeHtmlAttr(ogImageUrl);
  const escapedImageAlt = escapeHtmlAttr(route.imageAlt);
  const escapedUrl = escapeHtmlAttr(canonicalUrl);

  let html = templateHtml;

  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapedTitle}</title>`);
  html = html.replace(
    /<meta\s+name="description"[\s\S]*?\/>/,
    `<meta name="description" content="${escapedDesc}" />`
  );
  html = html.replace(
    /<link\s+rel="canonical"[\s\S]*?\/>/,
    `<link rel="canonical" href="${escapedUrl}" />`
  );
  html = html.replace(
    /<meta\s+property="og:type"[\s\S]*?\/>/,
    `<meta property="og:type" content="${route.ogType}" />`
  );
  html = html.replace(
    /<meta\s+property="og:url"[\s\S]*?\/>/,
    `<meta property="og:url" content="${escapedUrl}" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"[\s\S]*?\/>/,
    `<meta property="og:title" content="${escapedTitle}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"[\s\S]*?\/>/,
    `<meta property="og:description" content="${escapedDesc}" />`
  );
  html = html.replace(
    /<meta\s+property="og:image"[\s\S]*?\/>/,
    `<meta property="og:image" content="${escapedImage}" />`
  );
  html = html.replace(
    /<meta\s+property="og:image:alt"[\s\S]*?\/>/,
    `<meta property="og:image:alt" content="${escapedImageAlt}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:title"[\s\S]*?\/>/,
    `<meta name="twitter:title" content="${escapedTitle}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"[\s\S]*?\/>/,
    `<meta name="twitter:description" content="${escapedDesc}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:image"[\s\S]*?\/>/,
    `<meta name="twitter:image" content="${escapedImage}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:image:alt"[\s\S]*?\/>/,
    `<meta name="twitter:image:alt" content="${escapedImageAlt}" />`
  );

  const extraHeadTags: string[] = [];
  if (route.ogType === 'article') {
    if (route.publishedTime) {
      extraHeadTags.push(
        `    <meta property="article:published_time" content="${escapeHtmlAttr(route.publishedTime)}" />`
      );
    }
    if (route.author) {
      extraHeadTags.push(
        `    <meta property="article:author" content="${escapeHtmlAttr(route.author)}" />`
      );
    }
    if (route.section) {
      extraHeadTags.push(
        `    <meta property="article:section" content="${escapeHtmlAttr(route.section)}" />`
      );
    }
  }

  const routeSchema: Record<string, unknown> =
    route.schemaType === 'BlogPosting'
      ? {
          '@context': 'https://schema.org',
          '@type': 'BlogPosting',
          headline: route.title,
          description: route.description,
          image: ogImageUrl,
          datePublished: route.publishedTime,
          articleSection: route.section,
          inLanguage: 'tr',
          mainEntityOfPage: canonicalUrl,
          author: {
            '@type': 'Person',
            name: route.author || 'Selman Utku',
            url: route.authorUrl || 'https://selmanutku.com',
          },
          publisher: {
            '@type': 'Organization',
            name: 'Sponsorship',
          },
        }
      : {
          '@context': 'https://schema.org',
          '@type': route.schemaType,
          name: route.title,
          description: route.description,
          url: canonicalUrl,
          inLanguage: 'tr',
          primaryImageOfPage: ogImageUrl,
        };

  extraHeadTags.push(
    `    <script id="dynamic-route-schema" type="application/ld+json">${JSON.stringify(routeSchema)}</script>`
  );

  html = html.replace('</head>', `${extraHeadTags.join('\n')}\n  </head>`);
  return html;
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      {
        name: 'generate-per-route-og-html',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const indexPath = path.join(distDir, 'index.html');
          if (!fs.existsSync(indexPath)) {
            return;
          }

          const templateHtml = fs.readFileSync(indexPath, 'utf-8');
          const siteOrigin = (process.env.APP_URL || 'https://sponsorship.com.tr').replace(
            /\/+$/,
            ''
          );

          for (const route of STATIC_SEO_ROUTES) {
            const relDir = route.routePath.replace(/^\/+/, '');
            const targetDir = path.join(distDir, relDir);
            fs.mkdirSync(targetDir, {recursive: true});
            const routeHtml = buildRouteHtml(templateHtml, route, siteOrigin);
            fs.writeFileSync(path.join(targetDir, 'index.html'), routeHtml, 'utf-8');
          }
        },
      },
    ],
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    optimizeDeps: {
      include: ['react', 'react-dom', 'motion/react'],
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
