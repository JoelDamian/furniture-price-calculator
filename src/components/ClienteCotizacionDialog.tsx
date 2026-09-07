import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  FormControlLabel,
  IconButton,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
  Checkbox,
} from '@mui/material';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import AddIcon from '@mui/icons-material/Add';
import { Cotizacion } from '../models/Interfaces';
import { createClienteCotizacionPdf, generateClienteCotizacionPdf, ClienteCotizacionData, ClienteCotizacionItem } from '../utils/clienteCotizacionPdf';
import { CotizacionClienteRecord, getNextNumeroCotizacion, saveCotizacionCliente, updateCotizacionCliente } from '../services/cotizacionClienteService';

interface ClienteCotizacionDialogProps {
  open: boolean;
  cotizaciones: Cotizacion[];
  cotizacionesDisponibles: Cotizacion[];
  record?: CotizacionClienteRecord;
  readOnly?: boolean;
  onSaved?: () => void;
  onClose: () => void;
}

const today = () => new Date().toISOString().slice(0, 10);

const sanitizeAmount = (value: string): string => {
  const normalized = value.replace(',', '.').replace(/[^0-9.]/g, '');
  const [integerPart = '', ...decimalParts] = normalized.split('.');
  const decimalPart = decimalParts.join('').slice(0, 2);
  if (!decimalParts.length) return integerPart;
  return `${integerPart || '0'}.${decimalPart}`;
};

const sanitizeQuantity = (value: string): string => value.replace(/\D/g, '').slice(0, 4);

const itemTotal = (item: ClienteCotizacionItem): number =>
  (Number(item.precioUnitario) || 0) * (Number(item.cantidad) || 0);

