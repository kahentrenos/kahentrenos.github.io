const header = document.querySelector('.site-header');
const menu = header.querySelector('.menu-toggle');
const nav = header.querySelector('#main-nav');
const narrow = window.matchMedia('(max-width: 940px)');

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  nav.hidden = narrow.matches && !open;
}

function configureMenu() {
  menu.hidden = !narrow.matches;
  setMenu(false);
}

configureMenu();
narrow.addEventListener('change', configureMenu);
menu.addEventListener('click', () => {
  setMenu(nav.hidden);
  if (!nav.hidden) nav.querySelector('a').focus();
});
document.addEventListener('click', event => {
  if (narrow.matches && !nav.hidden && !menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && narrow.matches && !nav.hidden) {
    setMenu(false);
    menu.focus();
  }
});
header.addEventListener('focusout', event => {
  if (narrow.matches && event.relatedTarget && !header.contains(event.relatedTarget)) setMenu(false);
});

const sections = [...header.querySelectorAll('nav a, .contact-link')].map(link => ({
  link,
  section: document.querySelector(link.hash)
})).reverse();
let activeLink = header.querySelector('[aria-current]');

function markSection() {
  const marker = header.offsetHeight + window.innerHeight * .18;
  const atEnd = Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight - 1;
  const current = sections.find(item => atEnd || item.section.getBoundingClientRect().top <= marker);
  if (!current || current.link === activeLink) return;
  activeLink.removeAttribute('aria-current');
  activeLink = current.link;
  activeLink.setAttribute('aria-current', 'location');
}

window.addEventListener('scroll', markSection, { passive: true });
window.addEventListener('resize', markSection);
window.addEventListener('pageshow', markSection);
markSection();

if ('IntersectionObserver' in window) {
  const entrance = new IntersectionObserver(entries => {
    for (const entry of entries) {
      entry.target.classList.toggle('in-view', entry.isIntersecting);
    }
  }, { rootMargin: '0px 0px -80px 0px' });

  document.querySelectorAll('#aboutUs, #portfolio').forEach(section => entrance.observe(section));
}

// Sem JavaScript, a lista inteira e os links diretos das imagens permanecem disponíveis.
const bar = document.querySelector('.gallery-bar');
const filters = bar.querySelectorAll('[data-filter]');
const counter = bar.querySelector('.count');
const gallery = document.querySelector('.gallery');
const photos = [...gallery.children];
const more = document.querySelector('.more');
const batch = 6;
let selection = photos;
let limit = batch;

// A largura proporcional mantém os recortes da mesma linha com alturas iguais.
for (const photo of photos) {
  if (photo.dataset.category !== 'materias') continue;
  const image = photo.querySelector('img');
  photo.style.setProperty('--ratio', image.getAttribute('width') / image.getAttribute('height'));
}

function renderGallery() {
  const visible = selection.slice(0, limit);
  for (const photo of photos) photo.hidden = !visible.includes(photo);
  more.hidden = visible.length === selection.length;
  counter.textContent = `${visible.length} de ${selection.length} fotos`;
}

bar.hidden = false;
renderGallery();
for (const filter of filters) {
  filter.addEventListener('click', () => {
    if (filter.getAttribute('aria-pressed') === 'true') return;
    for (const button of filters) button.setAttribute('aria-pressed', String(button === filter));
    const category = filter.dataset.filter;
    selection = photos.filter(photo => category === 'all' || photo.dataset.category === category);
    gallery.classList.toggle('articles', category === 'materias');
    limit = category === 'materias' ? selection.length : batch;
    renderGallery();
  });
}

more.addEventListener('click', () => {
  const firstNew = selection[limit];
  limit += batch;
  renderGallery();
  firstNew.querySelector('a').focus({ preventScroll: true });
  firstNew.scrollIntoView({ block: 'nearest' });
});

const viewer = document.querySelector('.viewer');
const displayImage = viewer.querySelector('img');
const caption = viewer.querySelector('figcaption');
const position = viewer.querySelector('.position');
const photoArea = viewer.querySelector('.photo-area');
const zoomButton = viewer.querySelector('.zoom');
let currentPhoto = 0;

function resetZoom() {
  photoArea.classList.remove('zoomed');
  displayImage.style.removeProperty('width');
  photoArea.scrollTo(0, 0);
  zoomButton.setAttribute('aria-pressed', 'false');
}

