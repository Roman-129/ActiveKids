import { imageAsset } from '../../lib/images';

export function Picture({ source, alt, sizes, priority = false }: { source: string; alt: string; sizes: string; priority?: boolean }) {
  const { src, width, height, srcSet } = imageAsset(source);
  return <img src={src} width={width} height={height} alt={alt} srcSet={srcSet} sizes={srcSet ? sizes : undefined}
    loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : undefined} decoding="async" />;
}
