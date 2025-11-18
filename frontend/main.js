async function cargarProductos() {
  try {
    const res = await fetch("http://localhost:4000/api/products");
    const productos = await res.json();

    const contenedor = document.getElementById("productos-destacados");
    contenedor.innerHTML = "";

    productos.forEach(p => {
      const card = document.createElement("div");
      card.classList.add("producto");

      card.innerHTML = `
        <img src="${p.imagen}" alt="${p.nombre}">
        <h3>${p.nombre}</h3>
        <p>${p.descripcion}</p>
        <span class="precio">$${p.precio}</span>
      `;

      contenedor.appendChild(card);
    });
  } catch (error) {
    console.error("Error cargando productos:", error);
  }
}

cargarProductos();
