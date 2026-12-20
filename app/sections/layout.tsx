import type { ReactNode } from 'react';
import { Frame } from '../components/Frame';
import '../../organization.css';
import '../../blog/blog.css';

export default function SectionLayout({ children }: { children: ReactNode }) { return <Frame>{children}</Frame>; }
