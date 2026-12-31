const menu = document.querySelector('#menu');
const more = document.querySelector('.more');
const header = document.querySelector('header');
function setMenu(open) {
  menu.setAttribute('aria-expanded',String(open));
  menu.setAttribute('aria-label',open ? 'Close menu' : 'Open menu');
  more.open = false;
}
menu.onclick = () => setMenu(menu.getAttribute('aria-expanded') !== 'true');
document.addEventListener('click', e => {
  if (!header.contains(e.target) || e.target.closest('a')) setMenu(false);
});
header.addEventListener('focusout', e => {
  if (!e.relatedTarget) return;
  if (!header.contains(e.relatedTarget)) setMenu(false);
  else if (!more.contains(e.relatedTarget)) more.open = false;
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (more.open) {
    more.open = false;
    more.querySelector('summary').focus();
  } else if (menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries=>{
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('playing');
      observer.unobserve(entry.target);
    }
  });
  document.querySelectorAll('.sound, .chapter, #about, .columns section').forEach(el=>observer.observe(el));
}
