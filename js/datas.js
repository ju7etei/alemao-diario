// Datas no formato AAAA-MM-DD, no fuso do aparelho.
export function hoje(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export function paraData(iso) { const [a, m, d] = iso.split('-').map(Number); return new Date(a, m - 1, d); }
export function somarDias(iso, n) { const d = paraData(iso); d.setDate(d.getDate() + n); return hoje(d); }
export function diasEntre(a, b) { return Math.round((paraData(b) - paraData(a)) / 86400000); }
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export function dataCurta(iso) { const d = paraData(iso); return `${d.getDate()} ${MESES[d.getMonth()]}`; }