export const ClienteCotizacionDialog: React.FC<ClienteCotizacionDialogProps> = ({
  open,
  cotizaciones,
  cotizacionesDisponibles,
  record,
  readOnly = false,
  onSaved,
  onClose,
}) => {
  const [items, setItems] = useState<ClienteCotizacionItem[]>([]);
  const [fecha, setFecha] = useState(today());
  const [descuento, setDescuento] = useState('0');
  const [especificaciones, setEspecificaciones] = useState('COTIZADO CON MELAMINA DE BLANCA Y DE COLOR DE 15MM\nINCLUYE INSTALACION\nINCLUYE LUCES LED');
  const [validez, setValidez] = useState('3 dias');
  const [tiempoEntrega, setTiempoEntrega] = useState('15 dias habiles posteriores a la firma del contrato');
  const [conFactura, setConFactura] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [printWhenReady, setPrintWhenReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const previewFrameRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (!open) return;
    setItems(record?.items ?? cotizaciones.map((cotizacion) => ({
      nombre: cotizacion.nombre,
      precioUnitario: cotizacion.precioVentaConIva.toFixed(2),
      cantidad: '1',
      costoFinal: cotizacion.precioVentaConIva.toFixed(2),
    })));
    setFecha(record?.fecha ?? today());
    setDescuento(record ? String(record.descuento) : '0');
    setEspecificaciones(record?.especificaciones ?? 'COTIZADO CON MELAMINA DE BLANCA Y DE COLOR DE 15MM\nINCLUYE INSTALACION\nINCLUYE LUCES LED');
    setValidez(record?.validez ?? '3 dias');
    setTiempoEntrega(record?.tiempoEntrega ?? '15 dias habiles posteriores a la firma del contrato');
    setConFactura(record?.conFactura ?? false);
  }, [open, cotizaciones, record]);

  useEffect(() => {
    window.dispatchEvent(new CustomEvent('cliente-cotizacion-dialog', { detail: { open } }));
    return () => window.dispatchEvent(new CustomEvent('cliente-cotizacion-dialog', { detail: { open: false } }));
  }, [open]);

  const subtotal = useMemo(() => items.reduce((sum, item) => sum + itemTotal(item), 0), [items]);
  const descuentoNumero = Math.min(Math.max(Number(descuento) || 0, 0), subtotal);
  const total = subtotal - descuentoNumero;
  const factura = conFactura ? total * 0.16 : 0;
  const totalConFactura = total + factura;
  const canGenerate = items.length > 0 && !!fecha && items.every((item) => item.nombre.trim() && item.precioUnitario !== '' && item.cantidad !== '' && Number(item.cantidad) > 0);
  const itemsDisponibles = useMemo(
    () => cotizacionesDisponibles.filter((cotizacion) => !items.some((item) => item.nombre === cotizacion.nombre)),
    [cotizacionesDisponibles, items]
  );

  const updateItem = (index: number, field: keyof ClienteCotizacionItem, value: string) => {
    setItems((current) => current.map((item, itemIndex) =>
      itemIndex === index
        ? {
            ...item,
            [field]: field === 'precioUnitario'
              ? sanitizeAmount(value)
              : field === 'cantidad'
                ? sanitizeQuantity(value)
                : value,
            ...(field === 'precioUnitario' || field === 'cantidad'
              ? { costoFinal: field === 'precioUnitario'
                ? ((Number(sanitizeAmount(value)) || 0) * (Number(item.cantidad) || 0)).toFixed(2)
                : ((Number(item.precioUnitario) || 0) * (Number(sanitizeQuantity(value)) || 0)).toFixed(2) }
              : {}),
          }
        : item
    ));
  };

  const removeItem = (index: number) => {
    setItems((current) => current.filter((_, itemIndex) => itemIndex !== index));
  };

  const addItem = (id: string) => {
    const cotizacion = cotizacionesDisponibles.find((item) => item.id === id);
    if (!cotizacion) return;
    setItems((current) => [...current, {
      nombre: cotizacion.nombre,
      precioUnitario: cotizacion.precioVentaConIva.toFixed(2),
      cantidad: '1',
      costoFinal: cotizacion.precioVentaConIva.toFixed(2),
    }]);
  };

  const addCustomItem = () => {
    setItems((current) => [...current, { nombre: '', precioUnitario: '', cantidad: '1', costoFinal: '0.00' }]);
  };

    const buildData = (numeroCotizacion?: number): ClienteCotizacionData => ({
      items,
      fecha,
      numero: numeroCotizacion ? String(numeroCotizacion) : undefined,
      descuento: descuentoNumero,
      conFactura,
      especificaciones,
      validez,
      tiempoEntrega,
  });

  const buildPayload = () => ({
    items,
    fecha,
    descuento: descuentoNumero,
    conFactura,
    subtotal,
    totalSinFactura: total,
    factura,
    totalFinal: totalConFactura,
    especificaciones,
    validez,
    tiempoEntrega,
    createdAt: record?.createdAt ?? new Date().toISOString(),
  });

  const handleGenerate = async () => {
    if (!canGenerate || saving) return;
    setSaving(true);
    try {
      const totalSinFactura = total;
      const payload = buildPayload();
      const saved = record
        ? { numeroCotizacion: record.numeroCotizacion }
        : await saveCotizacionCliente(payload);
      if (record) await updateCotizacionCliente(record.id, payload);
      await generateClienteCotizacionPdf(buildData(saved.numeroCotizacion));
      onSaved?.();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handlePreview = async (print = false) => {
    const numeroCotizacion = record?.numeroCotizacion ?? await getNextNumeroCotizacion();
    const pdf = await createClienteCotizacionPdf(buildData(numeroCotizacion));
    const nextUrl = URL.createObjectURL(pdf.output('blob'));
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPrintWhenReady(print);
    setPreviewUrl(nextUrl);
  };

  const handleClosePreview = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setPrintWhenReady(false);
  };

  return (
    <Dialog open={open} onClose={onClose} fullScreen>
      <DialogTitle>Cotizacion para cliente</DialogTitle>
      <DialogContent dividers>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
          <Typography variant="subtitle1" fontWeight={700}>
            Items de venta
          </Typography>
          <Button variant="outlined" startIcon={<AddIcon />} onClick={addCustomItem} disabled={readOnly}>
            Añadir item
          </Button>
        </Stack>
        <Stack spacing={1.5} sx={{ mb: 3 }}>
          {items.map((item, index) => (
            <Stack key={index} direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
              <TextField
                label="Nombre"
                value={item.nombre}
                onChange={(event) => updateItem(index, 'nombre', event.target.value)}
                disabled={readOnly}
                fullWidth
                size="small"
              />
              <TextField
                label="P.U (Bs)"
                type="text"
                inputMode="decimal"
                value={item.precioUnitario}
                onChange={(event) => updateItem(index, 'precioUnitario', event.target.value)}
                disabled={readOnly}
                sx={{ minWidth: { sm: 150 } }}
                size="small"
              />
              <TextField
                label="Cant."
                type="text"
                inputMode="numeric"
                value={item.cantidad}
                onChange={(event) => updateItem(index, 'cantidad', event.target.value)}
                disabled={readOnly}
                sx={{ minWidth: { sm: 100 } }}
                size="small"
              />
              <TextField
                label="Total (Bs)"
                value={itemTotal(item).toFixed(2)}
                InputProps={{ readOnly: true }}
                sx={{ minWidth: { sm: 150 } }}
                size="small"
              />
              <IconButton color="error" onClick={() => removeItem(index)} disabled={readOnly} aria-label={`Quitar ${item.nombre}`}>
                <DeleteOutlineIcon />
              </IconButton>
            </Stack>
          ))}
        </Stack>

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 3 }}>
          <FormControl sx={{ minWidth: 280 }}>
            <Select
              value=""
              displayEmpty
              onChange={(event) => addItem(event.target.value)}
              renderValue={() => 'Añadir cotización'}
              disabled={readOnly || !itemsDisponibles.length}
            >
              <MenuItem value="" disabled>Añadir cotización</MenuItem>
              {itemsDisponibles.map((cotizacion) => (
                <MenuItem key={cotizacion.id} value={cotizacion.id}>
                  {cotizacion.nombre} - {cotizacion.precioVentaConIva.toFixed(2)} Bs
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControlLabel
            control={<Checkbox checked={conFactura} onChange={(event) => setConFactura(event.target.checked)} disabled={readOnly} />}
            label="Con Factura (16%)"
          />
        </Stack>

        <Divider sx={{ mb: 2 }} />
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2 }}>
          <TextField label="Fecha" type="date" value={fecha} onChange={(event) => setFecha(event.target.value)} disabled={readOnly} InputLabelProps={{ shrink: true }} fullWidth />
          <TextField label="Descuento (Bs)" type="number" value={descuento} onChange={(event) => setDescuento(event.target.value)} disabled={readOnly} inputProps={{ min: 0, step: 0.01 }} fullWidth />
        </Stack>
        <Stack spacing={2}>
          <TextField label="Especificaciones" value={especificaciones} onChange={(event) => setEspecificaciones(event.target.value)} disabled={readOnly} multiline minRows={3} fullWidth />
          <TextField label="Validez de la propuesta" value={validez} onChange={(event) => setValidez(event.target.value)} disabled={readOnly} fullWidth />
          <TextField label="Tiempo de entrega" value={tiempoEntrega} onChange={(event) => setTiempoEntrega(event.target.value)} disabled={readOnly} fullWidth />
        </Stack>

        <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end', gap: 3 }}>
          <Typography>Subtotal: <strong>{subtotal.toFixed(2)} Bs</strong></Typography>
          <Typography color="primary" fontWeight={700}>Total final: {totalConFactura.toFixed(2)} Bs</Typography>
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{readOnly ? 'Cerrar' : 'Cancelar'}</Button>
        <Button onClick={() => handlePreview()} disabled={!canGenerate}>
          Previsualizar PDF
        </Button>
        <Button onClick={() => handlePreview(true)} variant="outlined" disabled={!canGenerate}>
          Imprimir
        </Button>
        {!readOnly && <Button onClick={handleGenerate} variant="contained" disabled={!canGenerate || saving}>
          {saving ? 'Guardando...' : record ? 'Guardar y descargar' : 'Generar'}
        </Button>}
      </DialogActions>

      <Dialog open={!!previewUrl} onClose={handleClosePreview} fullWidth maxWidth="lg">
        <DialogTitle>Vista previa de cotización</DialogTitle>
        <DialogContent dividers sx={{ p: 0, height: '75vh' }}>
          {previewUrl && (
            <iframe
              ref={previewFrameRef}
              title="Vista previa de la cotización"
              src={previewUrl}
              onLoad={() => {
                if (printWhenReady) {
                  previewFrameRef.current?.contentWindow?.print();
                  setPrintWhenReady(false);
                }
              }}
              style={{ border: 0, width: '100%', height: '100%' }}
            />
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClosePreview}>Cerrar</Button>
          <Button onClick={() => previewFrameRef.current?.contentWindow?.print()} variant="contained">
            Imprimir
          </Button>
        </DialogActions>
      </Dialog>
    </Dialog>
  );
};
