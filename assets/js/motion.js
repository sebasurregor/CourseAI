const summitMotion = (() => {
  const active = new Map();
  function play(element, frames, duration, easing) {
    active.get(element)?.cancel();
    const animation = element.animate(frames, {duration,easing});
    active.set(element, animation);
    const clear = () => { if (active.get(element) === animation) active.delete(element); };
    animation.onfinish = clear;
    animation.oncancel = clear;
  }
  function enter(element, direction = 0) {
    for (const target of active.keys()) if (!target.isConnected) active.get(target)?.cancel();
    const level = document.documentElement.dataset.motion;
    if (!element.animate || document.hidden || level === 'off') return;
    const values = getComputedStyle(document.documentElement);
    const distance = level === 'full' && direction ? parseFloat(values.getPropertyValue('--summit-distance')) * Math.sign(direction) : 0;
    const frames = distance ? [{opacity:.65, transform:'translateX(' + distance + 'px)'}, {opacity:1, transform:'none'}]
      : [{opacity:.7}, {opacity:1}];
    play(element, frames, parseFloat(values.getPropertyValue(level === 'gentle' ? '--summit-gentle' : '--summit-step')),
      values.getPropertyValue('--summit-out').trim());
  }
  function stop() {
    for (const animation of active.values()) animation.cancel();
    active.clear();
  }
  new MutationObserver(stop).observe(document.documentElement, {attributes:true, attributeFilter:['data-motion']});
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  function progress(bar, previous, current) {
    if (document.hidden || document.documentElement.dataset.motion !== 'full' || !bar?.animate ||
        !Number.isFinite(previous) || previous === current || current <= 0) return;
    const values = getComputedStyle(document.documentElement);
    play(bar,[{transform:'scaleX('+previous/current+')'}, {transform:'scaleX(1)'}],
      parseFloat(values.getPropertyValue('--summit-reveal')),values.getPropertyValue('--summit-out').trim());
  }
  return {enter,progress};
})();
