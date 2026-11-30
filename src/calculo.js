const TASA_IVA = 0.15;

function redondear(valor) {
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}

function calcularSubtotal(items) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("La cotización necesita al menos un ítem");
  }
  let suma = 0;
  for (const item of items) {
    const cantidad = Number(item.cantidad);
    const precio = Number(item.precioUnitario);
    if (!item.descripcion || String(item.descripcion).trim() === "") {
      throw new Error("Cada ítem necesita una descripción");
    }
    if (!Number.isFinite(cantidad) || cantidad <= 0) {
      throw new Error("La cantidad de cada ítem debe ser mayor que cero");
    }
    if (!Number.isFinite(precio) || precio < 0) {
      throw new Error("El precio unitario no puede ser negativo");
    }
    suma += cantidad * precio;
  }
  return redondear(suma);
}

function calcularDescuento(subtotal, descuento) {
  if (!descuento || Number(descuento.valor) === 0) {
    return 0;
  }
  const valor = Number(descuento.valor);
  if (!Number.isFinite(valor) || valor < 0) {
    throw new Error("El descuento no puede ser negativo");
  }
  if (descuento.tipo === "porcentaje") {
    if (valor > 100) {
      throw new Error("El descuento en porcentaje no puede pasar de 100");
    }
    return redondear(subtotal * (valor / 100));
  }
  if (descuento.tipo === "monto") {
    return redondear(Math.min(valor, subtotal));
  }
  throw new Error("El tipo de descuento debe ser porcentaje o monto");
}

function calcularCotizacion(items, descuento) {
  const subtotal = calcularSubtotal(items);
  const descuentoMonto = calcularDescuento(subtotal, descuento);
  const baseImponible = redondear(subtotal - descuentoMonto);
  const iva = redondear(baseImponible * TASA_IVA);
  const total = redondear(baseImponible + iva);
  return { subtotal, descuentoMonto, baseImponible, iva, total, tasaIva: TASA_IVA };
}

function totalesPorMes(cotizaciones) {
  const resumen = {};
  for (const cotizacion of cotizaciones) {
    const mes = String(cotizacion.fecha).slice(0, 7);
    if (!resumen[mes]) {
      resumen[mes] = { mes, cantidad: 0, total: 0 };
    }
    resumen[mes].cantidad += 1;
    resumen[mes].total = redondear(resumen[mes].total + Number(cotizacion.total));
  }
  return Object.values(resumen).sort((a, b) => b.mes.localeCompare(a.mes));
}

module.exports = { TASA_IVA, redondear, calcularSubtotal, calcularDescuento, calcularCotizacion, totalesPorMes };
