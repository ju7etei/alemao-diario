// Repetição espaçada (algoritmo SM-2 com passos curtos para iniciantes).
// Notas: 0 = De novo, 3 = Difícil, 4 = Bom, 5 = Fácil.
import { hoje, somarDias, diasEntre } from './datas.js';

export const NOTAS = [
  { q: 0, rotulo: 'De novo', tecla: '1' },
  { q: 3, rotulo: 'Difícil', tecla: '2' },
  { q: 4, rotulo: 'Bom', tecla: '3' },
  { q: 5, rotulo: 'Fácil', tecla: '4' },
];

export function novoEstado() {
  return { ef: 2.5, int: 0, reps: 0, due: hoje(), lapsos: 0, visto: hoje(), acertos: 0, erros: 0 };
}

function proximoIntervalo(st, q) {
  if (q < 3) return 1;
  if (st.reps === 0) return q === 5 ? 3 : 1;
  if (st.reps === 1) return q === 3 ? 2 : q === 4 ? 3 : 5;
  const base = st.int * (q === 3 ? 1.2 : q === 5 ? st.ef * 1.3 : st.ef);
  return Math.max(st.int + 1, Math.round(base));
}

export function previa(st, q) {
  return proximoIntervalo(st || novoEstado(), q);
}

export function revisar(stAntigo, q) {
  const st = { ...(stAntigo || novoEstado()) };
  const int = proximoIntervalo(st, q);
  if (q < 3) {
    st.reps = 0; st.lapsos += 1; st.erros += 1;
  } else {
    st.reps += 1; st.acertos += 1;
  }
  st.ef = Math.max(1.3, st.ef + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));
  st.int = int;
  st.due = somarDias(hoje(), int);
  st.ultimo = hoje();
  return st;
}

export const estaVencido = (st) => st && diasEntre(st.due, hoje()) >= 0;
export const dominado = (st) => st && st.int >= 21;
export const aprendendo = (st) => st && st.int < 21;
