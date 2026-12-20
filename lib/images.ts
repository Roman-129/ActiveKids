import files from './image-sizes.json';
import { assetPath } from './site-paths';

type ImageAsset = { slug: string; width: number; height: number; small: number };
const assets = files as Record<string, ImageAsset>;
export function imageAsset(source: string) {
  const image = assets[source];
  if (!image) throw new Error(`Подготовьте изображение ${source}`);
  const base = assetPath(`/media/${image.slug}`);
  const src = base + '.webp';
  return { src, width: image.width, height: image.height, og: base + '-og.jpg',
    srcSet: image.width > image.small ? `${base}-480.webp ${image.small}w, ${src} ${image.width}w` : undefined };
}
