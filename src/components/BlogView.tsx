import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  Clock,
  ExternalLink,
  Link2,
  Search,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  BLOG_CATEGORIES,
  BLOG_POSTS,
  type BlogCategoryId,
  type BlogPost,
} from '../data/blogData';
import { useLanguage } from '../i18n/LanguageContext';

interface BlogViewProps {
  selectedSlug: string | null;
  onSelectPost: (slug: string | null) => void;
  onOpenMarketplace: () => void;
  onOpenNewCampaign: () => void;
  onBackToLanding: () => void;
}

export function BlogView({
  selectedSlug,
  onSelectPost,
  onOpenMarketplace,
  onOpenNewCampaign,
  onBackToLanding,
}: BlogViewProps) {
  const { lang, t } = useLanguage();
  const [activeCategory, setActiveCategory] = useState<BlogCategoryId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  const selectedPost: BlogPost | null = useMemo(() => {
    if (!selectedSlug) return null;
    return BLOG_POSTS.find((p) => p.slug === selectedSlug) ?? null;
  }, [selectedSlug]);

  const categoryLabel = (categoryId: Exclude<BlogCategoryId, 'all'>) => {
    const found = BLOG_CATEGORIES.find((c) => c.id === categoryId);
    if (!found) return categoryId;
    return lang === 'tr' ? found.labelTr : found.labelEn;
  };

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return BLOG_POSTS.filter((post) => {
      const matchesCat =
        activeCategory === 'all' || post.category === activeCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      const haystack = [
        post.titleTr,
        post.titleEn,
        post.excerptTr,
        post.excerptEn,
        ...post.tagsTr,
        ...post.tagsEn,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [activeCategory, searchQuery]);

  const handleCopyShareLink = async () => {
    if (typeof window === 'undefined') return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2400);
    } catch {
      setCopiedLink(false);
    }
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // DETAILED ARTICLE READER VIEW
  if (selectedPost) {
    const relatedPosts = BLOG_POSTS.filter((p) => p.id !== selectedPost.id)
      .sort((a, b) =>
        a.category === selectedPost.category && b.category !== selectedPost.category
          ? -1
          : 1
      )
      .slice(0, 3);

    const title = t(selectedPost.titleTr, selectedPost.titleEn);
    const excerpt = t(selectedPost.excerptTr, selectedPost.excerptEn);
    const keyTakeaways =
      lang === 'tr' ? selectedPost.keyTakeawaysTr : selectedPost.keyTakeawaysEn;
    const tags = lang === 'tr' ? selectedPost.tagsTr : selectedPost.tagsEn;

    return (
      <main className="bg-[#F3F8F9] pb-24">
        {/* Article Hero Band */}
        <section className="hero-ocean-surface border-b border-white/10 pt-10 pb-24 text-white">
          <div className="mx-auto max-w-[1160px] px-6">
            <button
              type="button"
              onClick={() => onSelectPost(null)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A8C8D0] transition-colors hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {t('Tüm Blog Yazılarına Dön', 'Back to All Articles')}
            </button>

            <div className="mt-6 max-w-4xl">
              <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-[#92E443]">
                <span>{categoryLabel(selectedPost.category)}</span>
                <span className="text-white/30" aria-hidden="true">
                  ·
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#CFE3E8]">
                  <Calendar className="h-3.5 w-3.5" />
                  {t(selectedPost.dateLabelTr, selectedPost.dateLabelEn)}
                </span>
                <span className="text-white/30" aria-hidden="true">
                  ·
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#CFE3E8]">
                  <Clock className="h-3.5 w-3.5" />
                  {selectedPost.readMinutes} {t('dk okuma', 'min read')}
                </span>
              </div>

              <h1 className="mt-4 font-display text-3xl font-extrabold leading-[1.12] tracking-tight text-white sm:text-4xl lg:text-[2.75rem]">
                {title}
              </h1>

              <p className="mt-5 max-w-3xl text-base leading-relaxed text-[#C7DFE4]">
                {excerpt}
              </p>

              <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-white/12 pt-5">
                <div>
                  <a
                    href={selectedPost.authorUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-white transition-colors hover:text-[#92E443] hover:underline underline-offset-4"
                  >
                    <span>{selectedPost.authorName}</span>
                    <ExternalLink className="h-3.5 w-3.5 opacity-80" />
                  </a>
                  <p className="text-xs text-[#A8C8D0]">
                    {t(selectedPost.authorRoleTr, selectedPost.authorRoleEn)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/8 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-white/14"
                >
                  {copiedLink ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#8BE234]" />
                      {t('Bağlantı Kopyalandı', 'Link Copied')}
                    </>
                  ) : (
                    <>
                      <Link2 className="h-3.5 w-3.5" />
                      {t('Yazı Bağlantısını Paylaş', 'Copy Article Link')}
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Overlapping Editorial Cover Image */}
        <div className="mx-auto -mt-14 max-w-[1160px] px-6">
          <div className="overflow-hidden rounded-2xl border border-[#DCE8EB] bg-[#072B33] shadow-[0_24px_48px_-24px_rgba(7,43,51,0.35)]">
            <img
              src={selectedPost.coverImage}
              alt={t(selectedPost.coverImageAltTr, selectedPost.coverImageAltEn)}
              className="aspect-[21/9] w-full object-cover"
            />
          </div>
        </div>

        {/* Article Body + Sticky Table of Contents */}
        <div className="mx-auto mt-12 max-w-[1160px] px-6">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            {/* Main Editorial Column */}
            <article className="lg:col-span-8">
              {/* Benchmark Strip */}
              <div className="grid grid-cols-1 gap-4 rounded-2xl border border-[#DCE8EB] bg-white p-5 sm:grid-cols-3">
                {selectedPost.benchmarkMetrics.map((metric) => (
                  <div
                    key={metric.labelTr}
                    className="border-b border-[#EBF2F4] pb-3 last:border-b-0 last:pb-0 sm:border-b-0 sm:border-r sm:pb-0 sm:pr-4 sm:last:border-r-0"
                  >
                    <p className="font-mono text-2xl font-semibold tabular-nums text-[#0B5A68]">
                      {metric.value}
                    </p>
                    <p className="mt-1 text-xs text-[#4C6B73]">
                      {t(metric.labelTr, metric.labelEn)}
                    </p>
                  </div>
                ))}
              </div>

              {/* Key Takeaways Box */}
              <div className="mt-8 rounded-2xl border border-[#CBE0E5] bg-[#EAF4F6] p-6 sm:p-7">
                <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0B5A68]">
                  <BookOpen className="h-4 w-4" />
                  {t('Öne Çıkan Çıkarımlar', 'Key Takeaways')}
                </p>
                <ul className="mt-4 space-y-2.5">
                  {keyTakeaways.map((point) => (
                    <li
                      key={point}
                      className="flex items-start gap-2.5 text-sm leading-relaxed text-[#072B33]"
                    >
                      <span
                        className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#4E9F14]"
                        aria-hidden="true"
                      />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Long-form Sections */}
              <div className="mt-10 space-y-10">
                {selectedPost.sections.map((section) => {
                  const heading = t(section.headingTr, section.headingEn);
                  const paragraphs =
                    lang === 'tr' ? section.paragraphsTr : section.paragraphsEn;
                  const bullets =
                    lang === 'tr' ? section.bulletsTr : section.bulletsEn;
                  const callout =
                    lang === 'tr' ? section.calloutTr : section.calloutEn;

                  return (
                    <section
                      key={section.id}
                      id={section.id}
                      className="scroll-mt-28"
                    >
                      <h2 className="font-display text-2xl font-bold tracking-tight text-[#072B33]">
                        {heading}
                      </h2>
                      <div className="mt-4 space-y-4">
                        {paragraphs.map((para) => (
                          <p
                            key={para}
                            className="text-[15px] leading-[1.8] text-[#28474F]"
                          >
                            {para}
                          </p>
                        ))}
                      </div>

                      {bullets && bullets.length > 0 && (
                        <ul className="mt-5 space-y-3 rounded-xl border border-[#DCE8EB] bg-white p-5">
                          {bullets.map((item) => (
                            <li
                              key={item}
                              className="flex items-start gap-3 text-sm leading-relaxed text-[#1F3F47]"
                            >
                              <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#4E9F14]" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      )}

                      {callout && (
                        <blockquote className="mt-6 rounded-r-xl border-l-4 border-[#74CC1C] bg-[#07333D] px-6 py-5 text-sm leading-relaxed text-[#E7F4F7]">
                          {callout}
                        </blockquote>
                      )}
                    </section>
                  );
                })}
              </div>

              {/* Tags */}
              <div className="mt-12 flex flex-wrap items-center gap-2 border-t border-[#DCE8EB] pt-6">
                <span className="mr-1 text-xs font-medium text-[#5A7982]">
                  {t('Konular:', 'Topics:')}
                </span>
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md border border-[#DCE8EB] bg-white px-2.5 py-1 text-xs font-medium text-[#2A4C55]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </article>

            {/* Right Sticky Sidebar */}
            <aside className="lg:col-span-4">
              <div className="space-y-6 lg:sticky lg:top-24">
                <div className="rounded-2xl border border-[#DCE8EB] bg-white p-6">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#0B5A68]">
                    {t('İçindekiler', 'Table of Contents')}
                  </p>
                  <nav
                    aria-label={t('Yazı bölümleri', 'Article sections')}
                    className="mt-4 space-y-2.5"
                  >
                    {selectedPost.sections.map((section) => (
                      <button
                        key={section.id}
                        type="button"
                        onClick={() => scrollToSection(section.id)}
                        className="block w-full text-left text-xs leading-relaxed text-[#3D5E67] transition-colors hover:text-[#072B33] hover:underline"
                      >
                        {t(section.headingTr, section.headingEn)}
                      </button>
                    ))}
                  </nav>
                </div>

                <div className="rounded-2xl border border-white/10 bg-[#07333D] p-6 text-white">
                  <p className="text-xs font-semibold text-[#8BE234]">
                    {t('Hemen Uygulayın', 'Put It Into Action')}
                  </p>
                  <h3 className="mt-2 font-display text-lg font-bold leading-snug text-white">
                    {t(
                      'Doğrulanmış sporcularla ilk kampanyanızı başlatın',
                      'Launch your next campaign with verified athletes'
                    )}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#C2DCE2]">
                    {t(
                      '40.000+ sporcu ve kulübü kitle verileriyle filtreleyin, açık kampanya ilanı yayınlayın ve doğrudan teklif gönderin.',
                      'Filter 40,000+ athletes and clubs by audience data, post open briefs, and send direct offers.'
                    )}
                  </p>
                  <div className="mt-5 flex flex-col gap-2.5">
                    <button
                      type="button"
                      onClick={onOpenMarketplace}
                      className="cta-luminous inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold text-white"
                    >
                      {t('Pazaryerini Keşfet', 'Explore Marketplace')}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={onOpenNewCampaign}
                      className="inline-flex w-full items-center justify-center rounded-full border border-white/20 bg-white/8 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-white/14"
                    >
                      {t('Kampanya Oluştur', 'Create Campaign')}
                    </button>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </div>

        {/* Related Articles */}
        <section className="mx-auto mt-20 max-w-[1160px] border-t border-[#DCE8EB] px-6 pt-14">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#0B5A68]">
                {t('Okumaya Devam Edin', 'Continue Reading')}
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#072B33]">
                {t('İlgili Rehberler ve Analizler', 'Related Guides & Insights')}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onSelectPost(null)}
              className="text-xs font-semibold text-[#0B5A68] hover:underline"
            >
              {t('Tüm Blog', 'All Articles')}
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {relatedPosts.map((post) => (
              <button
                key={post.id}
                type="button"
                onClick={() => onSelectPost(post.slug)}
                className="group flex flex-col overflow-hidden rounded-2xl border border-[#DCE8EB] bg-white text-left transition-all hover:-translate-y-0.5 hover:border-[#9EC4CD] hover:shadow-[0_18px_36px_-22px_rgba(7,43,51,0.22)]"
              >
                <div className="aspect-[16/10] w-full overflow-hidden bg-[#072B33]">
                  <img
                    src={post.coverImage}
                    alt={t(post.coverImageAltTr, post.coverImageAltEn)}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between text-[11px] font-medium text-[#0B5A68]">
                    <span>{categoryLabel(post.category)}</span>
                    <span className="text-[#5E7E87]">
                      {post.readMinutes} {t('dk', 'min')}
                    </span>
                  </div>
                  <h3 className="mt-2.5 font-display text-base font-bold leading-snug text-[#072B33] group-hover:text-[#0B5A68]">
                    {t(post.titleTr, post.titleEn)}
                  </h3>
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#4E6D76]">
                    {t(post.excerptTr, post.excerptEn)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      </main>
    );
  }

  // BLOG INDEX VIEW
  const showFeaturedSpotlight =
    activeCategory === 'all' && searchQuery.trim() === '';
  const featuredPost = showFeaturedSpotlight
    ? filteredPosts.find((p) => p.featured) ?? filteredPosts[0]
    : null;
  const gridPosts = featuredPost
    ? filteredPosts.filter((p) => p.id !== featuredPost.id)
    : filteredPosts;

  return (
    <main className="bg-[#F3F8F9] pb-24">
      {/* Ocean Editorial Header */}
      <section className="hero-ocean-surface border-b border-white/10 py-14 text-white">
        <div className="mx-auto max-w-[1240px] px-6">
          <button
            type="button"
            onClick={onBackToLanding}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A8C8D0] transition-colors hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t('Ana Sayfaya Dön', 'Back to Home')}
          </button>

          <div className="mt-6 grid grid-cols-1 items-end gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold tracking-wide text-[#92E443]">
                {t('Sponsorship Blog & Rehberler', 'Sponsorship Blog & Insights')}
              </p>
              <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
                {t(
                  'Spor Sponsorluğunda Veri, Strateji ve Uygulama Rehberleri',
                  'Data, Strategy & Playbooks for Modern Sports Sponsorship'
                )}
              </h1>
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#C7DFE4] sm:text-base">
                {t(
                  'Markalar, sporcular ve kulüpler için ROI ölçümlemesi, sözleşme standartları, medya kiti hazırlığı ve kampanya kurgusu üzerine derinlemesine içerikler.',
                  'In-depth playbooks for brands, athletes, and clubs covering ROI measurement, sponsorship contracts, media kits, and campaign execution.'
                )}
              </p>
            </div>

            <div className="lg:col-span-5">
              <label htmlFor="blog-search" className="sr-only">
                {t('Blog yazılarında ara', 'Search blog articles')}
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#9CC0C9]" />
                <input
                  id="blog-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t(
                    'Konu, rehber veya anahtar kelime ara...',
                    'Search topics, guides, or keywords...'
                  )}
                  className="w-full rounded-full border border-white/20 bg-white/10 py-3 pr-5 pl-11 text-sm text-white placeholder:text-[#9CC0C9] backdrop-blur-sm focus:border-[#8BE234] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Category Filter Bar */}
          <div className="mt-9 flex flex-wrap items-center gap-2 border-t border-white/12 pt-6">
            {BLOG_CATEGORIES.map((cat) => {
              const active = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-[#74CC1C] text-[#062930]'
                      : 'border border-white/18 bg-white/6 text-[#D2E6EA] hover:bg-white/14 hover:text-white'
                  }`}
                >
                  {lang === 'tr' ? cat.labelTr : cat.labelEn}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <div className="mx-auto mt-12 max-w-[1240px] px-6">
        {/* Featured Lead Article */}
        {featuredPost && (
          <article className="mb-12 overflow-hidden rounded-2xl border border-[#DCE8EB] bg-white shadow-[0_18px_40px_-28px_rgba(7,43,51,0.2)]">
            <div className="grid grid-cols-1 lg:grid-cols-12">
              <button
                type="button"
                onClick={() => onSelectPost(featuredPost.slug)}
                className="group relative overflow-hidden bg-[#072B33] text-left lg:col-span-6"
              >
                <img
                  src={featuredPost.coverImage}
                  alt={t(featuredPost.coverImageAltTr, featuredPost.coverImageAltEn)}
                  className="h-full min-h-[280px] w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </button>

              <div className="flex flex-col justify-between p-7 sm:p-9 lg:col-span-6">
                <div>
                  <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[#0B5A68]">
                    <span>{t('Öne Çıkan Rehber', 'Featured Guide')}</span>
                    <span className="text-[#C1D5DA]" aria-hidden="true">
                      ·
                    </span>
                    <span>{categoryLabel(featuredPost.category)}</span>
                    <span className="text-[#C1D5DA]" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-normal text-[#56767F]">
                      {featuredPost.readMinutes} {t('dk okuma', 'min read')}
                    </span>
                  </div>

                  <h2 className="mt-3 font-display text-2xl font-extrabold leading-snug tracking-tight text-[#072B33] sm:text-3xl">
                    <button
                      type="button"
                      onClick={() => onSelectPost(featuredPost.slug)}
                      className="text-left transition-colors hover:text-[#0B5A68]"
                    >
                      {t(featuredPost.titleTr, featuredPost.titleEn)}
                    </button>
                  </h2>

                  <p className="mt-4 text-sm leading-relaxed text-[#45646D]">
                    {t(featuredPost.excerptTr, featuredPost.excerptEn)}
                  </p>
                </div>

                <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#E6F0F2] pt-5">
                  <div>
                    <a
                      href={featuredPost.authorUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#072B33] transition-colors hover:text-[#0B5A68] hover:underline underline-offset-2"
                    >
                      <span>{featuredPost.authorName}</span>
                      <ExternalLink className="h-3 w-3 opacity-70" />
                    </a>
                    <p className="text-[11px] text-[#5B7B84]">
                      {t(featuredPost.dateLabelTr, featuredPost.dateLabelEn)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectPost(featuredPost.slug)}
                    className="inline-flex items-center gap-2 rounded-full bg-[#07333D] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#0C4C59]"
                  >
                    {t('Detaylı Rehberi Oku', 'Read Full Guide')}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </article>
        )}

        {/* Article Grid */}
        {filteredPosts.length === 0 ? (
          <div className="rounded-2xl border border-[#DCE8EB] bg-white px-6 py-16 text-center">
            <p className="font-display text-lg font-bold text-[#072B33]">
              {t('Aramanızla eşleşen yazı bulunamadı.', 'No matching articles found.')}
            </p>
            <p className="mt-2 text-sm text-[#4E6D76]">
              {t(
                'Farklı bir anahtar kelime deneyin veya tüm kategorileri görüntüleyin.',
                'Try another keyword or reset your category filter.'
              )}
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveCategory('all');
                setSearchQuery('');
              }}
              className="mt-5 inline-flex items-center rounded-full bg-[#07333D] px-5 py-2.5 text-xs font-semibold text-white"
            >
              {t('Filtreleri Sıfırla', 'Reset Filters')}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
            {gridPosts.map((post) => (
              <article
                key={post.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-[#DCE8EB] bg-white transition-all hover:-translate-y-0.5 hover:border-[#9EC4CD] hover:shadow-[0_18px_36px_-22px_rgba(7,43,51,0.2)]"
              >
                <button
                  type="button"
                  onClick={() => onSelectPost(post.slug)}
                  className="aspect-[16/10] w-full overflow-hidden bg-[#072B33] text-left"
                >
                  <img
                    src={post.coverImage}
                    alt={t(post.coverImageAltTr, post.coverImageAltEn)}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </button>

                <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#0B5A68]">
                      {categoryLabel(post.category)}
                    </span>
                    <span className="text-[#5D7C85]">
                      {post.readMinutes} {t('dk okuma', 'min read')}
                    </span>
                  </div>

                  <h3 className="mt-3 font-display text-lg font-bold leading-snug text-[#072B33]">
                    <button
                      type="button"
                      onClick={() => onSelectPost(post.slug)}
                      className="text-left transition-colors group-hover:text-[#0B5A68]"
                    >
                      {t(post.titleTr, post.titleEn)}
                    </button>
                  </h3>

                  <p className="mt-3 flex-1 text-sm leading-relaxed text-[#4B6A73]">
                    {t(post.excerptTr, post.excerptEn)}
                  </p>

                  <div className="mt-6 flex items-center justify-between border-t border-[#EBF2F4] pt-4">
                    <div className="text-xs text-[#5B7B84]">
                      <a
                        href={post.authorUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-[#072B33] transition-colors hover:text-[#0B5A68] hover:underline underline-offset-2"
                      >
                        {post.authorName}
                      </a>{' '}
                      · {t(post.dateLabelTr, post.dateLabelEn)}
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectPost(post.slug)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B5A68] transition-transform group-hover:translate-x-0.5"
                    >
                      {t('Oku', 'Read')}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
