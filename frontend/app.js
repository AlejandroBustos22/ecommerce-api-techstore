const API_BASE_URL = 'http://localhost:4000';

// ---------------------- Helpers de auth ----------------------

const STORAGE_KEY = 'techstore_auth';

function guardarAuth(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function obtenerAuth() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function limpiarAuth() {
  localStorage.removeItem(STORAGE_KEY);
}

function esAdmin() {
  const auth = obtenerAuth();
  return auth?.usuario?.rol === 'admin';
}

function esCliente() {
  const auth = obtenerAuth();
  return auth?.usuario?.rol === 'cliente';
}

function getAuthHeaders(extra = {}) {
  const auth = obtenerAuth();
  const headers = { ...extra };
  if (auth?.token) {
    headers['Authorization'] = `Bearer ${auth.token}`;
  }
  return headers;
}

// ---------------------- Productos ----------------------

async function cargarProductos() {
  const grid = document.getElementById('products-grid');
  const emptyState = document.getElementById('products-empty');

  try {
    const res = await fetch(`${API_BASE_URL}/api/products`);
    const data = await res.json();

    if (!Array.isArray(data) || data.length === 0) {
      grid.classList.add('hidden');
      emptyState.classList.remove('hidden');
      return;
    }

    emptyState.classList.add('hidden');
    grid.classList.remove('hidden');
    grid.innerHTML = '';

    const admin = esAdmin();
    const cliente = esCliente();

    data.forEach((prod) => {
      const card = document.createElement('article');
      card.className = 'ts-product-card';

      const imageUrl =
        prod.imagen && prod.imagen.trim() !== ''
          ? prod.imagen
          : 'https://via.placeholder.com/600x400?text=TechStore';

      // Control visual de stock
      let stockLabel = 'Stock: ' + (prod.stock ?? '-');
      let stockClass = 'ts-stock';
      let disabledBuy = false;

      if (prod.stock <= 0) {
        stockLabel = 'Sin stock';
        stockClass += ' ts-stock-out';
        disabledBuy = true;
      } else if (prod.stock <= 3) {
        stockLabel = 'Stock bajo: ' + prod.stock;
        stockClass += ' ts-stock-low';
      }

      let actionsHtml = '';

      if (admin) {
        actionsHtml = `
          <div class="ts-product-actions">
            <button class="ts-link-btn" data-edit="${prod._id}">Editar</button>
            <button class="ts-link-btn ts-link-danger" data-delete="${prod._id}">Eliminar</button>
          </div>
        `;
      } else if (cliente && !disabledBuy) {
        actionsHtml = `
          <div class="ts-product-actions">
            <button
              class="ts-link-btn"
              data-buy="${prod._id}"
              data-nombre="${(prod.nombre || prod.name || 'Producto').replace(/"/g, '')}"
              data-precio="${Number(prod.precio || prod.price || 0)}"
            >
              Comprar
            </button>
          </div>
        `;
      }

      card.innerHTML = `
        <div class="ts-product-image-wrap">
          <img src="${imageUrl}" alt="${prod.nombre || prod.name}" class="ts-product-image" />
        </div>

        <div class="ts-product-tag">
          <span></span>
          <span>${(prod.categoria || 'Tecnología').toUpperCase()}</span>
        </div>

        <div class="ts-product-name">${prod.nombre || prod.name}</div>

        <p class="ts-product-desc">
          ${
            prod.descripcion ||
            prod.description ||
            'Producto tecnológico disponible en TechStore.'
          }
        </p>

        <div class="ts-product-meta">
          <span class="ts-price">USD ${Number(prod.precio || prod.price || 0).toFixed(2)}</span>
          <span class="${stockClass}">${stockLabel}</span>
        </div>

        ${actionsHtml}
      `;

      grid.appendChild(card);
    });

    if (admin) {
      setupProductCardActions(data);
    }

    // listeners de compra para clientes
    setupClientOrderListeners();
  } catch (error) {
    console.error('Error cargando productos:', error);
    grid.classList.add('hidden');
    emptyState.classList.remove('hidden');
    emptyState.querySelector('p').textContent =
      'No se pudieron cargar los productos. Verificá que la API esté corriendo en http://localhost:4000.';
  }
}

function setupProductCardActions(productos) {
  const btnsEdit = document.querySelectorAll('[data-edit]');
  const btnsDelete = document.querySelectorAll('[data-delete]');

  btnsEdit.forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-edit');
      const prod = productos.find((p) => p._id === id);
      if (prod) {
        abrirProductModal('edit', prod);
      }
    });
  });

  btnsDelete.forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-delete');
      if (!confirm('¿Seguro que querés eliminar este producto?')) return;

      try {
        const res = await fetch(`${API_BASE_URL}/api/products/${id}`, {
          method: 'DELETE',
          headers: getAuthHeaders(),
        });

        const data = await res.json();

        if (!res.ok) {
          alert(data.mensaje || 'Error al eliminar producto');
          return;
        }

        await cargarProductos();
      } catch (error) {
        console.error(error);
        alert('No se pudo eliminar el producto.');
      }
    });
  });
}

