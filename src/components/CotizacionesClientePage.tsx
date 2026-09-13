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
  Stack,
} from '@mui/material';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import { Cotizacion } from '../models/Interfaces';
import { CotizacionClienteListRecord, fetchCotizacionesCliente } from '../services/cotizacionClienteService';
import { fetchCotizaciones } from '../services/cotizacionService';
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
  const [cotizacionesDisponibles, setCotizacionesDisponibles] = useState<Cotizacion[]>([]);
  const [searchInput, setSearchInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeRecord, setActiveRecord] = useState<CotizacionClienteListRecord | undefined>();
  const [dialogMode, setDialogMode] = useState<'create' | 'view' | 'edit' | null>(null);

  useEffect(() => {
    Promise.all([fetchCotizacionesCliente(), fetchCotizaciones()])
      .then(([clienteCotizaciones, cotizaciones]) => {
        setCotizaciones(clienteCotizaciones);
        setCotizacionesDisponibles(cotizaciones);
      })
      .catch((error) => console.error('Error al obtener cotizaciones:', error));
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

  const handleSearch = () => {
    setSearchTerm(searchInput);
  };

  return (
    <Container sx={{ py: 4 }}>
      <Typography variant="h4" gutterBottom>
        Cotizaciones a Clientes
      </Typography>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 3 }}>
        <TextField
          fullWidth
          label="Buscar por nombre de cotización"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') handleSearch();
          }}
        />
        <Button variant="outlined" startIcon={<SearchIcon />} onClick={handleSearch} sx={{ minWidth: 140 }}>
          Buscar
        </Button>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => {
            setActiveRecord(undefined);
            setDialogMode('create');
          }}
          sx={{ minWidth: 190 }}
        >
          Crear cotización
        </Button>
      </Stack>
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
        cotizacionesDisponibles={cotizacionesDisponibles}
        record={activeRecord}
        readOnly={dialogMode === 'view'}
        onSaved={reload}
        onClose={handleCloseDialog}
      />
    </Container>
  );
};