// Config
const ADMIN_HASH = "e7c3b3d0f6f0e6d5d1c3b9f1a2e3d4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a"; // placeholder (sha-256 of admin1983) - will be set below
const PAGE_SIZE = 12;

// Elements
const articulosGrid = document.getElementById('articulos');
const searchInput = document.getElementById('searchInput');
const categoryFilter = document.getElementById('categoryFilter');
const minPrice = document.getElementById('minPrice');
const maxPrice = document.getElementById('maxPrice');
const sortBy = document.getElementById('sortBy');
const paginationEl = document.getElementById('pagination');

// Admin
const adminBtn = document.getElementById('adminBtn');
const adminOverlay = document.getElementById('adminOverlay');
const closeAdmin = document.getElementById('closeAdmin');
const loginBox = document.getElementById('loginBox');
const loginBtn = document.getElementById('loginBtn');
const adminPassword = document.getElementById('adminPassword');
const panelBox = document.getElementById('panelBox');
const itemForm = document.getElementById('itemForm');
const adminList = document.getElementById('adminList');
const logoutBtn = document.getElementById('logoutBtn');
const deleteBtn = document.getElementById('deleteBtn');
const cancelBtn = document.getElementById('cancelBtn');
const imageFile = document.getElementById('imageFile');
const previewImg = document.getElementById('previewImg');

let deferredPrompt;
let currentPage = 0;
let allItems = [];

// Actual ADMIN_HASH corresponde al SHA-256 de "admin1983"
// Calculemos y setéalo dinámicamente (browser crypto)
(async ()=>{
  const encoder = new TextEncoder();
  const data = encoder.encode('admin1983');
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b=>b.toString(16).padStart(2,'0')).join('');
  window.ADMIN_HASH = hashHex;
})();

// PWA install
const installBtn = document.getElementById('installBtn');
window.addEventListener('beforeinstallprompt', (e)=>{ e.preventDefault(); deferredPrompt = e; installBtn.style.display='inline-block'; });
installBtn.addEventListener('click', async ()=>{ if(!deferredPrompt) return; deferredPrompt.prompt(); await deferredPrompt.userChoice; deferredPrompt=null; installBtn.style.display='none'; });

if('serviceWorker' in navigator) navigator.serviceWorker.register('service-worker.js').catch(()=>{});

// Helper: fetch items from Google Sheets via Apps Script
async function fetchItems(){ try{ const res = await fetch(API_URL); const json = await res.json(); return json || []; }catch(e){ console.error(e); return []; } }

async function postAction(action, payload){ try{ await fetch(API_URL + '?action=' + action, { method:'POST', body: JSON.stringify(payload), headers:{'Content-Type':'application/json'} }); }catch(e){ console.error(e); } }

// Filtering, sorting, pagination
async function getFiltered(){
  const txt = searchInput.value.trim().toLowerCase();
  const cat = categoryFilter.value;
  const min = parseFloat(minPrice.value) || -Infinity;
  const max = parseFloat(maxPrice.value) || Infinity;
  const sort = sortBy.value;
  let items = allItems.slice();

  items = items.filter(it=>{
    const matchesText = it.titulo.toLowerCase().includes(txt) || (it.autor||'').toLowerCase().includes(txt);
    const matchesCat = !cat || it.autor === cat;
    const price = parseFloat(it.precio) || 0;
    const matchesPrice = price >= min && price <= max;
    return matchesText && matchesCat && matchesPrice;
  });

  if(sort==='price_asc') items.sort((a,b)=>parseFloat(a.precio)-parseFloat(b.precio));
  if(sort==='price_desc') items.sort((a,b)=>parseFloat(b.precio)-parseFloat(a.precio));
  if(sort==='name_asc') items.sort((a,b)=>a.titulo.localeCompare(b.titulo));

  return items;
}

async function render(){
  allItems = await fetchItems();
  populateCategories(allItems);
  const filtered = await getFiltered();
  const total = filtered.length;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if(currentPage >= pages) currentPage = pages - 1;
  const start = currentPage * PAGE_SIZE;
  const pageItems = filtered.slice(start, start + PAGE_SIZE);

  articulosGrid.innerHTML = '';
  if(pageItems.length===0) articulosGrid.innerHTML = '<p>No hay artículos</p>';
  pageItems.forEach(it=>{
    const c = document.createElement('div');
    c.className='card';
    c.innerHTML = `<img src="${it.img||'icons/icon-192.png'}" alt="${it.titulo}"><h3>${it.titulo}</h3><p>${it.autor||''}</p><div class="price">$${it.precio}</div>`;
    articulosGrid.appendChild(c);
  });

  // pagination controls
  paginationEl.innerHTML = '';
  for(let i=0;i<pages;i++){
    const btn = document.createElement('button');
    btn.textContent = (i+1).toString();
    if(i===currentPage) btn.disabled=true;
    btn.addEventListener('click', ()=>{ currentPage = i; render(); });
    paginationEl.appendChild(btn);
  }

  renderAdminList();
}

