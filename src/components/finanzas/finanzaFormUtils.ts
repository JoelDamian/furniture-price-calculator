import { Finanza, FinanzaLineItem } from '../../models/Interfaces';
import {
  calcCostoFinal,
  calcGanancia,
  calcGastoTotal,
  calcSaldo,
  formatDecimal,
  parseDecimal,
} from '../../utils/finanzasCalculations';

export interface FinanzaFormData {
  name: string;
  idOrg: number;
  onAccount: string;
  discount: string;
  sellItems: FinanzaLineItem[];
  expenseItems: FinanzaLineItem[];
  finishedAt?: string | null;
}

export const createEmptyForm = (idOrg: number): FinanzaFormData => ({
  name: '',
  idOrg,
  onAccount: '',
  discount: '',
  sellItems: [],
  expenseItems: [],
  finishedAt: '',
});

export const finanzaToForm = (finanza: Finanza): FinanzaFormData => ({
  name: finanza.name,
  idOrg: finanza.idOrg,
  onAccount: formatDecimal(finanza.onAccount),
  discount: formatDecimal(finanza.discount),
  sellItems: finanza.sellItems.length
    ? finanza.sellItems.map((item) => ({
        name: item.name,
        cost: formatDecimal(item.cost),
        cantidad: formatDecimal(item.cantidad || '1'),
      }))
    : [],
  expenseItems: finanza.expenseItems.length
    ? finanza.expenseItems.map((item) => ({
        name: item.name,
        cost: formatDecimal(item.cost),
        cantidad: formatDecimal(item.cantidad || '1'),
      }))
    : [],
  finishedAt: finanza.finishedAt ? finanza.finishedAt.split('T')[0] : '',
});

export interface FinanzaDates {
  createdAt: string;
  finishedAt: string | null;
}

export const formatFinanzaDate = (iso: string | null | undefined, pendingLabel?: string): string => {
  if (!iso) return pendingLabel ?? '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('es-PE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const buildFinanzaPayload = (
  form: FinanzaFormData,
  dates: FinanzaDates
): Omit<Finanza, 'id'> => {
  const filterValidItems = (items: FinanzaLineItem[]) =>
    items.filter((item) => item.name.trim() || parseDecimal(item.cost) > 0);

  const sellItems = filterValidItems(form.sellItems).map(({ name, cost, cantidad }) => ({
    name,
    cost: cost || '0',
    cantidad: cantidad || '1',
  }));
  const expenseItems = filterValidItems(form.expenseItems).map(({ name, cost, cantidad }) => ({
    name,
    cost: cost || '0',
    cantidad: cantidad || '1',
  }));
  const discount = parseDecimal(form.discount);
  const onAccount = parseDecimal(form.onAccount);
  const costoFinal = calcCostoFinal(sellItems, discount);
  const gastoTotal = calcGastoTotal(expenseItems);
  const saldo = calcSaldo(costoFinal, onAccount);
  const finishedAt =
    form.finishedAt !== undefined && form.finishedAt !== null && form.finishedAt !== ''
      ? new Date(`${form.finishedAt}T12:00:00`).toISOString()
      : dates.finishedAt;

  return {
    name: form.name,
    idOrg: form.idOrg,
    onAccount,
    discount,
    sellItems,
    expenseItems,
    costoFinal,
    saldo,
    gastoTotal,
    ganancia: calcGanancia(costoFinal, gastoTotal),
    createdAt: dates.createdAt,
    finishedAt,
  };
};
