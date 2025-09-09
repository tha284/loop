const API_URL = 'http://hackathon.tecnologia.ws/api/items';

const screens = {
    welcome: document.getElementById('welcome'),
    list: document.getElementById('listScreen'),
    details: document.getElementById('detailsScreen'),
    post: document.getElementById('postScreen'),
    map: document.getElementById('mapScreen')
};

const fixedHeaderWrapper = document.getElementById('fixedHeaderWrapper');
const fixedFooterWrapper = document.getElementById('fixedFooterWrapper');

const appbar = document.getElementById('appbar');
const searchbar = document.getElementById('searchbar');
const encontradoBtn = document.getElementById('encontradoBtn');

const enterBtn = document.getElementById('enterBtn');
const itemsList = document.getElementById('itemsList');
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const detailsCard = document.getElementById('detailsCard');
const backToList = document.getElementById('backToList');
const viewMapBtn = document.getElementById('viewMapBtn');
const foundBtn = document.getElementById('foundBtn');
const imagePreview = document.getElementById('imagePreview');
const fileInput = document.getElementById('fileInput');
const cancelPost = document.getElementById('cancelPost');
const postForm = document.getElementById('postForm');
const backFromMap = document.getElementById('backFromMap');

let allItems = [];
let selectedItem = null;
let map = null;
let mapMarker = null;

/***********************
 * Navigation
 ***********************/
function show(screenName) {
    Object.values(screens).forEach(s => {
        s.classList.remove('active');
    });
    screens[screenName].classList.add('active');

    if (screenName === 'welcome') {
        fixedHeaderWrapper.style.display = 'none';
        fixedFooterWrapper.style.display = 'none';
    } else {
        fixedHeaderWrapper.style.display = 'block';
        fixedFooterWrapper.style.display = 'block';
    }
    
    if (screenName === 'list') {
        searchbar.style.display = 'flex';
        encontradoBtn.style.display = 'block';
    } else {
        searchbar.style.display = 'none';
        encontradoBtn.style.display = 'none';
    }

    if (screenName === 'map' && map) {
        setTimeout(() => map.invalidateSize(), 200);
    }
}

enterBtn.addEventListener('click', () => {
    fetchItems();
    show('list');
});

encontradoBtn.addEventListener('click', () => {
    postForm.reset();
    imagePreview.innerHTML = `<span class="plus">+</span><span class="text">Adicionar Foto (clique para abrir câmera/galeria)</span>`;
    show('post');
});

backToList.addEventListener('click', () => show('list'));
backFromMap.addEventListener('click', () => show('details'));
cancelPost.addEventListener('click', () => show('list'));

/***********************
 * API Calls
 ***********************/
async function fetchItems() {
    try {
        const response = await fetch(API_URL);
        if (!response.ok) {
            throw new Error(`Erro na API: ${response.status}`);
        }
        allItems = await response.json();
        renderList(allItems);
    } catch (error) {
        console.error('Falha ao carregar itens:', error);
        itemsList.innerHTML = `<p style="text-align:center; color:var(--dark);">Erro ao carregar itens. Tente novamente.</p>`;
    }
}

async function fetchItemDetails(id) {
    try {
        const response = await fetch(`${API_URL}/${id}`);
        if (!response.ok) {
            throw new Error(`Item não encontrado: ${response.status}`);
        }
        const item = await response.json();
        selectedItem = item;
        renderDetails();
    } catch (error) {
        console.error('Falha ao carregar detalhes:', error);
        alert('Não foi possível carregar os detalhes do item.');
        show('list');
    }
}

async function postItem(formData) {
    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            body: formData
        });
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(`Falha no cadastro: ${JSON.stringify(errorData)}`);
        }
        alert('Item postado com sucesso!');
        await fetchItems();
        show('list');
    } catch (error) {
            console.error('Erro ao postar item:', error);
            alert('Não foi possível postar o item. Verifique os dados e tente novamente.');
    }
}

async function updateItemStatus(id, newStatus) {
    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ status: newStatus })
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(`Falha ao atualizar o status: ${JSON.stringify(errorData)}`);
        }

        alert('Status do item atualizado com sucesso!');
        await fetchItems();
        show('list');
    } catch (error) {
        console.error('Erro ao atualizar o item:', error);
        alert('Não foi possível atualizar o status do item.');
    }
}

