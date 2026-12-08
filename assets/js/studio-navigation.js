function createStudioNavigation(showView) {
  const positions = new Map();
  function remember(key, trigger) {
    positions.set(key, {y:window.scrollY, trigger});
  }
  function focusHeading(container) {
    const title = container.querySelector('h1,h2');
    if (title) {
      title.tabIndex = -1;
      title.focus({preventScroll:true});
    }
  }
  function enter(view, container, direction = 0) {
    showView(view);
    focusHeading(container);
    window.scrollTo({top:0, behavior:'instant'});
    if (direction && container.animate && !document.documentElement.hasAttribute('data-motion-off')) {
      container.animate([{transform:'translateX(' + (direction > 0 ? 16 : -16) + 'px)'}, {transform:'translateX(0)'}],
        {duration:180, easing:'ease-out'});
    }
  }
  function restore(key, container) {
    const previous = positions.get(key);
    const button = previous && Array.from(container.querySelectorAll('button')).find(b => b.dataset.key === previous.trigger);
    if (button) {
      const group = button.closest('details');
      if (group && !group.open) {
        group.classList.add('restoring-details');
        group.open = true;
        requestAnimationFrame(() => {
          if (button.isConnected && group.open && container.closest('.view.active')) {
            button.focus({preventScroll:true});
            window.scrollTo({top:previous.y,behavior:'instant'});
          }
          group.classList.remove('restoring-details');
        });
      }
      button.focus({preventScroll:true});
    }
    else focusHeading(container);
    window.scrollTo({top:previous?.y || 0, behavior:'instant'});
  }
  return {remember, enter, restore};
}
