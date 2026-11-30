function escapar(texto) {
  return String(texto)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function dinero(valor) {
  return `$${Number(valor).toFixed(2)}`;
}

function documentoCotizacion(c) {
  const filas = c.items
    .map(
      (item) => `<tr>
<td>${escapar(item.descripcion)}</td>
<td class="num">${item.cantidad}</td>
<td class="num">${dinero(item.precioUnitario)}</td>
<td class="num">${dinero(item.cantidad * item.precioUnitario)}</td>
</tr>`
    )
    .join("\n");
  const descuentoTexto =
    c.descuento.tipo === "porcentaje"
      ? `Descuento (${c.descuento.valor}%)`
      : "Descuento";
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>Cotización ${escapar(c.numero)}</title>
<style>
body { font-family: Georgia, serif; color: #1c2430; margin: 40px; }
header { display: flex; justify-content: space-between; border-bottom: 3px solid #14532d; padding-bottom: 12px; }
h1 { font-size: 22px; margin: 0; }
h2 { font-size: 28px; margin: 0; color: #14532d; }
table { width: 100%; border-collapse: collapse; margin-top: 20px; }
th, td { padding: 8px; border-bottom: 1px solid #ccc; text-align: left; }
.num { text-align: right; }
.totales { width: 280px; margin-left: auto; margin-top: 16px; }
.totales td { border-bottom: none; padding: 4px 8px; }
.total-final { font-weight: bold; font-size: 18px; border-top: 2px solid #14532d; }
.acciones { margin-top: 24px; }
@media print {
  .acciones { display: none; }
  body { margin: 12mm; }
}
</style>
</head>
<body>
<header>
<div>
<h1>Lucmatek</h1>
<p>Servicios de tecnología<br>Quito, Ecuador</p>
</div>
<div>
<h2>Cotización</h2>
<p>${escapar(c.numero)}<br>Fecha: ${escapar(c.fecha)}<br>Estado: ${escapar(c.estado)}</p>
</div>
</header>
<p><strong>Cliente:</strong> ${escapar(c.cliente)}</p>
<table>
<thead><tr><th>Descripción</th><th class="num">Cantidad</th><th class="num">Precio unitario</th><th class="num">Importe</th></tr></thead>
<tbody>
${filas}
</tbody>
</table>
<table class="totales">
<tr><td>Subtotal</td><td class="num">${dinero(c.subtotal)}</td></tr>
<tr><td>${descuentoTexto}</td><td class="num">-${dinero(c.descuentoMonto)}</td></tr>
<tr><td>Base imponible</td><td class="num">${dinero(c.baseImponible)}</td></tr>
<tr><td>IVA 15%</td><td class="num">${dinero(c.iva)}</td></tr>
<tr class="total-final"><td>Total</td><td class="num">${dinero(c.total)}</td></tr>
</table>
<div class="acciones"><button onclick="window.print()">Imprimir o guardar como PDF</button></div>
</body>
</html>`;
}

module.exports = { documentoCotizacion, escapar };
