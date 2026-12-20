import { Frame } from './components/Frame';

export default function NotFound() {
  return <Frame><main className="section"><h1>Страница не найдена</h1><p>Проверьте адрес или продолжите поиск занятий.</p>
    <p><a href="/catalog">К каталогу занятий →</a></p><p><a href="/blog">Открыть блог →</a></p>
  </main></Frame>;
}
