# Generador de cotizaciones

Herramienta web para crear cotizaciones de servicios, guardar el historial y entregar al cliente un documento listo para imprimir o guardar como PDF. Está hecha con Node.js puro (`node:http`), sin dependencias.

Cotizar es el día a día de Lucmatek, la consultora con la que ofrezco servicios de tecnología a negocios en Quito: un cliente pide un trabajo, hay que detallar los ítems, aplicar un descuento si aplica, calcular el IVA y mandar un documento claro con un número que no se repita. Esta herramienta resuelve justo ese flujo.

## Qué demuestra

- Cálculo de cotizaciones separado en un módulo puro y probado: subtotal, descuento, base imponible, IVA y total, con redondeo a dos decimales.
- Numeración secuencial automática que no se repite ni cuando se borra una cotización, porque el contador se guarda aparte de la lista.
- Una API HTTP pequeña construida solo con la librería estándar de Node.js.
- Persistencia en un archivo JSON con escritura segura: se escribe un archivo temporal y se renombra, para no dejar el archivo a medias si algo falla.
- Un documento HTML pensado para papel, con CSS `@media print`.
- Tests con el corredor nativo de Node.js (`node:test`).

## Reglas de cálculo

- **Subtotal:** suma de `cantidad × precio unitario` de cada ítem.
- **Descuento:** se puede cargar de dos formas y se elige por cotización: en **porcentaje** (0 a 100 %) o en **monto fijo**. Si el monto supera el subtotal, el descuento se limita al subtotal.
- **Base imponible:** subtotal menos el descuento.
- **IVA:** 15 % sobre la base imponible.
- **Total:** base imponible más IVA.
- **Numeración:** formato `COT-0001`, `COT-0002`, … El siguiente número sale del contador guardado, no de contar la lista, así que borrar una cotización no libera su número.
- **Totales por mes:** agrupan todas las cotizaciones del historial por mes de su fecha y suman sus totales.
- **Estados:** cada cotización nace como `borrador` y puede pasar a `enviada`, `aceptada` o `rechazada` desde el historial.

### Vectores de prueba

Los tests usan estos valores, que se pueden comprobar a mano:

| Caso | Entrada | Resultado |
| --- | --- | --- |
| Subtotal | 2 × $50 + 1 × $30 | $130 |
| Descuento en porcentaje | 10 % de $200 | $20 |
| Descuento en monto | $25 sobre $200 | $25 |
| Base e IVA | $200 con 10 % de descuento | base $180, IVA $27 |
| Total sin descuento | base $100 | IVA $15, total $115 |
| Total completo | subtotal $400, descuento 10 % | base $360, IVA $54, total $414 |
| Redondeo | 3 × $33,33 | subtotal $99,99, IVA $15,00, total $114,99 |
| Numeración | tras `COT-0002` borrada | la siguiente es `COT-0003` |
| Totales por mes | noviembre: $414 + $287,50 | $701,50 en noviembre; octubre aparte con $253 |

## Cómo correrlo

Requiere Node.js 20 o superior. No hay nada que instalar.

```bash
npm start
```

La aplicación queda en http://localhost:3000 (se puede cambiar el puerto con la variable `PORT`).

La primera vez se cargan tres cotizaciones de ejemplo desde `data/semilla.json`. Los datos reales se guardan en `data/cotizaciones.json`, que no se versiona.

## Cómo se imprime a PDF

1. En el historial, abrir el enlace **Imprimir** de la cotización.
2. En la vista del documento, usar el botón de imprimir o `Ctrl+P`.
3. En el diálogo del navegador, elegir **Guardar como PDF** como destino.

La hoja de estilos de impresión oculta el botón y ajusta los márgenes para que salga solo el documento.

## API

| Método y ruta | Qué hace |
| --- | --- |
| `GET /api/cotizaciones` | Lista el historial, de la más reciente a la más antigua |
| `POST /api/cotizaciones` | Crea una cotización y devuelve el número asignado |
| `GET /api/cotizaciones/COT-0001` | Devuelve una cotización |
| `PATCH /api/cotizaciones/COT-0001` | Cambia el estado (`{ "estado": "enviada" }`) |
| `DELETE /api/cotizaciones/COT-0001` | Borra una cotización (su número no se reutiliza) |
| `GET /api/resumen` | Totales por mes |
| `GET /cotizaciones/COT-0001/imprimir` | Documento HTML imprimible |

Ejemplo de creación:

```bash
curl -X POST http://localhost:3000/api/cotizaciones \
  -H "Content-Type: application/json" \
  -d '{"cliente":"Comercial Andina","items":[{"descripcion":"Soporte técnico","cantidad":2,"precioUnitario":50}],"descuento":{"tipo":"porcentaje","valor":10}}'
```

## Tests

```bash
npm test
```

## Estructura

```
src/
  calculo.js     subtotal, descuento, IVA, total y totales por mes (módulo puro)
  numeracion.js  formato y siguiente número de cotización
  almacen.js     lectura y escritura segura del archivo JSON
  documento.js   HTML imprimible de una cotización
  servidor.js    servidor HTTP, API y archivos estáticos
public/
  index.html     formulario e historial
  app.js         lógica de la página
  estilos.css    estilos de la aplicación
data/
  semilla.json   cotizaciones de ejemplo para el primer arranque
test/
  calculo.test.js
```

## Licencia

MIT — ver [LICENSE](LICENSE).
