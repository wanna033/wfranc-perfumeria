const products = Array.isArray(window.PRODUCTS) ? window.PRODUCTS : [];
const money = value => '$' + new Intl.NumberFormat('es-CO').format(value);
const normalize = value => value.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const grid = document.getElementById('productGrid');
const search = document.getElementById('searchInput');
const sort = document.getElementById('sortSelect');
const more = document.getElementById('showMore');
const empty = document.getElementById('emptyState');
let section = 'Todas';
let brand = null;
let visible = 24;
let visibleBrands = 12;
let activeProduct = null;
let bag = [];
try { bag = JSON.parse(localStorage.getItem('wfranc-bag') || '[]').filter(id => products.some(p => p.id === id)); } catch { bag = []; }

function selectedProducts() {
  const term = normalize(search.value.trim());
  const items = products.filter(p => (section === 'Todas' || p.section === section) && (!brand || p.brand === brand) && (!term || normalize(`${p.name} ${p.brand || ''}`).includes(term)));
  if (sort.value === 'low') items.sort((a, b) => a.price - b.price || a.page - b.page);
  if (sort.value === 'high') items.sort((a, b) => b.price - a.price || a.page - b.page);
  if (sort.value === 'az') items.sort((a, b) => a.name.localeCompare(b.name, 'es'));
  return items;
}

function createCard(p) {
  const card = document.createElement('article');
  card.className = 'card';
  const imageWrap = document.createElement('button'); imageWrap.className = 'card-image'; imageWrap.type = 'button'; imageWrap.setAttribute('aria-label', `Ver detalles de ${p.name}`); imageWrap.addEventListener('click', () => openProduct(p));
  const img = document.createElement('img'); img.src = p.image || 'assets/favicon.png'; img.alt = p.name; img.loading = 'lazy';
  imageWrap.append(img);
  const body = document.createElement('div'); body.className = 'card-body';
  const kicker = document.createElement('p'); kicker.className = 'card-kicker'; kicker.textContent = `Perfumería ${p.section.toLowerCase()}`;
  const title = document.createElement('h3'); const titleButton = document.createElement('button'); titleButton.type = 'button'; titleButton.className = 'card-title-button'; titleButton.textContent = p.name; titleButton.addEventListener('click', () => openProduct(p)); title.append(titleButton);
  const bottom = document.createElement('div'); bottom.className = 'card-bottom';
  const price = document.createElement('strong'); price.className = 'card-price'; price.textContent = money(p.price);
  const add = document.createElement('button'); add.className = 'add-button'; add.type = 'button'; add.textContent = '+'; add.setAttribute('aria-label', `Agregar ${p.name} a mi selección`);
  add.addEventListener('click', () => { bag.push(p.id); saveBag(); openBag(); });
  bottom.append(price, add); body.append(kicker, title, bottom); card.append(imageWrap, body);
  return card;
}

function render() {
  const items = selectedProducts();
  grid.replaceChildren(...items.slice(0, visible).map(createCard));
  document.getElementById('resultCount').textContent = `${items.length} fragancias`;
  empty.hidden = items.length !== 0;
  more.hidden = visible >= items.length;
  document.getElementById('brandSelection').hidden = !brand;
  document.getElementById('selectedBrand').textContent = brand || '';
}

