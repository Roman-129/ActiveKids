import type { ReactNode } from 'react';
import { Frame } from '../components/Frame';
import '../../catalog.css';
import './mobile.css';

export default function CatalogLayout({ children }: { children: ReactNode }) { return <Frame>{children}</Frame>; }