// ---------------------- Crear pedido desde el front (CLIENTE) ----------------------

function setupClientOrderListeners() {
  const grid = document.getElementById('products-grid');
  if (!grid) return;

  grid.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-buy]');
    if (!btn) return;

    const id = btn.getAttribute('data-buy');
    const nombre = btn.getAttribute('data-nombre') || 'Producto';
    const precio = Number(btn.getAttribute('data-precio') || 0);

    if (!id) {
      alert('Error: el producto no tiene ID en el botón (data-buy vacío).');
      return;
    }

    const auth = obtenerAuth();
    if (!auth?.token) {
      alert('Tenés que iniciar sesión para hacer un pedido.');
      abrirModalAuth('login');
      return;
    }

    if (!confirm(`¿Confirmar pedido de "${nombre}" por USD ${precio.toFixed(2)}?`)) return;

    const payload = {
      items: [
        {
          productoId: id,      // lo que espera tu backend
          cantidad: 1,
        },
      ],
    };

    try {
      const res = await fetch(`${API_BASE_URL}/api/orders`, {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        console.error(data);
        alert(data.mensaje || 'Error al crear el pedido.');
        return;
      }

      alert('Pedido creado correctamente ✅');
      // podés recargar pedidos si estás en la sección
      // cargarMisPedidos();
    } catch (error) {
      console.error(error);
      alert('No se pudo conectar con la API para crear el pedido.');
    }
  });
}

// ---------------------- Pedidos: cliente + admin ----------------------

function renderPedidos(pedidos, modo = 'cliente') {
  const list = document.getElementById('orders-list');
  const empty = document.getElementById('orders-empty');

  if (!Array.isArray(pedidos) || pedidos.length === 0) {
    list.classList.add('hidden');
    empty.classList.remove('hidden');
    empty.querySelector('p').textContent =
      modo === 'admin'
        ? 'No hay pedidos registrados aún.'
        : 'Todavía no hiciste ningún pedido.';
    return;
  }

  empty.classList.add('hidden');
  list.classList.remove('hidden');
  list.innerHTML = '';

  const posiblesEstados = ['pendiente', 'enviado', 'cancelado'];

  pedidos.forEach((ped) => {
    const card = document.createElement('article');
    card.className = 'ts-order-card';

    const fecha = new Date(ped.createdAt).toLocaleString();
    const total = ped.total?.toFixed ? ped.total.toFixed(2) : ped.total;

    const itemsHtml = (ped.items || [])
      .map((it) => {
        const prod = it.producto || {};
        const nombreProd = prod.nombre || prod.name || prod._id || 'Producto';
        return `<li>${nombreProd} x${it.cantidad} (USD ${it.precioUnitario})</li>`;
      })
      .join('');

    const usuarioInfo =
      modo === 'admin' && ped.usuario
        ? `<p class="ts-order-user">Cliente: ${ped.usuario.email || ped.usuario.nombre}</p>`
        : '';

    // Si es admin, mostramos selector de estado + botón
    let estadoHtml;
    if (modo === 'admin') {
      const options = posiblesEstados
        .map(
          (est) =>
            `<option value="${est}" ${est === ped.estado ? 'selected' : ''}>${est}</option>`
        )
        .join('');

      estadoHtml = `
        <div class="ts-order-admin-controls">
          <label class="ts-order-meta">
            Estado:
            <select class="ts-order-status-select" data-order-id="${ped._id}">
              ${options}
            </select>
          </label>
          <button
            class="ts-link-btn ts-order-status-btn"
            data-update-estado="${ped._id}"
          >
            Actualizar estado
          </button>
        </div>
      `;
    } else {
      estadoHtml = `<p class="ts-order-meta">Estado: <strong>${ped.estado}</strong></p>`;
    }

    card.innerHTML = `
      <h3 class="ts-order-title">Pedido #${ped._id.slice(-6)}</h3>
      ${usuarioInfo}
      <p class="ts-order-meta">Fecha: ${fecha}</p>
      ${estadoHtml}
      <p class="ts-order-meta">Total: <strong>USD ${total}</strong></p>
      <ul class="ts-order-items">
        ${itemsHtml}
      </ul>
    `;

    list.appendChild(card);
  });

  if (modo === 'admin') {
    setupOrderStatusActions();
  }
}

