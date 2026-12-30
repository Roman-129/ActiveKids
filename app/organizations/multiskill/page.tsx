import { Frame } from '../../components/Frame';
import { PhotoGuide } from '../../sections/PhotoGuide';
import center from '../../../lib/multiskill.json';
import { pageMetadata } from '../../../lib/seo';

export const metadata = pageMetadata({
  path: '/organizations/multiskill',
  title: center.name + ' · Йошкар-Ола · АктивКидс',
  description: center.description + ' в Йошкар-Оле. Занятия, филиалы и контакты.',
  photo: 'photos/multiskill-climbing.jpg',
  photoAlt: 'Скалодром Multiskill',
  index: false,
});

export default function CenterPage() {
  return <Frame><PhotoGuide /></Frame>;
}
