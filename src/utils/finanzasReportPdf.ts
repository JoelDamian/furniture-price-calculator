import jsPDF from 'jspdf';
import { autoTable } from 'jspdf-autotable';
import type { FinanzasReportData } from './finanzasReportUtils';
import { reportView } from './finanzasReportView';

const navy = '#0b294f';
const pale = '#e4eef9';
const green = '#146018';
const red = '#b41912';
const white = '#ffffff';

export function createFinanzasReportPdf(report: FinanzasReportData) {
  const pdf = new jsPDF({ unit: 'pt', format: 'a4', compress: true });
  const view = reportView(report);
  const left = 30;
  const width = pdf.internal.pageSize.getWidth() - 2 * left;
  const half = (width - 18) / 2;

  function box(x: number, y: number, w: number, h: number, color: string) {
    pdf.setFillColor(color).roundedRect(x, y, w, h, 7, 7, 'F');
  }

  function label(text: string, x: number, y: number, size: number, color = navy, max = width) {
    pdf.setFont('helvetica', 'bold').setFontSize(size).setTextColor(color);
    pdf.setFontSize(size * Math.min(1, max / pdf.getTextWidth(text))).text(text, x, y);
  }

  function paragraph(text: string, y: number) {
    pdf.setFont('helvetica', 'normal').setFontSize(15).setTextColor('#162437');
    pdf.text(text, left + 10, y, { maxWidth: width - 20, lineHeightFactor: 1.4 });
  }

  function header() {
    label('Reporte financiero', left, 57, 34);
    label('Periodo: ' + view.period, left, 86, 17);
    pdf.setDrawColor(navy).setLineWidth(2).line(left, 103, left + width, 103);
  }

  function icon(people: boolean, x: number, y: number, color: string) {
    pdf.setDrawColor(color).setLineWidth(2);
    if (people) {
      for (const dx of [-10, 10, 0]) {
        pdf.circle(x + dx, y - (dx ? 3 : 7), dx ? 3 : 4);
        pdf.roundedRect(x + dx - 5, y + (dx ? 3 : 0), 10, 9, 3, 3);
      }
    } else {
      pdf.lines([[14, -7], [14, 7], [-14, 7], [-14, -7]], x - 14, y - 6);
      for (const dy of [0, 6]) pdf.lines([[14, 7], [14, -7]], x - 14, y + dy);
    }
  }

  header();
  box(left, 136, width, 47, pale);
  label('Resumen ejecutivo', 48, 167, 23);
  paragraph(view.intro, 209);
  [view.jobs, view.employees].forEach((text, i) => {
    const x = left + i * (half + 18);
    box(x, 270, half, 76, '#f5f8fc');
    pdf.setDrawColor('#bbcee6').setLineWidth(1).roundedRect(x, 270, half, 76, 7, 7);
    icon(Boolean(i), x + 37, 308, navy);
    label(text, x + 68, 315, 21, navy, half - 80);
  });
  view.metrics.forEach(({ label: title, value, profit }, i) => {
    const x = left + (i % 2) * (half + 18);
    const y = 380 + Math.floor(i / 2) * 127;
    const loss = profit != null && profit < 0;
    const color = profit == null ? navy : loss ? red : green;
    box(x, y, half, 105, profit == null ? pale : loss ? '#ffeded' : '#ebf6e9');
    pdf.setFillColor(profit == null ? '#237df0' : color).roundedRect(x + 6, y + 11, 6, 83, 3, 3, 'F');
    label(title, x + 24, y + 34, 16, navy, half - 36);
    label(value, x + 24, y + 79, 26, color, half - 36);
  });
  box(left, 650, width, 47, pale);
  [10, 17, 25].forEach((h, i) => pdf.setFillColor(navy).rect(48 + i * 8, 686 - h, 6, h, 'F'));
  label('Conclusión del periodo', 85, 681, 21);
  paragraph(view.conclusion, 724);

  view.tables.forEach(({ title, headers, rows, empty, totals }, index) => {
    const payments = index === 1;
    pdf.addPage();
    autoTable(pdf, {
      margin: { left, right: left, top: 182, bottom: 36 },
      startY: 182,
      willDrawPage() {
        header();
        box(left, 122, width, 47, navy);
        icon(payments, 62, 145, white);
        label(title, 95, 152, 20, white, width - 76);
      },
      head: [headers],
      body: rows.length ? rows : [[{ content: empty, colSpan: headers.length }]],
      foot: [[{ content: totals[0], colSpan: headers.length - totals.length + 1 }, ...totals.slice(1)]],
      showFoot: 'lastPage',
      rowPageBreak: 'avoid',
      theme: 'grid',
      styles: { fontSize: 11, cellPadding: 6, valign: 'middle', textColor: '#162437', lineColor: '#d6dee7', minCellHeight: 43 },
      headStyles: { fillColor: '#dfe8f3', textColor: navy, minCellHeight: 35 },
      alternateRowStyles: { fillColor: '#f6f8fb' },
      footStyles: { fillColor: navy, textColor: white, fontSize: 12, minCellHeight: 48 },
      columnStyles: payments
        ? { 0: { cellWidth: 105 }, 1: { cellWidth: 90 }, 2: { cellWidth: 110 } }
        : { 0: { cellWidth: 30 }, 2: { cellWidth: 71 }, 3: { cellWidth: 71 }, 4: { cellWidth: 104 }, 5: { cellWidth: 104 } },
      didParseCell({ cell, column, row, section }) {
        const i = column.index;
        if (section === 'foot') {
          if (i) cell.styles.halign = 'right';
          if (payments && i) Object.assign(cell.styles, { fillColor: pale, textColor: navy });
          return;
        }
        if (payments ? i === 2 : i >= 4) cell.styles.halign = 'right';
        if (section !== 'body' || !rows.length) return;
        if (payments && i === 0) Object.assign(cell.styles, { fillColor: pale, textColor: navy, fontStyle: 'bold' });
        if (!payments && i === 1) cell.styles.fontStyle = 'bold';
        if (!payments && i === 5) {
          cell.styles.fontStyle = 'bold';
          cell.styles.textColor = report.projects[row.index].ganancia < 0 ? red : green;
        }
      },
    });
  });
  return pdf;
}

export function downloadFinanzasReportPdf(report: FinanzasReportData) {
  createFinanzasReportPdf(report).save(`reporte-financiero-${report.startDate}-${report.endDate}.pdf`);
}
