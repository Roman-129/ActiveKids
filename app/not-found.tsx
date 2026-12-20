import { Frame } from './components/Frame';
import { pagePath } from '../lib/site-paths';

export default function NotFound() {
  return <Frame><main className="section"><h1>Страница не найдена</h1><p>Проверьте адрес или продолжите поиск занятий.</p>
    <p><a href={pagePath('/catalog')}>К каталогу занятий →</a></p><p><a href={pagePath('/blog')}>Открыть блог →</a></p>
  </main></Frame>;
}
