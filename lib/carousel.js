export function attachCarousel(root) {
  const $ = (id) => root.querySelector('#' + id);
  const controller = new AbortController();
  const listen = (target) => (event, handler, option) => {
    const options = typeof option === 'boolean' ? { capture: option } : option;
    target.addEventListener(event, handler, { ...options, signal: controller.signal });
  };
  const onTrack = listen($('track'));
  const onWindow = listen(window);
  const track = $('track'),
    prev = $('prev'),
    next = $('next'),
    slides = Array.from(track.children);
  // Считаем только целые карточки. Последний шаг может быть короче ширины карточки.
  const visible = () => Math.max(1, Math.floor(Number(getComputedStyle(track).getPropertyValue('--ng')) || 1));
  const step = () =>
    slides.length > 1
      ? slides[1].getBoundingClientRect().left - slides[0].getBoundingClientRect().left
      : track.clientWidth;
  const limit = () => Math.max(0, slides.length - visible());
  const clamp = (v) => Math.max(0, Math.min(v, limit()));
  const leftAt = (i) => Math.min(i * step(), Math.max(0, track.scrollWidth - track.clientWidth));
  function index() {
    const next = clamp(Math.ceil(track.scrollLeft / (step() || 1)));
    if (!next) return 0;
    return track.scrollLeft < (leftAt(next - 1) + leftAt(next)) / 2 ? next - 1 : next;
  }
  let pending = null,
    gesture = null,
    suppress = false,
    settleTimer = 0;
  const instantMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const position = () => clamp(pending ?? index());
  function sync() {
    const n = position();
    prev.disabled = n === 0;
    next.disabled = n === limit();
    $('controls').hidden = limit() === 0;
    const message =
      visible() === 1
        ? 'Подборка ' + (n + 1) + ' из ' + slides.length
        : 'Показаны подборки ' +
          (n + 1) +
          '–' +
          Math.min(slides.length, n + visible()) +
          ' из ' +
          slides.length;
    if ($('range').textContent !== message) $('range').textContent = message;
  }
  function settle() {
    if (gesture?.moving) return;
    if (pending !== null && Math.abs(track.scrollLeft - leftAt(pending)) > 1.5)
      track.scrollTo({ left: leftAt(pending), behavior: 'instant' });
    pending = null;
    sync();
  }
  function change(i, instant = false) {
    if (!slides.length) return;
    const nextIndex = clamp(i),
      quick = instant || instantMotion();
    clearTimeout(settleTimer);
    pending = nextIndex;
    track.scrollTo({ left: leftAt(nextIndex), behavior: quick ? 'instant' : 'smooth' });
    if (quick) pending = null;
    else settleTimer = setTimeout(settle, 500);
    sync();
  }
  function moveBy(amount) {
    const control = document.activeElement;
    change(position() + amount);
    if ((control === next || control === prev) && control.disabled) {
      const other = control === next ? prev : next;
      if (!other.disabled && control.matches(':focus-visible')) other.focus({ preventScroll: true });
    }
  }
  prev.onclick = () => moveBy(-1);
  next.onclick = () => moveBy(1);
  onTrack(
    'scroll',
    () => {
      if (gesture?.moving) return;
      if (pending !== null && Math.abs(track.scrollLeft - leftAt(pending)) < 1.25) pending = null;
      sync();
    },
    { passive: true },
  );
  onTrack(
    'wheel',
    (e) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        clearTimeout(settleTimer);
        pending = null;
      }
    },
    { passive: true },
  );
  onTrack('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const current = slides.indexOf(e.target.closest('.story'));
    const target =
      e.key === 'Home'
        ? 0
        : e.key === 'End'
          ? slides.length - 1
          : Math.max(0, Math.min(slides.length - 1, current + (e.key === 'ArrowRight' ? 1 : -1)));
    slides[target]?.focus({ preventScroll: true });
  });
  onTrack('focusin', (e) => {
    if (gesture || !e.target.matches(':focus-visible')) return;
    const n = slides.indexOf(e.target.closest('.story')),
      first = position();
    if (n >= 0 && (n < first || n >= first + visible()))
      change(n < first ? n : n - visible() + 1, true);
  });
  onTrack('dragstart', (e) => e.preventDefault());
  onTrack(
    'click',
    (e) => {
      if (!suppress || e.detail === 0) return;
      suppress = false;
      e.preventDefault();
      e.stopImmediatePropagation();
    },
    true,
  );
  onTrack('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0 || gesture) return;
    suppress = false;
    const card = e.target.closest('.story');
    if (!card || !limit() || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    const g = {
      pointer: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      left: track.scrollLeft,
      from: index(),
      width: step(),
      card,
      moving: false,
    };
    gesture = g;
    // Capturing on the link keeps ordinary taps and clicks on their original card.
    try {
      card.setPointerCapture(e.pointerId);
    } catch {}
  });
  onWindow(
    'pointermove',
    (e) => {
      const g = gesture;
      if (!g || g.pointer !== e.pointerId) return;
      const dx = e.clientX - g.x,
        dy = e.clientY - g.y;
      if (!g.moving) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 7) return;
        if (Math.abs(dy) > Math.abs(dx)) {
          endDrag(e, true);
          return;
        }
        clearTimeout(settleTimer);
        pending = null;
        g.left = track.scrollLeft;
        g.from = index();
        g.moving = true;
        suppress = true;
        track.classList.add('dragging');
      }
      if (e.cancelable) e.preventDefault();
      track.scrollLeft = g.left - dx;
    },
    { passive: false },
  );
  function endDrag(e, cancel = false) {
    const g = gesture;
    if (!g || (e?.pointerId != null && e.pointerId !== g.pointer)) return;
    gesture = null;
    if (g.moving) {
      const dx = cancel ? 0 : e.clientX - g.x;
      const threshold = Math.max(30, Math.min(g.width * 0.14, 52));
      const offset = Math.abs(dx) >= threshold ? -Math.sign(dx) : 0;
      track.classList.remove('dragging');
      change(g.from + offset);
    }
    if (g.card.hasPointerCapture(g.pointer)) g.card.releasePointerCapture(g.pointer);
  }
  onWindow('pointerup', (e) => endDrag(e));
  onWindow('pointercancel', (e) => endDrag(e, true));
  onWindow('blur', () => endDrag(null, true));
  onTrack('lostpointercapture', (e) => endDrag(e, true));
  let lastWidth = track.clientWidth,
    oldStep = step(),
    oldVisible = visible();
  const observer = new ResizeObserver(() => {
    const w = track.clientWidth,
      v = visible();
    if (w === lastWidth && v === oldVisible) return;
    const start = clamp(pending ?? Math.round(track.scrollLeft / (oldStep || 1)));
    lastWidth = w;
    oldVisible = v;
    oldStep = step();
    endDrag(null, true);
    change(start, true);
  });
  observer.observe(track);
  sync();
  return () => {
    endDrag(null, true);
    clearTimeout(settleTimer);
    controller.abort();
    observer.disconnect();
    prev.onclick = null;
    next.onclick = null;
  };
}
