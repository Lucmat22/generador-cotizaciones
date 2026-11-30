const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { calcularCotizacion, totalesPorMes } = require("./calculo");
const { siguienteNumero } = require("./numeracion");
const { Almacen } = require("./almacen");
const { documentoCotizacion } = require("./documento");

const raiz = path.join(__dirname, "..");
const almacen = new Almacen(
  path.join(raiz, "data", "cotizaciones.json"),
  path.join(raiz, "data", "semilla.json")
);

const ESTADOS = ["borrador", "enviada", "aceptada", "rechazada"];

const tipos = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8"
};

function enviarJson(res, codigo, datos) {
  res.writeHead(codigo, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(datos));
}

function leerCuerpo(req) {
  return new Promise((resolve, reject) => {
    let texto = "";
    req.on("data", (parte) => {
      texto += parte;
      if (texto.length > 1_000_000) {
        req.destroy();
        reject(new Error("Cuerpo demasiado grande"));
      }
    });
    req.on("end", () => {
      if (!texto) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(texto));
      } catch {
        reject(new Error("JSON no válido"));
      }
    });
    req.on("error", reject);
  });
}

function crearCotizacion(datos) {
  const cliente = String(datos.cliente || "").trim();
  if (!cliente) {
    throw new Error("El cliente es obligatorio");
  }
  const descuento = datos.descuento || { tipo: "porcentaje", valor: 0 };
  const totales = calcularCotizacion(datos.items, descuento);
  const numero = siguienteNumero(almacen.cargar().ultimoNumero);
  const cotizacion = {
    numero,
    fecha: datos.fecha ? String(datos.fecha) : new Date().toISOString().slice(0, 10),
    cliente,
    items: datos.items.map((item) => ({
      descripcion: String(item.descripcion).trim(),
      cantidad: Number(item.cantidad),
      precioUnitario: Number(item.precioUnitario)
    })),
    descuento: { tipo: descuento.tipo, valor: Number(descuento.valor) || 0 },
    estado: ESTADOS.includes(datos.estado) ? datos.estado : "borrador",
    ...totales
  };
  delete cotizacion.tasaIva;
  cotizacion.tasaIva = totales.tasaIva;
  return almacen.agregar(cotizacion);
}

const servidor = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  const ruta = url.pathname;
  try {
    if (ruta === "/api/resumen" && req.method === "GET") {
      enviarJson(res, 200, totalesPorMes(almacen.listar()));
      return;
    }
    if (ruta === "/api/cotizaciones" && req.method === "GET") {
      enviarJson(res, 200, almacen.listar());
      return;
    }
    if (ruta === "/api/cotizaciones" && req.method === "POST") {
      const datos = await leerCuerpo(req);
      enviarJson(res, 201, crearCotizacion(datos));
      return;
    }
    const detalle = ruta.match(/^\/api\/cotizaciones\/(COT-\d+)$/);
    if (detalle && req.method === "GET") {
      const cotizacion = almacen.buscar(detalle[1]);
      if (!cotizacion) {
        enviarJson(res, 404, { error: "Cotización no encontrada" });
        return;
      }
      enviarJson(res, 200, cotizacion);
      return;
    }
    if (detalle && req.method === "PATCH") {
      const datos = await leerCuerpo(req);
      if (!ESTADOS.includes(datos.estado)) {
        enviarJson(res, 400, { error: "Estado no válido" });
        return;
      }
      const actualizada = almacen.actualizar(detalle[1], { estado: datos.estado });
      if (!actualizada) {
        enviarJson(res, 404, { error: "Cotización no encontrada" });
        return;
      }
      enviarJson(res, 200, actualizada);
      return;
    }
    if (detalle && req.method === "DELETE") {
      if (!almacen.eliminar(detalle[1])) {
        enviarJson(res, 404, { error: "Cotización no encontrada" });
        return;
      }
      res.writeHead(204);
      res.end();
      return;
    }
    const imprimir = ruta.match(/^\/cotizaciones\/(COT-\d+)\/imprimir$/);
    if (imprimir && req.method === "GET") {
      const cotizacion = almacen.buscar(imprimir[1]);
      if (!cotizacion) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Cotización no encontrada");
        return;
      }
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(documentoCotizacion(cotizacion));
      return;
    }
    if (ruta.startsWith("/api/")) {
      enviarJson(res, 404, { error: "Ruta no encontrada" });
      return;
    }
    const nombre = ruta === "/" ? "index.html" : ruta.slice(1);
    const archivo = path.join(raiz, "public", nombre);
    if (!archivo.startsWith(path.join(raiz, "public")) || !fs.existsSync(archivo)) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("No encontrado");
      return;
    }
    res.writeHead(200, { "Content-Type": tipos[path.extname(archivo)] || "application/octet-stream" });
    res.end(fs.readFileSync(archivo));
  } catch (error) {
    enviarJson(res, 400, { error: error.message });
  }
});

if (require.main === module) {
  const puerto = Number(process.env.PORT) || 3000;
  servidor.listen(puerto, () => {
    console.log(`Cotizaciones en http://localhost:${puerto}`);
  });
}

module.exports = { servidor, almacen, crearCotizacion, ESTADOS };
