import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import FacebookIcon from '@mui/icons-material/Facebook';
import InstagramIcon from '@mui/icons-material/Instagram';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import jsPDF from 'jspdf';

export interface ClienteCotizacionItem {
  nombre: string;
  precioUnitario: string;
  cantidad: string;
  costoFinal: string;
}

export interface ClienteCotizacionData {
  items: ClienteCotizacionItem[];
  fecha: string;
  numero?: string;
  descuento: number;
  conFactura?: boolean;
  especificaciones: string;
  validez: string;
  tiempoEntrega: string;
}

const PINK = '#e64f7b';
const LIGHT_PINK = '#f7b0c2';
const GREY = '#d9d9d9';

const money = (value: number) => `${value.toLocaleString('es-BO', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} Bs`;

const wrapLines = (pdf: jsPDF, text: string, maxWidth: number) =>
  pdf.splitTextToSize(text || '-', maxWidth) as string[];

const formatDate = (value: string): string => {
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

const loadLogo = async (): Promise<string | null> => {
  try {
    const response = await fetch('/images/logo-armonya.png');
    if (!response.ok) return null;
    const blob = await response.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
};

const loadMuiIcon = async (Icon: React.ElementType): Promise<string | null> => {
  try {
    const renderedSvg = renderToStaticMarkup(
      React.createElement(Icon, {
        width: 32,
        height: 32,
        viewBox: '0 0 24 24',
      })
    );
    const svg = renderedSvg
      .replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" fill="#777777" ')
      .replaceAll('currentColor', '#777777');
    const objectUrl = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    const image = new Image();
    await new Promise<void>((resolve, reject) => {
      image.onload = () => {
        URL.revokeObjectURL(objectUrl);
        resolve();
      };
      image.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('No se pudo cargar el icono'));
      };
      image.src = objectUrl;
    });
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const context = canvas.getContext('2d');
    if (!context) return null;
    context.drawImage(image, 0, 0, 64, 64);
    return canvas.toDataURL('image/png');
  } catch {
    return null;
  }
};