function setupOrderStatusActions() {
  const buttons = document.querySelectorAll('[data-update-estado]');

  buttons.forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-update-estado');
      const card = btn.closest('.ts-order-card');
      const select = card.querySelector('.ts-order-status-select');

      if (!id || !select) {
        alert('No se pudo obtener el pedido o el estado.');
        return;
      }

      const nuevoEstado = select.value;

      if (!confirm(`¿Cambiar estado del pedido a "${nuevoEstado}"?`)) return;

      try {
        const res = await fetch(`${API_BASE_URL}/api/orders/${id}/estado`, {
          method: 'PUT', // 👈 asumiendo que tu ruta es PUT /api/orders/:id/estado
          headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ estado: nuevoEstado }),
        });

        const data = await res.json();

        if (!res.ok) {
          console.error(data);
          alert(data.mensaje || 'Error al actualizar el estado del pedido.');
          return;
        }

        alert('Estado de pedido actualizado ✅');
      } catch (error) {
        console.error(error);
        alert('No se pudo conectar con la API para actualizar el estado.');
      }
    });
  });
}


async function cargarMisPedidos() {
  const auth = obtenerAuth();
  if (!auth?.token) {
    alert('Tenés que iniciar sesión para ver tus pedidos.');
    abrirModalAuth('login');
    return;
  }

  try {
    const res = await fetch(`${API_BASE_URL}/api/orders/mios`, {
      headers: getAuthHeaders(),
    });
    const data = await res.json();

    if (!res.ok) {
      console.error(data);
      alert(data.mensaje || 'Error al obtener tus pedidos.');
      return;
    }

    renderPedidos(data, 'cliente');
    document.getElementById('orders')?.scrollIntoView({ behavior: 'smooth' });
  } catch (error) {
    console.error(error);
    alert('No se pudo conectar con la API para obtener tus pedidos.');
  }
}

async function cargarPedidosAdmin() {
  const auth = obtenerAuth();
  if (!auth?.token || !esAdmin()) {
    alert('Solo el admin puede ver todos los pedidos.');
    return;
  }

  try {
    const res = await fetch(`${API_BASE_URL}/api/orders`, {
      headers: getAuthHeaders(),
    });
    const data = await res.json();

    if (!res.ok) {
      console.error(data);
      alert(data.mensaje || 'Error al obtener los pedidos.');
      return;
    }

    renderPedidos(data, 'admin');
    document.getElementById('orders')?.scrollIntoView({ behavior: 'smooth' });
  } catch (error) {
    console.error(error);
    alert('No se pudo conectar con la API para obtener los pedidos.');
  }
}

function setupOrdersButtons() {
  const btnMis = document.getElementById('btn-mis-pedidos');
  const btnAdmin = document.getElementById('btn-admin-orders');

  btnMis?.addEventListener('click', cargarMisPedidos);
  btnAdmin?.addEventListener('click', cargarPedidosAdmin);
}

// ---------------------- Scroll simple ----------------------

function setupScrollButtons() {
  const btnProductos = document.getElementById('btn-ver-productos');
  const btnDocs = document.getElementById('btn-ver-docs');

  btnProductos?.addEventListener('click', () => {
    document.getElementById('productos')?.scrollIntoView({ behavior: 'smooth' });
  });

  btnDocs?.addEventListener('click', () => {
    document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' });
  });
}

// ---------------------- UI auth header ----------------------

