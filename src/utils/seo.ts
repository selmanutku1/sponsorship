export interface SeoMetaConfig {
  title: string;
  description: string;
  image?: string;
  imageAlt?: string;
  type?: 'website' | 'article' | 'profile';
  locale?: 'tr_TR' | 'en_US';
  canonicalPath?: string;
  schemaType?: 'WebPage' | 'CollectionPage' | 'BlogPosting' | 'ProfilePage';
  articleMeta?: {
    publishedTime: string;
    author: string;
    authorUrl?: string;
    section: string;
    tags: string[];
  };
}

export const DEFAULT_OG_IMAGE = '/og-image.jpg';

function resolveAbsoluteUrl(pathOrUrl: string): string {
  if (typeof window === 'undefined') return pathOrUrl;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const normalized = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${window.location.origin}${normalized}`;
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function removeMeta(attr: 'name' | 'property', key: string) {
  const el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (el) el.remove();
}

function upsertCanonical(href: string) {
  let el = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function upsertDynamicJsonLd(config: SeoMetaConfig, canonicalUrl: string, imageUrl: string) {
  const scriptId = 'sponsorship-dynamic-jsonld';
  const existing = document.getElementById(scriptId);

  let schema: Record<string, unknown>;

  if (config.type === 'article' && config.articleMeta) {
    schema = {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: config.title,
      description: config.description,
      image: imageUrl,
      datePublished: config.articleMeta.publishedTime,
      author: {
        '@type': 'Person',
        name: config.articleMeta.author,
        ...(config.articleMeta.authorUrl ? { url: config.articleMeta.authorUrl } : {}),
      },
      publisher: {
        '@type': 'Organization',
        name: 'Sponsorship',
        logo: {
          '@type': 'ImageObject',
          url: resolveAbsoluteUrl(DEFAULT_OG_IMAGE),
        },
      },
      articleSection: config.articleMeta.section,
      keywords: config.articleMeta.tags.join(', '),
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': canonicalUrl,
      },
    };
  } else {
    schema = {
      '@context': 'https://schema.org',
      '@type': config.schemaType ?? 'WebPage',
      name: config.title,
      description: config.description,
      url: canonicalUrl,
      primaryImageOfPage: {
        '@type': 'ImageObject',
        url: imageUrl,
      },
      inLanguage: config.locale === 'en_US' ? 'en' : 'tr',
      isPartOf: {
        '@type': 'WebSite',
        name: 'Sponsorship',
        url: resolveAbsoluteUrl('/'),
      },
    };
  }

  let scriptEl = existing as HTMLScriptElement | null;
  if (!scriptEl) {
    scriptEl = document.createElement('script');
    scriptEl.id = scriptId;
    scriptEl.type = 'application/ld+json';
    document.head.appendChild(scriptEl);
  }
  scriptEl.textContent = JSON.stringify(schema);
}

export function applySeoMetadata(config: SeoMetaConfig) {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  const canonicalUrl = config.canonicalPath
    ? resolveAbsoluteUrl(config.canonicalPath)
    : `${window.location.origin}${window.location.pathname}`;
  const imageUrl = resolveAbsoluteUrl(config.image ?? DEFAULT_OG_IMAGE);
  const imageAlt = config.imageAlt ?? config.title;
  const ogType = config.type ?? 'website';
  const locale = config.locale ?? 'tr_TR';

  document.title = config.title;
  upsertCanonical(canonicalUrl);

  upsertMeta('name', 'description', config.description);
  upsertMeta('property', 'og:type', ogType);
  upsertMeta('property', 'og:site_name', 'Sponsorship');
  upsertMeta('property', 'og:locale', locale);
  upsertMeta('property', 'og:url', canonicalUrl);
  upsertMeta('property', 'og:title', config.title);
  upsertMeta('property', 'og:description', config.description);
  upsertMeta('property', 'og:image', imageUrl);
  upsertMeta('property', 'og:image:alt', imageAlt);

  if (ogType === 'article' && config.articleMeta) {
    upsertMeta('property', 'article:published_time', config.articleMeta.publishedTime);
    upsertMeta('property', 'article:author', config.articleMeta.author);
    upsertMeta('property', 'article:section', config.articleMeta.section);
  } else {
    removeMeta('property', 'article:published_time');
    removeMeta('property', 'article:author');
    removeMeta('property', 'article:section');
  }

  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', config.title);
  upsertMeta('name', 'twitter:description', config.description);
  upsertMeta('name', 'twitter:image', imageUrl);
  upsertMeta('name', 'twitter:image:alt', imageAlt);

  upsertDynamicJsonLd(config, canonicalUrl, imageUrl);
}
