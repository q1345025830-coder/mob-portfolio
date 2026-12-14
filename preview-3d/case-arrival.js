(() => {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // Declare the opt-in before external styles arrive on a cold navigation.
  const navigation = document.createElement('style');
  navigation.textContent = '@media (prefers-reduced-motion: no-preference) { @view-transition { navigation: auto; } }';
  document.head.append(navigation);
  const nav = performance.getEntriesByType('navigation')[0];
  if (nav?.type === 'back_forward' || document.referrer.startsWith(location.origin + '/')) {
    root.dataset.mobArrival = 'settled';
  }
  // A skipped cross-document animation must leave ordinary navigation usable.
  function handleTransitionCancellation(event) {
    const transition = event.viewTransition;
    if (!transition) return;
    transition.ready.catch(() => {});
    transition.updateCallbackDone.catch(() => {});
    transition.finished.catch(() => {});
  }
  window.addEventListener('pageswap', handleTransitionCancellation);
  window.addEventListener('pagereveal', handleTransitionCancellation);
  addEventListener('pagereveal', e => {
    const transition = e.viewTransition;
    if (!transition) return;
    root.dataset.mobArrival = 'settled';
    if (reduced.matches) transition.skipTransition();
  });
  function upgradeHero() {
    const hero = document.querySelector('img[data-entry-srcset]');
    if (!hero) {
      if (document.readyState === 'loading') addEventListener('DOMContentLoaded', upgradeHero, { once: true });
      return;
    }
    const width = hero.clientWidth || innerWidth;
    const useMedium = width * devicePixelRatio <= 896;
    if (useMedium && !hero.dataset.entryMedium) return;
    const upgrade = () => {
      const next = new Image();
      next.fetchPriority = 'low';
      if (!useMedium) {
        next.sizes = hero.dataset.entrySizes;
        next.srcset = hero.dataset.entrySrcset;
      }
      next.src = useMedium ? hero.dataset.entryMedium : hero.dataset.entrySrc;
      next.decode().then(() => {
        hero.sizes = next.sizes;
        hero.srcset = next.srcset;
        hero.src = next.src;
      }, () => {});
    };
    // Keep the light rendition on screen while the responsive image is decoded.
    if (hero.complete && hero.naturalWidth) upgrade();
    else {
      hero.addEventListener('load', upgrade, { once: true });
      hero.addEventListener('error', upgrade, { once: true });
    }
  }

  upgradeHero();
})();