function toggleZoom(event) {
  if (photoArea.classList.contains('zoomed')) return resetZoom();
  if (!displayImage.naturalWidth) return;
  const { width, height } = displayImage.getBoundingClientRect();
  const x = event.target === displayImage ? event.offsetX : width / 2;
  const y = event.target === displayImage ? event.offsetY : height / 2;
  displayImage.style.width = width * 3 + 'px';
  photoArea.classList.add('zoomed');
  photoArea.scrollTo(x * 3 - photoArea.clientWidth / 2, y * 3 - photoArea.clientHeight / 2);
  zoomButton.setAttribute('aria-pressed', 'true');
}

zoomButton.addEventListener('click', toggleZoom);
// No celular, a rolagem nativa permite explorar a imagem ampliada.
let drag;
displayImage.draggable = false;
displayImage.addEventListener('pointerdown', event => {
  drag = null;
  if (event.pointerType !== 'mouse' || event.button !== 0 || !photoArea.classList.contains('zoomed')) return;
  displayImage.setPointerCapture(event.pointerId);
  drag = { x: event.clientX, y: event.clientY, left: photoArea.scrollLeft, top: photoArea.scrollTop };
});
displayImage.addEventListener('pointermove', event => {
  if (!drag || !displayImage.hasPointerCapture(event.pointerId)) return;
  const dx = event.clientX - drag.x;
  const dy = event.clientY - drag.y;
  if (!drag.moved && Math.hypot(dx, dy) < 4) return;
  drag.moved = true;
  photoArea.scrollTo(drag.left - dx, drag.top - dy);
});
displayImage.addEventListener('click', event => {
  if (!drag?.moved) toggleZoom(event);
  drag = null;
});
window.addEventListener('resize', resetZoom);

function showPhoto(index) {
  resetZoom();
  currentPhoto = (index + selection.length) % selection.length;
  const photo = selection[currentPhoto];
  const image = photo.querySelector('img');
  displayImage.src = image.src;
  displayImage.alt = image.alt;
  displayImage.className = image.className;
  caption.textContent = photo.querySelector('.caption').textContent;
  position.textContent = `${currentPhoto + 1} / ${selection.length}`;
}

gallery.addEventListener('click', event => {
  const link = event.target.closest('a');
  if (!link || !viewer.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  showPhoto(selection.indexOf(link.parentElement));
  viewer.showModal();
});

viewer.querySelector('.close').addEventListener('click', () => viewer.close());
viewer.querySelector('.prev').addEventListener('click', () => showPhoto(currentPhoto - 1));
viewer.querySelector('.next').addEventListener('click', () => showPhoto(currentPhoto + 1));
viewer.addEventListener('click', event => {
  if (event.target === viewer) viewer.close();
});
viewer.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') showPhoto(currentPhoto - 1);
  if (event.key === 'ArrowRight') showPhoto(currentPhoto + 1);
});

let touchStart;
viewer.addEventListener('touchstart', event => {
  touchStart = !photoArea.classList.contains('zoomed') && event.touches.length === 1 ? event.touches[0] : null;
}, { passive: true });
// Evita que o navegador interprete o deslize horizontal como uma rolagem inercial.
viewer.addEventListener('touchmove', event => {
  if (!touchStart || !event.cancelable) return;
  const finger = event.touches[0];
  if (Math.abs(finger.clientX - touchStart.clientX) > Math.abs(finger.clientY - touchStart.clientY)) {
    event.preventDefault();
  }
}, { passive: false });
viewer.addEventListener('touchend', event => {
  if (!touchStart) return;
  const dx = event.changedTouches[0].clientX - touchStart.clientX;
  const dy = event.changedTouches[0].clientY - touchStart.clientY;
  if (Math.abs(dx) > 48 && Math.abs(dx) > 1.5 * Math.abs(dy)) {
    showPhoto(currentPhoto + (dx < 0 ? 1 : -1));
  }
  touchStart = null;
});

// A segunda faixa começa exatamente onde termina a primeira.
const ticker = document.querySelector('.ticker');
const repeat = ticker.querySelector('.fields').cloneNode(true);
const toggle = ticker.querySelector('button');
repeat.setAttribute('aria-hidden', 'true');
ticker.querySelector('.ticker-track').append(repeat);
toggle.hidden = false;
ticker.classList.add("animated");
toggle.addEventListener('click', () => {
  const paused = ticker.classList.toggle('paused');
  toggle.setAttribute('aria-label', (paused ? 'Retomar' : 'Pausar') + ' animação das áreas de atuação');
});
