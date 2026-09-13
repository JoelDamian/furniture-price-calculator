import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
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
import CalculateOutlinedIcon from '@mui/icons-material/CalculateOutlined';
import CloseIcon from '@mui/icons-material/Close';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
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
    <Dialog
      open={open}
      onClose={onClose}
      fullScreen
      PaperProps={{
        sx: {
          bgcolor: '#fff',
          borderRadius: { xs: 0, sm: 2 },
          overflow: 'hidden',
        },
      }}
    >
      <DialogTitle
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          px: { xs: 2, sm: 3 },
          py: 1.25,
          bgcolor: '#ed1767',
          backgroundImage: 'linear-gradient(110deg, #f31870 0%, #e91664 55%, #d9165d 100%)',
          color: '#fff',
          fontSize: { xs: '1rem', sm: '1.1rem' },
          fontWeight: 700,
        }}
      >
        <Box sx={{ width: 34, height: 34, borderRadius: '50%', bgcolor: '#fff', color: '#e91664', display: 'grid', placeItems: 'center' }}>
          <DescriptionOutlinedIcon fontSize="small" />
        </Box>
        <Box component="span" sx={{ flex: 1 }}>Cotización para cliente</Box>
        <IconButton onClick={onClose} aria-label="Cerrar" sx={{ color: '#fff', p: 0.5 }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent
        sx={{
          p: { xs: 1.5, sm: 2.5 },
          bgcolor: '#fff',
          '& .MuiOutlinedInput-root': {
            borderRadius: 2,
            bgcolor: '#fff',
          },
          '& .MuiInputLabel-root': {
            fontSize: '0.78rem',
          },
          '& .MuiInputBase-input': {
            fontSize: '0.84rem',
          },
        }}
      >
        <Box sx={{ bgcolor: '#fff4f8', borderRadius: 2.5, p: { xs: 1.5, sm: 2 }, mb: 2 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: items.length ? 1.5 : 0 }}>
            <Stack direction="row" alignItems="center" spacing={1.25}>
              <Box sx={{ color: '#ed1767', display: 'flex' }}><DescriptionOutlinedIcon /></Box>
              <Typography variant="subtitle1" fontWeight={700}>Items de venta</Typography>
            </Stack>
            <Button
              variant="outlined"
              startIcon={<AddIcon />}
              onClick={addCustomItem}
              disabled={readOnly}
              sx={{ borderRadius: 999, borderColor: '#ed1767', color: '#ed1767', px: 1.5, py: 0.6, fontSize: '0.78rem' }}
            >
              Añadir item
            </Button>
          </Stack>
          <Stack spacing={1.25}>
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
        </Box>

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mb: 2 }}>
          <FormControl fullWidth sx={{ maxWidth: { sm: 280 } }}>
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
            label={<Stack direction="row" alignItems="center" spacing={0.5}><Typography fontSize="0.82rem">Con Factura (16%)</Typography><InfoOutlinedIcon sx={{ color: '#ed1767', fontSize: 15 }} /></Stack>}
          />
        </Stack>

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mb: 1.5 }}>
          <TextField label="Fecha" type="date" value={fecha} onChange={(event) => setFecha(event.target.value)} disabled={readOnly} InputLabelProps={{ shrink: true }} fullWidth />
          <TextField label="Descuento (Bs)" type="number" value={descuento} onChange={(event) => setDescuento(event.target.value)} disabled={readOnly} inputProps={{ min: 0, step: 0.01 }} fullWidth />
        </Stack>
        <Stack spacing={1.5}>
          <TextField label="Especificaciones" value={especificaciones} onChange={(event) => setEspecificaciones(event.target.value)} disabled={readOnly} multiline minRows={3} fullWidth />
          <TextField label="Validez de la propuesta" value={validez} onChange={(event) => setValidez(event.target.value)} disabled={readOnly} fullWidth />
          <TextField label="Tiempo de entrega" value={tiempoEntrega} onChange={(event) => setTiempoEntrega(event.target.value)} disabled={readOnly} fullWidth />
        </Stack>

        <Box sx={{ mt: 2, bgcolor: '#fff1f6', borderRadius: 2.5, px: { xs: 1.5, sm: 2 }, py: 1.5, display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
          <CalculateOutlinedIcon sx={{ color: '#ed1767' }} />
          <Typography variant="subtitle2" fontWeight={700} sx={{ mr: 'auto' }}>Resumen</Typography>
          <Typography fontSize="0.78rem">Subtotal: <strong>{subtotal.toFixed(2)} Bs</strong></Typography>
          <Typography color="primary" fontWeight={700} fontSize="0.78rem">Total final: {totalConFactura.toFixed(2)} Bs</Typography>
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: { xs: 1.5, sm: 3 }, py: { xs: 1, sm: 1.5 }, borderTop: '1px solid #f1f1f1', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
        <Button onClick={onClose} sx={{ color: '#e91664', fontWeight: 700, mr: { sm: 'auto' }, order: { xs: 3, sm: 1 }, width: { xs: '100%', sm: 'auto' }, minWidth: { sm: 90 } }}>
          {readOnly ? 'Cerrar' : 'Cancelar'}
        </Button>
        <Box sx={{ display: 'flex', gap: 1, width: { xs: '100%', sm: 'auto' }, order: { xs: 2, sm: 2 } }}>
          <Button onClick={() => handlePreview()} disabled={!canGenerate} startIcon={<DescriptionOutlinedIcon />} sx={{ border: '1px solid #e2e2e2', color: '#333', borderRadius: 2, px: { xs: 1, sm: 1.5 }, flex: 1, minWidth: { xs: 0, sm: 175 }, whiteSpace: 'nowrap' }}>
            Previsualizar PDF
          </Button>
          <Button onClick={() => handlePreview(true)} variant="outlined" disabled={!canGenerate} startIcon={<PrintOutlinedIcon />} sx={{ borderColor: '#e2e2e2', color: '#333', borderRadius: 2, px: { xs: 1, sm: 1.5 }, flex: 1 }}>
            Imprimir
          </Button>
        </Box>
        {!readOnly && <Button onClick={handleGenerate} variant="contained" disabled={!canGenerate || saving} startIcon={<DescriptionOutlinedIcon />} sx={{ bgcolor: '#ed1767', borderRadius: 2, px: 2, width: { xs: '100%', sm: 'auto' }, order: { xs: 1, sm: 3 }, '&:hover': { bgcolor: '#d9165d' } }}>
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
