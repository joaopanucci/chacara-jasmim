/* ===== CONFIGURAÇÃO — edite aqui ===== */
// WhatsApp comercial: DDI + DDD + número, somente dígitos.
const WHATSAPP = '5567993030828';
// Datas confirmadas (pagas), no formato 'AAAA-MM-DD'. Ex.: ['2027-01-16']
const DATAS_RESERVADAS = [];
// Pré-reservas: a data volta a ficar livre sozinha quando o prazo "ate" vence.
// Ex.: [{ data: '2027-01-23', ate: '2027-01-05T18:00' }]
const PRE_RESERVAS = [];
/* ===================================== */

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);
const whatsLink = (text) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;

$('#year').textContent = new Date().getFullYear();
$$('[data-whats]').forEach((a) => { a.href = whatsLink(a.dataset.whats); });

/* Cabeçalho e menu */
const header = $('.site-header');
const toggle = $('#menu-toggle');
const nav = $('#main-nav');

function setMenu(open) {
  nav.classList.toggle('open', open);
  header.classList.toggle('menu-open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
}
toggle.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); toggle.focus(); }
});
document.addEventListener('click', (e) => { if (!header.contains(e.target)) setMenu(false); });

const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 30);
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

/* Animações ao rolar e item ativo do menu */
if ('IntersectionObserver' in window) {
  const reveal = new IntersectionObserver((entries) => {
    entries.filter((e) => e.isIntersecting).forEach((entry, i) => {
      entry.target.style.transitionDelay = `${i * 90}ms`;
      entry.target.classList.add('visible');
      reveal.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -40px' });
  $$('.reveal').forEach((el) => reveal.observe(el));

  const spy = new IntersectionObserver((entries) => {
    entries.filter((e) => e.isIntersecting).forEach((entry) => {
      nav.querySelectorAll('a:not(.nav-cta)').forEach((a) => {
        a.classList.toggle('active', a.hash === `#${entry.target.id}`);
      });
    });
  }, { rootMargin: '-45% 0px -50%' });
  $$('main > section').forEach((section) => spy.observe(section));
} else {
  $$('.reveal').forEach((el) => el.classList.add('visible'));
}

/* Calendário */
const now = new Date();
const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
const firstMonth = new Date(today.getFullYear(), today.getMonth(), 1);
const lastMonth = new Date(today.getFullYear(), today.getMonth() + 18, 1);
let shown = firstMonth;
let selected = null;

const daysEl = $('#calendar-days');
const selectedEl = $('#selected-date');
const prev = $('#prev-month');
const next = $('#next-month');
const longDate = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const monthName = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' });
const dateKey = (d) => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');

function dateStatus(key) {
  if (DATAS_RESERVADAS.includes(key)) return 'busy';
  if (PRE_RESERVAS.some((p) => p.data === key && new Date(p.ate) > new Date())) return 'hold';
  return 'free';
}

function renderCalendar() {
  $('#calendar-month').textContent = monthName.format(shown);
  prev.disabled = shown <= firstMonth;
  next.disabled = shown >= lastMonth;
  daysEl.replaceChildren();

  const offset = shown.getDay();
  const count = new Date(shown.getFullYear(), shown.getMonth() + 1, 0).getDate();
  for (let i = 0; i < offset; i++) daysEl.appendChild(document.createElement('span'));

  for (let n = 1; n <= count; n++) {
    const date = new Date(shown.getFullYear(), shown.getMonth(), n);
    const key = dateKey(date);
    const status = dateStatus(key);
    const isSelected = selected !== null && key === dateKey(selected);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'calendar-day';
    button.textContent = n;
    button.dataset.date = key;
    button.disabled = date < today || status !== 'free';
    if (date >= today && status !== 'free') button.classList.add(status);
    if (key === dateKey(today)) button.classList.add('today');
    if (isSelected) button.classList.add('selected');
    button.setAttribute('aria-pressed', String(isSelected));
    const suffix = status === 'busy' ? ' (reservada)' : status === 'hold' ? ' (pré-reservada)' : '';
    button.setAttribute('aria-label', longDate.format(date) + suffix);
    button.addEventListener('click', () => {
      selected = date;
      selectedEl.textContent = `Data escolhida: ${longDate.format(date)}`;
      selectedEl.classList.add('filled');
      setStatus('');
      renderCalendar();
      daysEl.querySelector(`[data-date="${key}"]`).focus({ preventScroll: true });
    });
    daysEl.appendChild(button);
  }
}
const changeMonth = (step) => { shown = new Date(shown.getFullYear(), shown.getMonth() + step, 1); renderCalendar(); };
prev.addEventListener('click', () => changeMonth(-1));
next.addEventListener('click', () => changeMonth(1));

/* Formulário */
const form = $('#booking-form');
const statusEl = $('#form-status');
function setStatus(text, type = '') {
  statusEl.textContent = text;
  statusEl.className = `form-status ${type}`;
}

$('#booking-phone').addEventListener('input', (e) => {
  let digits = e.target.value.replace(/\D/g, '');
  // Preenchimento automático pode trazer o 55 do país.
  if (digits.length > 11 && digits.startsWith('55')) digits = digits.slice(2);
  digits = digits.slice(0, 11);
  const split = digits.length > 10 ? 7 : 6;
  let value = digits;
  if (digits.length > 2) value = `(${digits.slice(0, 2)}) ${digits.slice(2, split)}`;
  if (digits.length > split) value += `-${digits.slice(split)}`;
  e.target.value = value;
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!selected || selected < today || dateStatus(dateKey(selected)) !== 'free') {
    setStatus('Selecione uma data disponível no calendário.', 'error');
    return;
  }
  const data = new FormData(form);
  const name = data.get('name').trim();
  if (!name) { setStatus('Informe seu nome.', 'error'); $('#booking-name').focus(); return; }

  const url = whatsLink([
    'Olá! Gostaria de fazer uma pré-reserva na Chácara Jasmim.',
    '',
    `Data: ${longDate.format(selected)}`,
    `Nome: ${name}`,
    `Telefone: ${data.get('phone')}`,
    `Ocasião: ${data.get('event_type')}`,
    `Pessoas: ${data.get('guest_count')}`,
    `Detalhes: ${data.get('message').trim() || 'Não informado'}`,
    '',
    'Estou ciente de que a pré-reserva vale por 24 horas e é confirmada mediante pagamento.'
  ].join('\n'));

  window.open(url, '_blank', 'noopener');
  setStatus('Agora é só enviar a mensagem no WhatsApp. Não abriu? ', 'success');
  const link = Object.assign(document.createElement('a'), { href: url, target: '_blank', rel: 'noopener', textContent: 'Toque aqui.' });
  statusEl.appendChild(link);
});

renderCalendar();

/* Galeria ampliada */
const lightbox = $('#lightbox');
const items = [...$$('.gallery-item')];
let current = 0;

function showPhoto(index) {
  current = (index + items.length) % items.length;
  const item = items[current];
  const caption = item.querySelector('span').textContent;
  $('#lb-img').src = item.dataset.full;
  $('#lb-img').alt = item.querySelector('img').alt;
  $('#lb-caption').textContent = `${caption} · ${current + 1}/${items.length}`;
}
items.forEach((item, i) => item.addEventListener('click', () => {
  showPhoto(i);
  lightbox.showModal();
  document.body.classList.add('no-scroll');
}));
lightbox.addEventListener('close', () => document.body.classList.remove('no-scroll'));
$('.lb-close').addEventListener('click', () => lightbox.close());
$('.lb-prev').addEventListener('click', () => showPhoto(current - 1));
$('.lb-next').addEventListener('click', () => showPhoto(current + 1));
lightbox.addEventListener('click', (e) => { if (e.target === lightbox) lightbox.close(); });
lightbox.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') showPhoto(current - 1);
  if (e.key === 'ArrowRight') showPhoto(current + 1);
});
let touchX = null;
lightbox.addEventListener('touchstart', (e) => { touchX = e.changedTouches[0].clientX; }, { passive: true });
lightbox.addEventListener('touchend', (e) => {
  const delta = e.changedTouches[0].clientX - touchX;
  if (Math.abs(delta) > 50) showPhoto(current + (delta < 0 ? 1 : -1));
}, { passive: true });

/* Copiar endereço */
$('#copy-address').addEventListener('click', async (e) => {
  const button = e.currentTarget;
  try {
    await navigator.clipboard.writeText($('#address').innerText.replace(/\n/g, ', '));
    button.textContent = 'Endereço copiado ✓';
  } catch {
    button.textContent = 'Selecione e copie o texto';
  }
  setTimeout(() => { button.textContent = 'Copiar endereço'; }, 2500);
});
