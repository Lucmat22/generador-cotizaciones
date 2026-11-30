const contenedorItems = document.getElementById("items");
const formulario = document.getElementById("formulario");
const mensaje = document.getElementById("mensaje");
const historial = document.getElementById("historial");

function dinero(valor) {
  return `$${Number(valor).toFixed(2)}`;
}

function agregarItem(descripcion = "", cantidad = 1, precio = "") {
  const fila = document.createElement("div");
  fila.className = "item";
  fila.innerHTML = `
    <label>Descripción<input class="i-descripcion" required value="${descripcion}"></label>
    <label>Cantidad<input class="i-cantidad" type="number" min="0.01" step="0.01" required value="${cantidad}"></label>
    <label>Precio unitario<input class="i-precio" type="number" min="0" step="0.01" required value="${precio}"></label>
    <button type="button" class="quitar">Quitar</button>`;
  fila.querySelector(".quitar").addEventListener("click", () => fila.remove());
  contenedorItems.appendChild(fila);
}

document.getElementById("agregar-item").addEventListener("click", () => agregarItem());

async function cargarHistorial() {
  const respuesta = await fetch("/api/cotizaciones");
  const lista = await respuesta.json();
  historial.innerHTML = "";
  for (const c of lista) {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${c.numero}</td>
      <td>${c.fecha}</td>
      <td>${c.cliente}</td>
      <td><span class="etiqueta">${c.estado}</span></td>
      <td>${dinero(c.total)}</td>
      <td><a href="/cotizaciones/${c.numero}/imprimir" target="_blank">Imprimir</a></td>`;
    historial.appendChild(tr);
  }
}

formulario.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  mensaje.textContent = "";
  mensaje.className = "mensaje";
  const items = [...contenedorItems.querySelectorAll(".item")].map((fila) => ({
    descripcion: fila.querySelector(".i-descripcion").value,
    cantidad: Number(fila.querySelector(".i-cantidad").value),
    precioUnitario: Number(fila.querySelector(".i-precio").value)
  }));
  const datos = {
    cliente: formulario.cliente.value,
    fecha: formulario.fecha.value || undefined,
    estado: formulario.estado.value,
    descuento: {
      tipo: formulario.tipoDescuento.value,
      valor: Number(formulario.valorDescuento.value) || 0
    },
    items
  };
  const respuesta = await fetch("/api/cotizaciones", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(datos)
  });
  const resultado = await respuesta.json();
  if (!respuesta.ok) {
    mensaje.textContent = resultado.error || "No se pudo crear la cotización";
    mensaje.classList.add("error");
    return;
  }
  mensaje.textContent = `Creada ${resultado.numero} por ${dinero(resultado.total)}`;
  formulario.reset();
  contenedorItems.innerHTML = "";
  agregarItem();
  await cargarHistorial();
});

agregarItem("Servicio de ", 1, "");
cargarHistorial();