const brands = [...new Set(products.map(p => p.brand || 'Otras fragancias'))].sort((a, b) => a.localeCompare(b, 'es'));
function renderBrands() {
  const term = normalize(document.getElementById('brandSearch').value.trim());
  const matches = brands.filter(name => normalize(name).includes(term));
  const shown = term ? matches : matches.slice(0, visibleBrands);
  const holder = document.getElementById('brandGrid');
  holder.replaceChildren(...shown.map(name => {
    const subset = products.filter(p => (p.brand || 'Otras fragancias') === name);
    const tile = document.createElement('button'); tile.className = 'brand-tile'; tile.type = 'button'; tile.setAttribute('aria-label', `Ver ${subset.length} fragancias de ${name}`);
    const image = document.createElement('img'); image.src = subset[0].image; image.alt = ''; image.loading = 'lazy';
    const info = document.createElement('span'); info.className = 'brand-tile-info';
    const heading = document.createElement('strong'); heading.textContent = name;
    const count = document.createElement('small'); count.textContent = `${subset.length} fragancias  ↗`;
    info.append(heading, count); tile.append(image, info);
    tile.addEventListener('click', () => { brand = name; section = 'Todas'; search.value = ''; visible = 24; document.querySelectorAll('.filter').forEach(b => b.classList.toggle('active', b.dataset.section === 'Todas')); render(); document.getElementById('catalogo').scrollIntoView({behavior:'smooth'}); });
    return tile;
  }));
  document.getElementById('brandCount').textContent = `${matches.length} marcas`;
  document.getElementById('showBrands').hidden = !!term || visibleBrands >= brands.length;
}

function openProduct(p, updateUrl = true) {
  activeProduct = p;
  document.getElementById('detailImage').src = p.image;
  document.getElementById('detailImage').alt = p.name;
  document.getElementById('detailCategory').textContent = `Perfumería ${p.section.toLowerCase()}`;
  document.getElementById('detailBrand').textContent = p.brand || 'W’FRANC';
  document.getElementById('detailName').textContent = p.name;
  document.getElementById('detailPrice').textContent = money(p.price);
  document.getElementById('detailVolume').textContent = p.volumeMl ? `${p.volumeMl} ml` : 'No indicada en el catálogo';
  document.getElementById('detailConcentration').textContent = p.concentration || 'No indicada en el catálogo';
  document.getElementById('detailSource').textContent = `Referencia del catálogo · página ${p.page}. Réplica 1.1. Imagen de referencia.`;
  const message = `Hola, W’FRANC. Quisiera conocer el aroma, la presentación y disponibilidad de ${p.name} (${money(p.price)}).`;
  document.getElementById('detailWhatsapp').href = `https://wa.me/573102035327?text=${encodeURIComponent(message)}`;
  document.getElementById('productDialog').hidden = false;
  document.getElementById('productBackdrop').hidden = false;
  document.body.style.overflow = 'hidden';
  document.getElementById('closeProduct').focus();
  if (updateUrl && location.protocol !== 'file:') { const url = new URL(location.href); url.searchParams.set('producto', p.id); history.pushState(null, '', url); }
}
function closeProduct(updateUrl = true) {
  document.getElementById('productDialog').hidden = true;
  document.getElementById('productBackdrop').hidden = true;
  document.body.style.overflow = '';
  activeProduct = null;
  if (updateUrl && location.protocol !== 'file:') { const url = new URL(location.href); url.searchParams.delete('producto'); history.replaceState(null, '', url); }
}

function saveBag() { localStorage.setItem('wfranc-bag', JSON.stringify(bag)); renderBag(); }
function renderBag() {
  const holder = document.getElementById('bagItems');
  holder.replaceChildren();
  document.getElementById('bagCount').textContent = bag.length;
  document.getElementById('bagTotal').textContent = money(bag.reduce((sum, id) => sum + (products.find(p => p.id === id)?.price || 0), 0));
  document.getElementById('sendBag').disabled = bag.length === 0;
  if (!bag.length) { const p = document.createElement('p'); p.className = 'bag-empty'; p.textContent = 'Aún no has agregado fragancias. Explora el catálogo y crea tu selección.'; holder.append(p); return; }
  bag.forEach((id, index) => {
    const p = products.find(item => item.id === id); if (!p) return;
    const item = document.createElement('div'); item.className = 'bag-item';
    const img = document.createElement('img'); img.src = p.image || 'assets/favicon.png'; img.alt = '';
    const info = document.createElement('div'); const title = document.createElement('h3'); title.textContent = p.name; const price = document.createElement('strong'); price.textContent = money(p.price); info.append(title, price);
    const remove = document.createElement('button'); remove.type = 'button'; remove.textContent = 'Quitar'; remove.setAttribute('aria-label', `Quitar ${p.name}`); remove.addEventListener('click', () => { bag.splice(index, 1); saveBag(); });
    item.append(img, info, remove); holder.append(item);
  });
}
function openBag() { document.getElementById('bagDrawer').hidden = false; document.getElementById('drawerBackdrop').hidden = false; document.body.style.overflow = 'hidden'; document.getElementById('closeBag').focus(); }
function closeBag() { document.getElementById('bagDrawer').hidden = true; document.getElementById('drawerBackdrop').hidden = true; document.body.style.overflow = ''; document.getElementById('bagButton').focus(); }