function populateCategories(items){
  const cats = [...new Set(items.map(x=>x.autor).filter(x=>x))];
  categoryFilter.innerHTML = '<option value="">Todas las categorías</option>' + cats.map(c=>`<option value="${c}">${c}</option>`).join('');
}

// Search / filter events
[searchInput, categoryFilter, minPrice, maxPrice, sortBy].forEach(el=>el.addEventListener('input', ()=>{ currentPage = 0; render(); }));

// Admin UI
adminBtn.onclick = ()=>{ adminOverlay.classList.remove('hidden'); };
closeAdmin.onclick = ()=>{ adminOverlay.classList.add('hidden'); resetForm(); };
logoutBtn.onclick = ()=>{ adminOverlay.classList.add('hidden'); resetForm(); };

loginBtn.onclick = async ()=>{
  const pass = adminPassword.value || '';
  const encoder = new TextEncoder();
  const hashBuf = await crypto.subtle.digest('SHA-256', encoder.encode(pass));
  const hashHex = Array.from(new Uint8Array(hashBuf)).map(b=>b.toString(16).padStart(2,'0')).join('');
  if(hashHex === window.ADMIN_HASH){
    document.getElementById('loginBox').style.display='none';
    document.getElementById('panelBox').classList.remove('hidden');
    renderAdminList();
  } else alert('Contraseña incorrecta');
};

// Image upload to Apps Script -> Drive (frontend converts file to base64 and posts)
async function uploadImageToDrive(file){
  if(!file) return '';
  const reader = new FileReader();
  return new Promise((resolve,reject)=>{
    reader.onload = async (e)=>{
      const base64 = e.target.result.split(',')[1];
      try{
        const res = await fetch(API_URL + '?action=uploadImage', { method:'POST', body: JSON.stringify({ name: file.name, mime: file.type, base64 }), headers:{ 'Content-Type':'application/json' } });
        const json = await res.json();
        resolve(json.url || '');
      }catch(err){ console.error(err); resolve(''); }
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// Form submit (add/edit)
itemForm.addEventListener('submit', async (e)=>{
  e.preventDefault();
  const id = document.getElementById('itemId').value || Date.now().toString();
  const name = document.getElementById('name').value.trim();
  const category = document.getElementById('category').value.trim();
  const price = document.getElementById('price').value.trim();
  const file = imageFile.files[0];
  let imgUrl = document.getElementById('imgUrl') ? document.getElementById('imgUrl').value.trim() : '';
  if(file){
    imgUrl = await uploadImageToDrive(file);
  }
  const payload = { id, titulo: name, autor: category, precio: price, img: imgUrl };
  const action = document.getElementById('itemId').value ? 'edit' : 'add';
  await postAction(action, payload);
  resetForm();
  await render();
});

imageFile.addEventListener('change', (e)=>{
  const f = e.target.files[0];
  if(!f) return;
  const reader = new FileReader();
  reader.onload = (ev)=>{ previewImg.src = ev.target.result; previewImg.style.display='block'; };
  reader.readAsDataURL(f);
});

// Admin list, edit, delete
async function renderAdminList(){
  adminList.innerHTML = '<p>Cargando...</p>';
  const items = await fetchItems();
  adminList.innerHTML = '';
  items.forEach(it=>{
    const div = document.createElement('div');
    div.className = 'adminItem';
    div.innerHTML = `<img src="${it.img || 'icons/icon-192.png'}"/><div style="flex:1"><strong>${it.titulo}</strong><br/><small>${it.autor||''}</small> - <span class="price">$${it.precio}</span></div><div><button class="btn" onclick="editItem('${it.id}')">Editar</button></div>`;
    adminList.appendChild(div);
  });
}

window.editItem = async function(id){
  const items = await fetchItems();
  const it = items.find(x=>x.id==id);
  if(!it) return;
  document.getElementById('itemId').value = it.id;
  document.getElementById('name').value = it.titulo;
  document.getElementById('category').value = it.autor;
  document.getElementById('price').value = it.precio;
  // set preview if image exists
  if(it.img){ previewImg.src = it.img; previewImg.style.display='block'; }
  document.getElementById('deleteBtn').style.display='inline-block';
};

document.getElementById('deleteBtn').addEventListener('click', async ()=>{
  if(!confirm('Eliminar este artículo?')) return;
  const id = document.getElementById('itemId').value;
  await postAction('delete', { id });
  resetForm();
  await render();
});

function resetForm(){
  document.getElementById('itemId').value='';
  document.getElementById('name').value='';
  document.getElementById('category').value='';
  document.getElementById('price').value='';
  document.getElementById('imageFile').value='';
  previewImg.src=''; previewImg.style.display='none';
  document.getElementById('deleteBtn').style.display='none';
}

// initial render and events
document.getElementById('searchInput').addEventListener('input', ()=>{ currentPage = 0; render(); });
document.getElementById('categoryFilter').addEventListener('change', ()=>{ currentPage = 0; render(); });
document.getElementById('minPrice').addEventListener('input', ()=>{ currentPage = 0; render(); });
document.getElementById('maxPrice').addEventListener('input', ()=>{ currentPage = 0; render(); });
document.getElementById('sortBy').addEventListener('change', ()=>{ currentPage = 0; render(); });

render();
