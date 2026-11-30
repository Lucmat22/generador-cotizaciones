function formatearNumero(secuencia) {
  if (!Number.isInteger(secuencia) || secuencia <= 0) {
    throw new Error("La secuencia debe ser un entero positivo");
  }
  return `COT-${String(secuencia).padStart(4, "0")}`;
}

function siguienteNumero(ultimoNumero) {
  const ultimo = Number(ultimoNumero) || 0;
  return formatearNumero(ultimo + 1);
}

module.exports = { formatearNumero, siguienteNumero };
