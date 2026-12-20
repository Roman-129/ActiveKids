import { site } from '../../lib/content';
import { liveCatalog, pageMetadata } from '../../lib/seo';
import { Catalog } from './Catalog';
import { catalogRows } from './catalog-rows';

export const metadata = pageMetadata({ path: '/catalog', title: 'Каталог детских занятий в Йошкар-Оле · АктивКидс',
  description: 'Сравните секции и кружки в Йошкар-Оле по возрасту, цене абонемента и наличию бесплатного пробного занятия.', index: liveCatalog });

export default function CatalogPage() { return <Catalog categories={site.categories} rows={catalogRows} />; }