function actualizarHeaderAuth() {
  const userInfo = document.getElementById('user-info');
  const btnLogin = document.getElementById('btn-login-header');
  const btnRegister = document.getElementById('btn-register-header');
  const btnMis = document.getElementById('btn-mis-pedidos');
  const btnAdmin = document.getElementById('btn-admin-orders');
  const auth = obtenerAuth();

  if (auth?.usuario) {
    userInfo.textContent = `Hola, ${auth.usuario.nombre || auth.usuario.email}`;
    userInfo.classList.remove('hidden');
    btnLogin.textContent = 'Cerrar sesión';
    btnRegister.classList.add('hidden');

    btnLogin.onclick = () => {
      limpiarAuth();
      actualizarHeaderAuth();
      cargarProductos();
      renderPedidos([], 'cliente');
    };

    if (auth.usuario.rol === 'cliente') {
      btnMis?.classList.remove('hidden');
    } else {
      btnMis?.classList.add('hidden');
    }

    if (auth.usuario.rol === 'admin') {
      btnAdmin?.classList.remove('hidden');
    } else {
      btnAdmin?.classList.add('hidden');
    }
  } else {
    userInfo.classList.add('hidden');
    userInfo.textContent = '';
    btnLogin.textContent = 'Login';
    btnRegister.classList.remove('hidden');

    btnLogin.onclick = () => abrirModalAuth('login');
    btnRegister.onclick = () => abrirModalAuth('register');

    btnMis?.classList.add('hidden');
    btnAdmin?.classList.add('hidden');
  }

  actualizarAdminToolbar();
}

function actualizarAdminToolbar() {
  const toolbar = document.getElementById('admin-toolbar');
  const auth = obtenerAuth();

  if (auth?.usuario?.rol === 'admin') {
    toolbar.classList.remove('hidden');
  } else {
    toolbar.classList.add('hidden');
  }
}

// ---------------------- Modal Auth ----------------------

function abrirModalAuth(modo = 'login') {
  const modal = document.getElementById('auth-modal');
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');
  const title = document.getElementById('auth-modal-title');
  const switchToRegister = document.getElementById('switch-to-register');
  const switchToLogin = document.getElementById('switch-to-login');
  const msg = document.getElementById('auth-message');

  msg.textContent = '';
  msg.className = 'ts-auth-message';

  if (modo === 'login') {
    title.textContent = 'Login';
    loginForm.classList.remove('hidden');
    registerForm.classList.add('hidden');
    switchToRegister.classList.remove('hidden');
    switchToLogin.classList.add('hidden');
  } else {
    title.textContent = 'Registrarse';
    loginForm.classList.add('hidden');
    registerForm.classList.remove('hidden');
    switchToRegister.classList.add('hidden');
    switchToLogin.classList.remove('hidden');
  }

  modal.classList.remove('hidden');
}

function cerrarModalAuth() {
  document.getElementById('auth-modal').classList.add('hidden');
}

function setupAuthModal() {
  const modal = document.getElementById('auth-modal');
  const btnClose = document.getElementById('btn-close-modal');
  const switchToRegister = document.getElementById('switch-to-register');
  const switchToLogin = document.getElementById('switch-to-login');
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');
  const msg = document.getElementById('auth-message');

  document.getElementById('btn-login-header').onclick = () => abrirModalAuth('login');
  document.getElementById('btn-register-header').onclick = () => abrirModalAuth('register');

  btnClose.addEventListener('click', cerrarModalAuth);
  modal.querySelector('.ts-modal-backdrop').addEventListener('click', cerrarModalAuth);

  switchToRegister.addEventListener('click', () => abrirModalAuth('register'));
  switchToLogin.addEventListener('click', () => abrirModalAuth('login'));

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    msg.textContent = 'Ingresando...';
    msg.className = 'ts-auth-message';

    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value.trim();

    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        msg.textContent = data.mensaje || 'Error al iniciar sesión';
        msg.className = 'ts-auth-message error';
        return;
      }

      guardarAuth(data);
      msg.textContent = 'Login exitoso ✅';
      msg.className = 'ts-auth-message ok';

      actualizarHeaderAuth();
      await cargarProductos();
      setTimeout(() => cerrarModalAuth(), 600);
    } catch (error) {
      console.error(error);
      msg.textContent = 'No se pudo conectar con la API';
      msg.className = 'ts-auth-message error';
    }
  });

  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    msg.textContent = 'Creando cuenta...';
    msg.className = 'ts-auth-message';

    const nombre = document.getElementById('register-nombre').value.trim();
    const email = document.getElementById('register-email').value.trim();
    const password = document.getElementById('register-password').value.trim();

    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre, email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        msg.textContent = data.mensaje || 'Error al registrarse';
        msg.className = 'ts-auth-message error';
        return;
      }

      msg.textContent = 'Usuario creado. Ahora podés iniciar sesión ✅';
      msg.className = 'ts-auth-message ok';

      setTimeout(() => abrirModalAuth('login'), 700);
    } catch (error) {
      console.error(error);
      msg.textContent = 'No se pudo conectar con la API';
      msg.className = 'ts-auth-message error';
    }
  });
}