/***********************
 * Render Functions
 ***********************/
function renderList(data) {
    itemsList.innerHTML = '';
    if (data.length === 0) {
        itemsList.innerHTML = `<div style="color:var(--dark); opacity: 0.8; text-align:center; padding:12px; grid-column: 1 / -1;">Nenhum item encontrado.</div>`;
        return;
    }
    data.forEach(it => {
        const div = document.createElement('div');
        div.className = 'item';
        div.dataset.id = it.id;
        div.innerHTML = `
            <div class="thumb">
                <img src="${it.photo ? 'data:' + it.mime_type + ';base64,' + it.photo : fallbackImageData(it.name)}" alt="${it.name}">
            </div>
            <div class="meta">
                <div class="title">${it.name.toUpperCase()}</div>
                <div class="subtitle">Status: ${it.status === 'FOUND' ? 'Achado' : 'Perdido'}</div>
            </div>
        `;
        div.addEventListener('click', () => fetchItemDetails(it.id));
        itemsList.appendChild(div);
    });
}

function renderDetails() {
    if (!selectedItem) return;
    detailsCard.innerHTML = `
        <img src="${selectedItem.photo ? 'data:' + selectedItem.mime_type + ';base64,' + selectedItem.photo : fallbackImageData(selectedItem.name)}" alt="${selectedItem.name}" />
        <ul>
            <li><strong>Produto:</strong> ${escapeHtml(selectedItem.name)}</li>
            <li><strong>Descrição:</strong> ${escapeHtml(selectedItem.description) || 'N/A'}</li>
            <li><strong>Status:</strong> ${selectedItem.status === 'FOUND' ? 'Achado' : 'Perdido'}</li>
            <li><strong>Data:</strong> ${new Date(selectedItem.created_at).toLocaleString()}</li>
        </ul>
    `;
    foundBtn.style.display = selectedItem.status === 'LOST' ? 'block' : 'none';
    show('details');
}

/***********************
 * Events & Handlers
 ***********************/
searchBtn.addEventListener('click', () => {
    const q = searchInput.value.trim().toLowerCase();
    const filtered = allItems.filter(i =>
        i.name.toLowerCase().includes(q) ||
        (i.description || '').toLowerCase().includes(q)
    );
    renderList(filtered);
});

searchInput.addEventListener('keyup', (e) => {
    if (e.key === 'Enter') searchBtn.click();
});

postForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const formData = new FormData(postForm);
    postItem(formData);
});

imagePreview.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (ev) => {
            imagePreview.innerHTML = `<img src="${ev.target.result}" alt="Pré-visualização da imagem" />`;
        };
        reader.readAsDataURL(file);
    }
});

viewMapBtn.addEventListener('click', () => {
    if (!selectedItem || !selectedItem.latitude || !selectedItem.longitude) {
        alert('Este item não possui um local registrado no mapa.');
        return;
    }
    show('map');
    openMap([selectedItem.latitude, selectedItem.longitude], selectedItem.name);
});

foundBtn.addEventListener('click', () => {
    if (selectedItem) {
        updateItemStatus(selectedItem.id, 'FOUND');
    }
});

function openMap(coords, title) {
    const [lat, lng] = coords;
    if (!map) {
        map = L.map('mapid').setView([lat, lng], 15);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            attribution: '&copy; <a href="http://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        }).addTo(map);
    } else {
        map.setView([lat, lng], 15);
    }

    if (mapMarker) map.removeLayer(mapMarker);
    mapMarker = L.marker([lat, lng]).addTo(map).bindPopup(title || 'Local do item').openPopup();

    setTimeout(() => map.invalidateSize(), 200);
}

/***********************
 * Helpers
 ***********************/
function escapeHtml(s) {
    if (!s) return '';
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function fallbackImageData(title) {
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='800' height='500'>
        <rect width='100%' height='100%' fill='var(--bg-color)'/>
        <text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle' font-size='36' font-family='Arial' fill='var(--dark)'>${escapeHtml(title)}</text>
    </svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

document.addEventListener('DOMContentLoaded', () => {
    show('welcome');
});