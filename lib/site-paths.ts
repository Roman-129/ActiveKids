const basePath = process.env.NEXT_PUBLIC_SITE_BASE_PATH || '';
const directoryRoutes = process.env.NEXT_PUBLIC_DIRECTORY_ROUTES === 'true';

export function assetPath(path: string) {
  return basePath + path;
}

export function pagePath(path: string) {
  if (!path.startsWith('/') || path.startsWith('//')) return path;
  if (!directoryRoutes) return basePath + path;
  const suffixAt = path.search(/[?#]/);
  const pathname = suffixAt < 0 ? path : path.slice(0, suffixAt);
  const suffix = suffixAt < 0 ? '' : path.slice(suffixAt);
  return basePath + (pathname.endsWith('/') ? pathname : pathname + '/') + suffix;
}
