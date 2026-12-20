'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { assetPath } from '../../lib/site-paths';
import styles from './HomeHero.module.css';

const subjects = ['футболу', 'танцам', 'пению', 'рисованию'];
const poster = assetPath('/hero/football.webp');

export function HomeHero({ children }: { children: ReactNode }) {
  const video = useRef<HTMLVideoElement>(null);
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);
  const [motionAllowed, setMotionAllowed] = useState(false);
  const [hasPlayed, setHasPlayed] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => {
      setMotionAllowed(!reduced.matches);
      if (reduced.matches) setStep(0);
    };
    update();
    reduced.addEventListener('change', update);
    return () => reduced.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const player = video.current;
    if (!player || !motionAllowed || paused) return;
    // Keep the first frame visible until the browser starts playback.
    player.play().catch(() => {});
    const timer = window.setInterval(() => setStep(i => i + 1), 2400);
    return () => {
      window.clearInterval(timer);
      player.pause();
    };
  }, [motionAllowed, paused]);

  return <section className={styles.hero}>
    <link rel="preload" as="image" href={poster} fetchPriority="high" />
    <div className={styles.backdrop} aria-hidden="true" style={{ backgroundImage: `url("${poster}")` }}>
      <video className={styles.video} ref={video} muted loop playsInline preload="none"
        poster={poster} width="1920" height="1080"
        data-playing={motionAllowed && hasPlayed} onPlaying={() => setHasPlayed(true)} onError={() => setHasPlayed(false)}>
        <source media="(max-width: 767px)" src={assetPath('/hero/football-mobile.mp4')} type="video/mp4" />
        <source src={assetPath('/hero/football.mp4')} type="video/mp4" />
      </video>
    </div>
    <div className={styles.copy}>
      <h1 className={styles.title} aria-label="Найдите подходящее занятие по футболу для вашего ребенка">
        Найдите подходящее занятие{' '}
        <span className={styles.line}>по{' '}
          <strong key={step} className={styles.word} data-enter={step > 0 && !paused}>
            {subjects[step % subjects.length]}
            <svg viewBox="0 0 246 17" preserveAspectRatio="none" aria-hidden="true">
              <path d="M3 10 Q89 -4 218 7 Q237 9 245 13 C165 7 73 6 3 16 C-1 16 -3 12 3 10Z" fill="currentColor" />
            </svg>
          </strong>
        </span>{' '}
        для вашего ребенка
      </h1>
      <p className={styles.description}>Подбирайте занятия по возрасту и интересам ребенка. Сравнивайте цены, читайте отзывы и записывайтесь в пару кликов.</p>
    </div>
    {children}
    {motionAllowed && <button type="button" className={styles.toggle} onClick={() => setPaused(!paused)}
      aria-label={paused ? 'Продолжить видео и смену слов' : 'Приостановить видео и смену слов'}>
      <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        {paused ? <path d="M6 3 17 10 6 17Z" /> :
          <><rect x="5" y="3" width="3.5" height="14" rx="1" /><rect x="11.5" y="3" width="3.5" height="14" rx="1" /></>}
      </svg>
    </button>}
  </section>;
}
