import { type FinanzasReportData, formatReportCurrency, formatReportDate as date, getOrgLabel } from './finanzasReportUtils';

const money = (value: number) => 'Bs. ' + formatReportCurrency(value);

export function reportView({ projects, employeePayments, summary, startDate, endDate }: FinanzasReportData) {
  const count = new Set(employeePayments.map(item => item.employeeId)).size;
  const employees = count === 1 ? '1 empleado' : count + ' empleados';
  const jobs = projects.length === 1 ? '1 proyecto' : projects.length + ' proyectos';
  const expenses = money(summary.totalProjectExpenses);
  const gross = money(summary.totalProjectProfit);
  const salaries = money(summary.totalSalaryExpenses);
  const net = money(summary.netProfit);
  const areas = new Set(projects.map(p => getOrgLabel(p.idOrg)));
  const mixed = areas.size > 1;

  return {
    period: date(startDate) + ' - ' + date(endDate),
    jobs, employees,
    intro: 'El reporte incluye los proyectos y pagos a empleados cuya fecha de fin está dentro del periodo seleccionado.',
    metrics: [
      { label: 'Gastos por proyecto', value: expenses },
      { label: 'Ganancia bruta de proyectos', value: gross, profit: summary.totalProjectProfit },
      { label: 'Gastos en salarios', value: salaries },
      { label: 'Ganancia neta', value: net, profit: summary.netProfit },
    ],
    conclusion: `En el periodo se ${projects.length === 1 ? 'finalizó' : 'finalizaron'} ${jobs}. Los gastos de proyectos sumaron ${expenses} y la ganancia bruta fue de ${gross}. Tras descontar ${salaries} en salarios, la ganancia neta fue de ${net}.`,
    tables: [
      {
        title: 'Proyectos finalizados en el periodo',
        headers: ['#', areas.size === 1 ? 'Proyecto (' + [...areas][0] + ')' : 'Proyecto', 'Inicio', 'Fin', 'Gasto total', 'Ganancia'],
        rows: projects.map((p, i) => [
          String(i + 1), mixed ? p.name + '\n(' + getOrgLabel(p.idOrg) + ')' : p.name,
          date(p.createdAt), date(p.finishedAt ?? ''), money(p.gastoTotal), money(p.ganancia),
        ]),
        empty: 'No hay proyectos finalizados en este periodo',
        totals: ['Totales', expenses, gross],
      },
      {
        title: 'Pagos a empleados en el periodo',
        headers: ['Empleado', 'Periodo', 'Monto', 'Descripción'],
        rows: employeePayments.map(({ employeeName, payment: p }) => [
          employeeName, date(p.startDate) + ' - ' + date(p.endDate), money(p.amount), p.description || '—',
        ]),
        empty: 'No hay pagos en este periodo',
        totals: [`Total gastos en salarios (${employees})`, salaries],
      },
    ],
  };
}
