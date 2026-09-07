import React, { useEffect, useMemo, useState } from 'react';
import {
  Button,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import { CotizacionClienteListRecord, fetchCotizacionesCliente } from '../services/cotizacionClienteService';
import { ClienteCotizacionDialog } from './ClienteCotizacionDialog';
import { createClienteCotizacionPdf, ClienteCotizacionData } from '../utils/clienteCotizacionPdf';

const recordToPdfData = (record: CotizacionClienteListRecord): ClienteCotizacionData => ({
  items: record.items,
  fecha: record.fecha,
  numero: String(record.numeroCotizacion),
  descuento: record.descuento,
  conFactura: record.conFactura,
  especificaciones: record.especificaciones,
  validez: record.validez,
  tiempoEntrega: record.tiempoEntrega,
});

export const CotizacionesClientePage: React.FC = () => {
  const [cotizaciones, setCotizaciones] = useState<CotizacionClienteListRecord[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeRecord, setActiveRecord] = useState<CotizacionClienteListRecord | undefined>();
  const [dialogMode, setDialogMode] = useState<'view' | 'edit' | null>(null);

  useEffect(() => {
    fetchCotizacionesCliente()
      .then(setCotizaciones)
      .catch((error) => console.error('Error al obtener cotizaciones de clientes:', error));
  }, []);

  const filteredCotizaciones = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) return cotizaciones;
    return cotizaciones.filter((cotizacion) => cotizacion.nombre.toLowerCase().includes(query));
  }, [cotizaciones, searchTerm]);

  const reload = async () => {
    setCotizaciones(await fetchCotizacionesCliente());
  };

  const handleDownload = async (record: CotizacionClienteListRecord) => {
    const pdf = await createClienteCotizacionPdf(recordToPdfData(record));
    pdf.save(`cotizacion-cliente-${record.numeroCotizacion}.pdf`);
  };

  const handleCloseDialog = () => {
    setDialogMode(null);
    setActiveRecord(undefined);
  };

  return (
    <Container sx={{ py: 4 }}>
      <Typography variant="h4" gutterBottom>
        Cotizaciones a Clientes
      </Typography>
      <TextField
        fullWidth
        label="Buscar por nombre"
        value={searchTerm}
        onChange={(event) => setSearchTerm(event.target.value)}
        sx={{ mb: 3 }}
      />
      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Nombre</TableCell>
              <TableCell align="center">Cantidad de items</TableCell>
              <TableCell align="center">Nro. de cotización</TableCell>
              <TableCell align="right">Total</TableCell>
              <TableCell align="center">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filteredCotizaciones.map((cotizacion) => (
              <TableRow key={cotizacion.id}>
                <TableCell>{cotizacion.nombre || 'Sin nombre'}</TableCell>
                <TableCell align="center">{cotizacion.cantidadItems}</TableCell>
                <TableCell align="center">{cotizacion.numeroCotizacion}</TableCell>
                <TableCell align="right">{(Number(cotizacion.totalFinal) || 0).toFixed(2)} Bs</TableCell>
                <TableCell align="center">
                  <IconButton aria-label="Ver cotización" title="Ver" onClick={() => { setActiveRecord(cotizacion); setDialogMode('view'); }}>
                    <VisibilityOutlinedIcon />
                  </IconButton>
                  <IconButton aria-label="Editar cotización" title="Editar" onClick={() => { setActiveRecord(cotizacion); setDialogMode('edit'); }}>
                    <EditOutlinedIcon />
                  </IconButton>
                  <IconButton aria-label="Descargar cotización" title="Descargar" onClick={() => handleDownload(cotizacion)}>
                    <DownloadOutlinedIcon />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
            {!filteredCotizaciones.length && (
              <TableRow>
                <TableCell colSpan={5} align="center">
                  No hay cotizaciones de clientes para mostrar.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
      <ClienteCotizacionDialog
        open={!!dialogMode}
        cotizaciones={[]}
        cotizacionesDisponibles={[]}
        record={activeRecord}
        readOnly={dialogMode === 'view'}
        onSaved={reload}
        onClose={handleCloseDialog}
      />
    </Container>
  );
};