// ---------------------- Modal Producto (CRUD Admin) ----------------------

function abrirProductModal(modo = 'new', producto = null) {
  const modal = document.getElementById('product-modal');
  const title = document.getElementById('product-modal-title');
  const msg = document.getElementById('product-message');
  const submitBtn = document.getElementById('product-submit-btn');

  msg.textContent = '';
  msg.className = 'ts-auth-message';

  if (!esAdmin()) {
    msg.textContent = 'Solo un usuario admin puede gestionar productos.';
    msg.className = 'ts-auth-message error';
    modal.classList.remove('hidden');
    return;
  }

  if (modo === 'edit' && producto) {
    title.textContent = 'Editar producto';
    document.getElementById('product-id').value = producto._id;
    document.getElementById('product-nombre').value = producto.nombre || '';
    document.getElementById('product-descripcion').value = producto.descripcion || '';
    document.getElementById('product-precio').value = producto.precio || '';
    document.getElementById('product-stock').value = producto.stock || 0;
    document.getElementById('product-categoria').value = producto.categoria || '';
    document.getElementById('product-imagen').value = producto.imagen || '';
    submitBtn.textContent = 'Guardar cambios';
  } else {
    title.textContent = 'Nuevo producto';
    document.getElementById('product-id').value = '';
    document.getElementById('product-nombre').value = '';
    document.getElementById('product-descripcion').value = '';
    document.getElementById('product-precio').value = '';
    document.getElementById('product-stock').value = '';
    document.getElementById('product-categoria').value = '';
    document.getElementById('product-imagen').value = '';
    submitBtn.textContent = 'Crear producto';
  }

  modal.classList.remove('hidden');
}

function cerrarProductModal() {
  document.getElementById('product-modal').classList.add('hidden');
}

function setupProductModal() {
  const modal = document.getElementById('product-modal');
  const btnClose = document.getElementById('btn-close-product-modal');
  const form = document.getElementById('product-form');
  const msg = document.getElementById('product-message');
  const btnNew = document.getElementById('btn-new-product');

  btnNew.addEventListener('click', () => abrirProductModal('new'));

  btnClose.addEventListener('click', cerrarProductModal);
  modal.querySelector('.ts-modal-backdrop').addEventListener('click', cerrarProductModal);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    msg.textContent = 'Guardando...';
    msg.className = 'ts-auth-message';

    const id = document.getElementById('product-id').value;
    const payload = {
      nombre: document.getElementById('product-nombre').value.trim(),
      descripcion: document.getElementById('product-descripcion').value.trim(),
      precio: Number(document.getElementById('product-precio').value),
      stock: Number(document.getElementById('product-stock').value),
      categoria: document.getElementById('product-categoria').value.trim(),
      imagen: document.getElementById('product-imagen').value.trim(),
    };

    const method = id ? 'PUT' : 'POST';
    const url = id
      ? `${API_BASE_URL}/api/products/${id}`
      : `${API_BASE_URL}/api/products`;

    try {
      const res = await fetch(url, {
        method,
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        msg.textContent = data.mensaje || 'Error al guardar el producto';
        msg.className = 'ts-auth-message error';
        return;
      }

      msg.textContent = 'Producto guardado correctamente ✅';
      msg.className = 'ts-auth-message ok';

      await cargarProductos();
      setTimeout(() => cerrarProductModal(), 600);
    } catch (error) {
      console.error(error);
      msg.textContent = 'No se pudo conectar con la API';
      msg.className = 'ts-auth-message error';
    }
  });
}

// ---------------------- Init ----------------------

document.addEventListener('DOMContentLoaded', () => {
  cargarProductos();
  setupScrollButtons();
  setupAuthModal();
  setupProductModal();
  setupClientOrderListeners();
  setupOrdersButtons();
  actualizarHeaderAuth();
});
