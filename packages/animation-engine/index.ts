export function animate(element: Element, frame: (time: number) => void, autoplay = true) {
  let active = true;
  let visible = true;
  let last = 0;
  let elapsed = 0;
  let handle = 0;
  const observer = new IntersectionObserver(entries => { visible = entries[0].isIntersecting; });
  observer.observe(element);
  const allowMotion = autoplay && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  function tick(now: number) {
    if (!active) return;
    if (visible && !document.hidden && (allowMotion || last === 0)) {
      if (last !== 0) elapsed += Math.min(0.05, (now - last) / 1000);
      frame(elapsed);
    }
    last = now;
    if (allowMotion) handle = requestAnimationFrame(tick);
  }
  handle = requestAnimationFrame(tick);
  return () => { active = false; observer.disconnect(); cancelAnimationFrame(handle); };
}
