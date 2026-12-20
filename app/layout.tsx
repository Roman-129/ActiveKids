import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { sourceOrigin, validateContent } from '../lib/content';
import '../styles.css';
import './globals.css';

validateContent();

export const metadata: Metadata = { metadataBase: new URL(sourceOrigin ?? 'http://localhost:3000') };

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="ru"><body id="top">{children}</body></html>;
}
