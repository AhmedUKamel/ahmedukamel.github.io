import { getCollection, type CollectionEntry } from 'astro:content';
import { getSocials } from './get-socials';
import { profile } from './profile';
import { localePath, useT, type Locale } from './i18n';
import { SITE_NAME, SITE_URL, absoluteUrl } from './site';

const PERSON_ID = `${SITE_URL}/#person`;

/** Person + WebSite + ProfilePage, generated from profile, socials, experience and education. */
export async function homeGraph(buildDate = new Date(), locale: Locale = 'en') {
  // The Person entity stays in English: one stable @id, with the same data in every language.
  const homeUrl = `${SITE_URL}${localePath('/', locale) === '/' ? '' : localePath('/', locale)}`;
  const [socials, experience, education] = await Promise.all([
    getSocials(),
    getCollection('experience'),
    getCollection('education'),
  ]);
  const current = experience.find((e) => !e.data.end);
  const school = education[0];
  const [locality, country] = profile.location.split(',').map((s) => s.trim());

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person',
        '@id': PERSON_ID,
        name: profile.name,
        jobTitle: profile.role,
        url: SITE_URL,
        email: `mailto:${profile.email}`,
        address: {
          '@type': 'PostalAddress',
          addressLocality: locality,
          addressCountry: country === 'Egypt' ? 'EG' : country,
        },
        ...(school && {
          alumniOf: { '@type': 'CollegeOrUniversity', name: school.data.institution },
        }),
        ...(current && {
          worksFor: {
            '@type': 'Organization',
            name: current.data.company,
            url: current.data.companyUrl,
          },
        }),
        knowsAbout: profile.keywords.filter((k) => k !== profile.role),
        sameAs: socials.map((s) => s.data.url),
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SITE_NAME,
        publisher: { '@id': PERSON_ID },
      },
      {
        '@type': 'ProfilePage',
        url: homeUrl,
        inLanguage: locale,
        mainEntity: { '@id': PERSON_ID },
        dateModified: buildDate.toISOString(),
      },
    ],
  };
}

/** CreativeWork (SoftwareApplication when there is a store link) + BreadcrumbList. */
export function caseStudyGraph(project: CollectionEntry<'projects'>, locale: Locale = 'en') {
  const { data, id } = project;
  const t = useT(locale);
  const url = absoluteUrl(localePath(`/projects/${id}`, locale));
  const isApp = Boolean(data.links.googlePlay || data.links.appStore);

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': isApp ? 'SoftwareApplication' : 'CreativeWork',
        ...(isApp && { applicationCategory: 'BusinessApplication' }),
        name: data.title,
        description: data.tagline,
        url,
        inLanguage: locale,
        image: absoluteUrl(`/og/projects/${id}.png`),
        author: { '@id': PERSON_ID },
        dateCreated: data.period.start,
        keywords: data.stack.join(', '),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: locale === 'ar' ? 'الرئيسية' : 'Home',
            item: absoluteUrl(localePath('/', locale)),
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: t('nav.work'),
            item: `${SITE_URL}${localePath('/#projects', locale)}`,
          },
          { '@type': 'ListItem', position: 3, name: data.title, item: url },
        ],
      },
    ],
  };
}

/** BlogPosting + BreadcrumbList for a post. */
export function postGraph(
  post: {
    id: string;
    data: {
      title: string;
      description: string;
      published: Date;
      updated?: Date;
      tags: string[];
      canonical?: string;
    };
  },
  minutes: number,
) {
  const { data, id } = post;
  const url = absoluteUrl(`/writing/${id}`);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BlogPosting',
        headline: data.title,
        description: data.description,
        url: data.canonical ?? url,
        mainEntityOfPage: data.canonical ?? url,
        image: absoluteUrl(`/og/writing/${id}.png`),
        datePublished: data.published.toISOString(),
        dateModified: (data.updated ?? data.published).toISOString(),
        author: { '@id': PERSON_ID },
        publisher: { '@id': PERSON_ID },
        keywords: data.tags.join(', '),
        timeRequired: `PT${minutes}M`,
        inLanguage: 'en',
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Writing', item: `${SITE_URL}/writing` },
          { '@type': 'ListItem', position: 3, name: data.title, item: url },
        ],
      },
    ],
  };
}
