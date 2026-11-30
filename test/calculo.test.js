const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const {
  calcularSubtotal,
  calcularDescuento,
  calcularCotizacion,
  totalesPorMes
} = require("../src/calculo");
const { formatearNumero, siguienteNumero } = require("../src/numeracion");
const { Almacen } = require("../src/almacen");

test("subtotal: 2 x 50 + 1 x 30 = 130", () => {
  const items = [
    { descripcion: "Instalación", cantidad: 2, precioUnitario: 50 },
    { descripcion: "Revisión", cantidad: 1, precioUnitario: 30 }
  ];
  assert.equal(calcularSubtotal(items), 130);
});

test("descuento en porcentaje: 10% de 200 = 20", () => {
  assert.equal(calcularDescuento(200, { tipo: "porcentaje", valor: 10 }), 20);
});

test("descuento en monto: 25 sobre un subtotal de 200 = 25", () => {
  assert.equal(calcularDescuento(200, { tipo: "monto", valor: 25 }), 25);
});

test("base imponible e IVA: subtotal 200 con 10% da base 180 e IVA 27", () => {
  const r = calcularCotizacion(
    [{ descripcion: "Soporte", cantidad: 1, precioUnitario: 200 }],
    { tipo: "porcentaje", valor: 10 }
  );
  assert.equal(r.baseImponible, 180);
  assert.equal(r.iva, 27);
});

test("total sin descuento: base 100 + IVA 15 = 115", () => {
  const r = calcularCotizacion(
    [{ descripcion: "Diagnóstico", cantidad: 1, precioUnitario: 100 }],
    { tipo: "porcentaje", valor: 0 }
  );
  assert.equal(r.subtotal, 100);
  assert.equal(r.iva, 15);
  assert.equal(r.total, 115);
});

test("total completo: subtotal 400, descuento 40, base 360, IVA 54, total 414", () => {
  const r = calcularCotizacion(
    [
      { descripcion: "Mantenimiento", cantidad: 4, precioUnitario: 45 },
      { descripcion: "Red local", cantidad: 1, precioUnitario: 220 }
    ],
    { tipo: "porcentaje", valor: 10 }
  );
  assert.deepEqual(
    {
      subtotal: r.subtotal,
      descuentoMonto: r.descuentoMonto,
      baseImponible: r.baseImponible,
      iva: r.iva,
      total: r.total
    },
    { subtotal: 400, descuentoMonto: 40, baseImponible: 360, iva: 54, total: 414 }
  );
});

test("redondeo: 3 x 33.33 = 99.99, IVA 15.00 y total 114.99", () => {
  const r = calcularCotizacion(
    [{ descripcion: "Licencia", cantidad: 3, precioUnitario: 33.33 }],
    { tipo: "monto", valor: 0 }
  );
  assert.equal(r.subtotal, 99.99);
  assert.equal(r.iva, 15);
  assert.equal(r.total, 114.99);
});

test("descuento en monto mayor que el subtotal se limita al subtotal: 500 sobre 100 = 100", () => {
  assert.equal(calcularDescuento(100, { tipo: "monto", valor: 500 }), 100);
});

test("numeración secuencial: 0 sigue COT-0001 y 41 sigue COT-0042", () => {
  assert.equal(formatearNumero(7), "COT-0007");
  assert.equal(siguienteNumero(0), "COT-0001");
  assert.equal(siguienteNumero(41), "COT-0042");
});

test("la numeración no se repite tras borrar: borrada COT-0002, la siguiente es COT-0003", () => {
  const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), "cotizaciones-"));
  const almacen = new Almacen(path.join(carpeta, "datos.json"));
  almacen.cargar();
  almacen.agregar({ numero: siguienteNumero(almacen.cargar().ultimoNumero), total: 10, fecha: "2026-11-01" });
  almacen.agregar({ numero: siguienteNumero(almacen.cargar().ultimoNumero), total: 20, fecha: "2026-11-02" });
  assert.equal(almacen.eliminar("COT-0002"), true);
  assert.equal(siguienteNumero(almacen.cargar().ultimoNumero), "COT-0003");
  fs.rmSync(carpeta, { recursive: true, force: true });
});

test("totales por mes: noviembre suma 414 + 287.50 = 701.50 y octubre queda aparte con 253", () => {
  const resumen = totalesPorMes([
    { fecha: "2026-11-05", total: 414 },
    { fecha: "2026-11-18", total: 287.5 },
    { fecha: "2026-10-12", total: 253 }
  ]);
  assert.deepEqual(resumen, [
    { mes: "2026-11", cantidad: 2, total: 701.5 },
    { mes: "2026-10", cantidad: 1, total: 253 }
  ]);
});
