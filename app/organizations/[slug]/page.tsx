import { notFound } from 'next/navigation';
import { Frame } from '../../components/Frame';
import { PhotoGuide } from '../../sections/PhotoGuide';
import { activities } from '../../../lib/catalog-data';
import { activityAgeText, catalogCategories } from '../../../lib/catalog-format';
import { organizationCover } from '../../../lib/catalog-covers';
import { organizationId } from '../../../lib/organization-links';
import { pageMetadata } from '../../../lib/seo';
import { locality } from '../../../lib/catalog-address';

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;

export function generateStaticParams() {
  const ids = new Set(activities.map(organizationId));
  return [...ids].filter(slug => slug && slug !== 'multiskill').map(slug => ({ slug }));
}

function loadOrganization(id: string) {
  const rows = activities.filter(row => organizationId(row) === id);
  if (!rows.length || id === 'multiskill') notFound();
  const name = rows[0].name;
  const cover = organizationCover(name);
  const lessons = rows.map(row => ({
    slug: row.slug,
    activity: row.activity,
    address: row.address,
    age: activityAgeText(row),
    category: Object.keys(row.listing)[0],
    website: row.website,
  }));
  const directions = catalogCategories.filter(cat => lessons.some(item => item.category === cat.slug))
    .map(cat => cat.slug);
  return { id, name, cover, lessons, directions };
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const { name, cover, lessons } = loadOrganization(slug);
  const places = [...new Set(lessons.map(item => locality(item.address)))].join(' · ');
  return pageMetadata({
    path: '/organizations/' + slug,
    title: name + ' · ' + places + ' · АктивКидс',
    description: name + ' · ' + places + '. Занятия, адреса и контакты.',
    photo: cover.source,
    photoAlt: cover.alt,
    index: false,
  });
}

export default async function OrganizationPage({ params }: Props) {
  const { slug } = await params;
  return <Frame><PhotoGuide profile={loadOrganization(slug)} /></Frame>;
}
