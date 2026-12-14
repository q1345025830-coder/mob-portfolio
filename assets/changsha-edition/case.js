(() => {
  const article = document.querySelector('html[data-cz-edition] .cz-case');
  const main = document.getElementById('main');
  const dialog = document.querySelector('dialog.lightbox');
  if (!article || !main || !dialog || new URLSearchParams(location.search).get('lang') === 'en') return;
  const nativeButtons = new Map(
    Array.from(main.querySelectorAll('.zoom-trigger[data-index]'), button => [button.dataset.index, button])
  );
  if (nativeButtons.size !== 8) return;

  article.addEventListener('click', event => {
    const link = event.target.closest('a[data-photo]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const original = nativeButtons.get(link.dataset.photo);
    if (!original || dialog.open) return;
    original.click();
    if (!dialog.open) return;
    event.preventDefault();
    dialog.addEventListener('close', () => link.focus({preventScroll: true}), {once: true});
  });

  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('cz-in-view');
        observer.unobserve(entry.target);
      }
    }, {threshold: .22});
    article.querySelectorAll('.cz-heading').forEach(heading => observer.observe(heading));
  }
})();