search.addEventListener('input', () => { visible = 24; render(); });
sort.addEventListener('change', () => { visible = 24; render(); });
document.querySelectorAll('.filter').forEach(button => button.addEventListener('click', () => { section = button.dataset.section; brand = null; visible = 24; document.querySelectorAll('.filter').forEach(b => b.classList.toggle('active', b === button)); render(); }));
more.addEventListener('click', () => { visible += 24; render(); });
document.getElementById('resetButton').addEventListener('click', () => { search.value = ''; section = 'Todas'; brand = null; visible = 24; document.querySelectorAll('.filter').forEach(b => b.classList.toggle('active', b.dataset.section === section)); render(); });
document.getElementById('clearBrand').addEventListener('click', () => { brand = null; visible = 24; render(); });
document.getElementById('brandSearch').addEventListener('input', renderBrands);
document.getElementById('showBrands').addEventListener('click', () => { visibleBrands = brands.length; renderBrands(); });
document.getElementById('bagButton').addEventListener('click', openBag);
document.getElementById('closeBag').addEventListener('click', closeBag);
document.getElementById('drawerBackdrop').addEventListener('click', closeBag);
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (!document.getElementById('productDialog').hidden) closeProduct(); else if (!document.getElementById('bagDrawer').hidden) closeBag(); } });
document.getElementById('closeProduct').addEventListener('click', () => closeProduct());
document.getElementById('productBackdrop').addEventListener('click', () => closeProduct());
document.getElementById('detailAdd').addEventListener('click', () => { if (!activeProduct) return; bag.push(activeProduct.id); saveBag(); closeProduct(); openBag(); });
document.getElementById('detailShare').addEventListener('click', async () => { if (!activeProduct) return; const button = document.getElementById('detailShare'); const url = new URL(location.href); url.searchParams.set('producto', activeProduct.id); try { await navigator.clipboard.writeText(url.toString()); button.textContent = 'Enlace copiado ✓'; setTimeout(() => button.textContent = 'Copiar enlace de esta fragancia', 2500); } catch { button.textContent = 'No se pudo copiar'; } });
window.addEventListener('popstate', () => { const id = new URL(location.href).searchParams.get('producto'); const p = products.find(item => item.id === id); if (p) openProduct(p, false); else if (!document.getElementById('productDialog').hidden) closeProduct(false); });
document.getElementById('sendBag').addEventListener('click', () => {
  if (!bag.length) return;
  const lines = bag.map((id, i) => { const p = products.find(item => item.id === id); return `${i + 1}. ${p.name} — ${money(p.price)}`; });
  const total = bag.reduce((sum, id) => sum + products.find(p => p.id === id).price, 0);
  const message = `Hola, W’FRANC. Quisiera consultar disponibilidad de estas fragancias:\n\n${lines.join('\n')}\n\nTotal estimado: ${money(total)}. Gracias.`;
  window.open(`https://wa.me/573102035327?text=${encodeURIComponent(message)}`, '_blank', 'noopener');
});
document.getElementById('year').textContent = new Date().getFullYear();
render(); renderBag(); renderBrands();
const initialId = new URL(location.href).searchParams.get('producto');
const initialProduct = products.find(p => p.id === initialId);
if (initialProduct) openProduct(initialProduct, false);
