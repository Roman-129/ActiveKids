import { liveCatalog, pageMetadata } from '../../lib/seo';
import { Catalog } from './Catalog';
import { catalogRows } from './catalog-rows';

export const metadata = pageMetadata({ path: '/catalog', title: 'Каталог детских занятий в Йошкар-Оле · АктивКидс',
  description: 'Найдите секции и кружки в Йошкар-Оле по направлению, возрасту и адресу занятий.', index: liveCatalog });

export default function CatalogPage() { return <Catalog rows={catalogRows} />; }