export async function createClienteCotizacionPdf(data: ClienteCotizacionData): Promise<jsPDF> {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'letter' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const left = 68;
  const right = pageWidth - 42;
  const contentWidth = right - left;
  const subtotal = data.items.reduce((sum, item) => sum + Math.max(0, Number(item.costoFinal) || 0), 0);
  const descuento = Math.min(Math.max(0, data.descuento), subtotal);
  const totalSinFactura = subtotal - descuento;
  const factura = data.conFactura ? totalSinFactura * 0.16 : 0;
  const total = totalSinFactura + factura;

  const logo = await loadLogo();
  const contactIcons = await Promise.all([
    loadMuiIcon(FacebookIcon),
    loadMuiIcon(InstagramIcon),
    loadMuiIcon(EmailOutlinedIcon),
    loadMuiIcon(WhatsAppIcon),
    loadMuiIcon(LocationOnIcon),
  ]);

  const itemWidth = contentWidth * 0.52;
  const unitWidth = contentWidth * 0.17;
  const quantityWidth = contentWidth * 0.10;
  const totalWidth = contentWidth - itemWidth - unitWidth - quantityWidth;
  const drawPageFrame = () => {
    pdf.setFillColor(PINK);
    pdf.rect(0, 0, 30, pageHeight, 'F');
    pdf.setFillColor('#555555');
    pdf.rect(30, 0, 5, pageHeight, 'F');
    if (logo) {
      const properties = pdf.getImageProperties(logo);
      const box = { x: left + 2, y: 16, width: 125, height: 125 };
      const scale = Math.min(box.width / properties.width, box.height / properties.height);
      const width = properties.width * scale;
      const height = properties.height * scale;
      pdf.addImage(logo, 'PNG', box.x + (box.width - width) / 2, box.y + (box.height - height) / 2, width, height, undefined, 'FAST');
    }
    const contactX = 350;
    const contactTextX = contactX + 30;
    const contactRows = [34, 56, 78, 100, 122];
    pdf.setTextColor('#777777');
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    contactIcons.forEach((icon, index) => {
      if (icon) pdf.addImage(icon, 'PNG', contactX, contactRows[index] - 15, 15, 15, undefined, 'FAST');
    });
    ['Armonya Studio', '@armonya.studio', 'montecinosyaz@gmail.com', '68496588', 'Av. Simon Bolivar #344'].forEach((text, index) => {
      pdf.text(text, contactTextX, contactRows[index] - 3);
    });
    pdf.setTextColor(PINK);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(20);
    pdf.text('COTIZACION', right, 151, { align: 'right' });
    pdf.setFontSize(10);
    pdf.setTextColor('#777777');
    pdf.text(data.numero ? `${data.numero} / ${data.fecha.slice(0, 4)}` : data.fecha.slice(0, 4), right, 171, { align: 'right' });
    pdf.setTextColor(PINK);
    pdf.setFontSize(10);
    pdf.text('FECHA', left, 194);
    pdf.setTextColor('#222222');
    pdf.setFont('helvetica', 'normal');
    pdf.text(formatDate(data.fecha), left + 66, 194);
  };

  const drawTable = (items: ClienteCotizacionItem[]) => {
    const tableTop = 220;
    pdf.setFillColor(PINK);
    const columns = [left, left + itemWidth, left + itemWidth + unitWidth, left + itemWidth + unitWidth + quantityWidth];
    const widths = [itemWidth - 4, unitWidth - 4, quantityWidth - 4, totalWidth];
    columns.forEach((column, index) => pdf.rect(column, tableTop, widths[index], 28, 'F'));
    pdf.setTextColor('#ffffff');
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9);
    pdf.text('ITEM', left + (itemWidth - 4) / 2, tableTop + 19, { align: 'center' });
    pdf.text('P.U', columns[1] + widths[1] / 2, tableTop + 19, { align: 'center' });
    pdf.text('CANT', columns[2] + widths[2] / 2, tableTop + 19, { align: 'center' });
    pdf.text('TOTAL S/F', columns[3] + widths[3] / 2, tableTop + 19, { align: 'center' });
    let rowTop = tableTop + 34;
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    items.forEach((item, index) => {
      const lines = wrapLines(pdf, item.nombre, itemWidth - 18);
      const rowHeight = Math.max(24, lines.length * 11 + 10);
      pdf.setFillColor(index % 2 === 0 ? LIGHT_PINK : GREY);
      columns.forEach((column, columnIndex) => pdf.rect(column, rowTop, widths[columnIndex], rowHeight, 'F'));
      pdf.setTextColor('#222222');
      pdf.text(lines, left + (itemWidth - 4) / 2, rowTop + rowHeight / 2 + 3, { align: 'center' });
      pdf.text(money(Number(item.precioUnitario) || 0), columns[1] + widths[1] / 2, rowTop + rowHeight / 2 + 3, { align: 'center' });
      pdf.text(item.cantidad, columns[2] + widths[2] / 2, rowTop + rowHeight / 2 + 3, { align: 'center' });
      pdf.text(money(Number(item.costoFinal) || 0), columns[3] + widths[3] / 2, rowTop + rowHeight / 2 + 3, { align: 'center' });
      rowTop += rowHeight + 4;
    });
    return rowTop;
  };

  const drawFooter = (rowTop: number) => {
    if (descuento > 0) {
      pdf.setTextColor('#222222');
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(11);
      pdf.text('SUBTOTAL', right - 190, rowTop + 16);
      pdf.text(money(subtotal), right, rowTop + 16, { align: 'right' });
      rowTop += 24;
      pdf.setTextColor(PINK);
      pdf.text('*DESCUENTO', right - 190, rowTop + 16);
      pdf.text(`-${money(descuento)}`, right, rowTop + 16, { align: 'right' });
      rowTop += 24;
    }
    pdf.setTextColor('#222222');
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(11);
    pdf.text('TOTAL FINAL', right - 190, rowTop + 25);
    pdf.text(money(total), right, rowTop + 25, { align: 'right' });
    return rowTop + 25;
  };

  const drawDetails = (rowTop: number) => {
    const detailsTop = Math.max(rowTop + 88, pageHeight - (descuento > 0 ? 270 : 240));
    const labelStyle = () => { pdf.setTextColor(PINK); pdf.setFont('helvetica', 'bold'); pdf.setFontSize(9); };
    const valueStyle = () => { pdf.setTextColor('#222222'); pdf.setFont('helvetica', 'normal'); pdf.setFontSize(9); };
    let detailY = detailsTop;
    const drawLabelValue = (label: string, value: string, indent = 0) => {
      labelStyle();
      pdf.text(label, left, detailY);
      detailY += 16;
      valueStyle();
      wrapLines(pdf, value, contentWidth - indent).forEach((line) => { pdf.text(line, left + indent, detailY); detailY += 14; });
      detailY += 5;
    };
    if (descuento > 0) {
      labelStyle();
      wrapLines(pdf, '+ EL DESCUENTO SOLO APLICA SI SE EJECUTARÁN TODOS LOS ITEMS DE LA COTIZACIÓN, NO POR SEPARADO.', contentWidth).forEach((line) => { pdf.text(line, left, detailY); detailY += 14; });
      detailY += 8;
    }
    drawLabelValue('ESPECIFICACIONES', data.especificaciones || '-');
    drawLabelValue('TIEMPO DE ENTREGA', data.tiempoEntrega || '-', 16);
    drawLabelValue('FORMA DE PAGO', '50% DE ADELANTO SALDO CONTRA ENTREGA', 16);
    drawLabelValue('VALIDEZ DE LA PROPUESTA', data.validez || '-', 16);
    valueStyle();
    wrapLines(pdf, 'ANTE CUALQUIER DUDA O INCOGNITA NO DUDE EN CONSULTARNOS, SIN OTRO PARTICULAR,\nME ES GRATO SALUDARLE MUY ATENTAMENTE:', contentWidth - 16).forEach((line) => { pdf.text(line, left + 16, detailY); detailY += 14; });
    labelStyle();
    pdf.setFontSize(12);
    pdf.text('ARQ. YAZMIN MONTECINOS', right, Math.min(detailY + 18, pageHeight - 32), { align: 'right' });
  };

  const itemsPerPage = 7;
  const pages = data.items.length ? Array.from({ length: Math.ceil(data.items.length / itemsPerPage) }, (_, index) => data.items.slice(index * itemsPerPage, (index + 1) * itemsPerPage)) : [[]];
  pages.forEach((pageItems, pageIndex) => {
    if (pageIndex > 0) pdf.addPage('letter', 'portrait');
    drawPageFrame();
    const rowTop = drawTable(pageItems);
    drawDetails(drawFooter(rowTop));
  });
  return pdf;
}

export async function generateClienteCotizacionPdf(data: ClienteCotizacionData): Promise<void> {
  const pdf = await createClienteCotizacionPdf(data);
  pdf.save(`cotizacion-cliente-${data.fecha}.pdf`);
}
