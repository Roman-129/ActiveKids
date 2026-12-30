'use client';

import { useEffect, useRef, useState } from 'react';
import { imageAsset } from '../../lib/images';
import { type Cover, reserveCover } from '../../lib/catalog-covers';

export function CatalogCover({ cover, priority, detail = false }: {
  cover: Cover;
  priority: boolean;
  detail?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    // An image may already have failed before React attached its event handlers.
    if (image.current?.complete && !image.current.naturalWidth) setFailed(true);
  }, []);
  const current = failed ? reserveCover : cover;
  const { src, srcSet, width, height } = imageAsset(current.source);
  return <>
    <img ref={image} src={src} srcSet={srcSet} width={width} height={height} alt={current.alt}
      sizes={detail ? '(max-width: 760px) 92vw, 540px' : '(max-width: 680px) 92vw, (max-width: 1100px) 46vw, 30vw'}
      loading={priority ? 'eager' : 'lazy'} decoding="async"
      onError={failed ? undefined : () => setFailed(true)} />
    {detail && current.illustration && <figcaption>Иллюстрация</figcaption>}
  </>;
}
