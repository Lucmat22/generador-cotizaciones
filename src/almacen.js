const fs = require("node:fs");
const path = require("node:path");

class Almacen {
  constructor(rutaArchivo, rutaSemilla) {
    this.rutaArchivo = rutaArchivo;
    this.rutaSemilla = rutaSemilla;
    this.datos = null;
  }

  cargar() {
    if (this.datos) {
      return this.datos;
    }
    if (fs.existsSync(this.rutaArchivo)) {
      this.datos = JSON.parse(fs.readFileSync(this.rutaArchivo, "utf8"));
    } else if (this.rutaSemilla && fs.existsSync(this.rutaSemilla)) {
      this.datos = JSON.parse(fs.readFileSync(this.rutaSemilla, "utf8"));
      this.guardar();
    } else {
      this.datos = { ultimoNumero: 0, cotizaciones: [] };
      this.guardar();
    }
    return this.datos;
  }

  guardar() {
    fs.mkdirSync(path.dirname(this.rutaArchivo), { recursive: true });
    const temporal = `${this.rutaArchivo}.tmp`;
    fs.writeFileSync(temporal, JSON.stringify(this.datos, null, 2), "utf8");
    fs.renameSync(temporal, this.rutaArchivo);
  }

  listar() {
    return [...this.cargar().cotizaciones].sort((a, b) => b.numero.localeCompare(a.numero));
  }

  buscar(numero) {
    return this.cargar().cotizaciones.find((c) => c.numero === numero) || null;
  }

  agregar(cotizacion) {
    const datos = this.cargar();
    datos.ultimoNumero += 1;
    datos.cotizaciones.push(cotizacion);
    this.guardar();
    return cotizacion;
  }

  actualizar(numero, cambios) {
    const datos = this.cargar();
    const indice = datos.cotizaciones.findIndex((c) => c.numero === numero);
    if (indice === -1) {
      return null;
    }
    datos.cotizaciones[indice] = { ...datos.cotizaciones[indice], ...cambios };
    this.guardar();
    return datos.cotizaciones[indice];
  }

  eliminar(numero) {
    const datos = this.cargar();
    const antes = datos.cotizaciones.length;
    datos.cotizaciones = datos.cotizaciones.filter((c) => c.numero !== numero);
    if (datos.cotizaciones.length === antes) {
      return false;
    }
    this.guardar();
    return true;
  }
}

module.exports = { Almacen };
