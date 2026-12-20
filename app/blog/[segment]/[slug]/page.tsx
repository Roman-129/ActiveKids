import { notFound } from 'next/navigation';
import { guides } from '../../../../lib/content';
import { articleMetadata, GuideArticle } from '../../Guide';

type Props = { params: Promise<{ segment: string; slug: string }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return guides.flatMap(({ topic, slug }) => topic ? [{ segment: topic, slug }] : []);
}

async function load(params: Props['params']) {
  const { segment, slug } = await params;
  const guide = guides.find((item) => item.topic === segment && item.slug === slug);
  if (!guide) notFound();
  return guide;
}

export async function generateMetadata({ params }: Props) { return articleMetadata(await load(params)); }
export default async function BlogArticle({ params }: Props) { return <GuideArticle guide={await load(params)} />; }
