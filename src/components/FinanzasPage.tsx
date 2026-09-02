import React, { useState, useCallback, useEffect, useMemo, memo } from 'react';
import {
  Box,
  Button,
  Checkbox,
  Container,
  FormControlLabel,
  Grid,
  IconButton,
  InputAdornment,
  Menu,
  MenuItem,
  Paper,
  Tab,
  Tabs,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import CarpenterIcon from '@mui/icons-material/Carpenter';
import ChairIcon from '@mui/icons-material/Chair';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import GroupsIcon from '@mui/icons-material/Groups';
import DescriptionIcon from '@mui/icons-material/Description';
import SearchIcon from '@mui/icons-material/Search';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import { Navigate } from 'react-router-dom';
import { Finanza } from '../models/Interfaces';
import { FINANZAS_ORG, canAccessFinanzas } from '../constants/finanzasAccess';
import { useAuthStore } from '../store/authStore';
import { fetchFinanzasByOrg, finalizeFinanzaInFirestore } from '../services/finanzasService';
import { CrearFinanzaModal } from './finanzas/CrearFinanzaModal';
import { DetalleFinanzaModal } from './finanzas/DetalleFinanzaModal';
import { EditarFinanzaModal } from './finanzas/EditarFinanzaModal';
import { EmpleadosTable } from './finanzas/empleados/EmpleadosTable';
import { FinanzasReporteTab } from './finanzas/reporte/FinanzasReporteTab';
import type { SvgIconComponent } from '@mui/icons-material';

const FINANZAS_TABS: {
  label: string;
  icon: SvgIconComponent;
  idOrg?: number;
}[] = [
  { label: 'Carpintería', icon: CarpenterIcon, idOrg: FINANZAS_ORG.CARPINTERIA },
  { label: 'Studio', icon: ChairIcon, idOrg: FINANZAS_ORG.STUDIO },
  { label: 'Roger', icon: PersonOutlineIcon, idOrg: FINANZAS_ORG.ROGER },
  { label: 'Empleados', icon: GroupsIcon },
  { label: 'Reporte', icon: DescriptionIcon },
];

interface FinanzaRowProps {
  finanza: Finanza;
  onEdit: (finanza: Finanza) => void;
  onViewDetail: (finanza: Finanza) => void;
  onFinalize: (finanza: Finanza) => void;
}

const FinanzaRow = memo(({ finanza, onEdit, onViewDetail, onFinalize }: FinanzaRowProps) => (
  <TableRow hover>
    <TableCell>{finanza.name}</TableCell>
    <TableCell>{finanza.onAccount.toFixed(2)}</TableCell>
    <TableCell>{finanza.costoFinal.toFixed(2)}</TableCell>
    <TableCell>{finanza.saldo.toFixed(2)}</TableCell>
    <TableCell>{finanza.gastoTotal.toFixed(2)}</TableCell>
    <TableCell>{finanza.ganancia.toFixed(2)}</TableCell>
    <TableCell>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
        <Button size="small" onClick={() => onEdit(finanza)}>Editar</Button>
        <Button size="small" variant="outlined" onClick={() => onViewDetail(finanza)}>Detalle</Button>
        {!finanza.finishedAt && (
          <Button size="small" color="success" onClick={() => onFinalize(finanza)}>
            Finalizar proyecto
          </Button>
        )}
      </Box>
    </TableCell>
  </TableRow>
));

FinanzaRow.displayName = 'FinanzaRow';

interface FinanzaMobileCardProps {
  finanza: Finanza;
  onEdit: (finanza: Finanza) => void;
  onViewDetail: (finanza: Finanza) => void;
  onFinalize: (finanza: Finanza) => void;
}

const FinanzaMobileCard = memo(({
  finanza,
  onEdit,
  onViewDetail,
  onFinalize,
}: FinanzaMobileCardProps) => {
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);

  const handleCloseMenu = useCallback(() => {
    setMenuAnchor(null);
  }, []);

  return (
    <Paper
      variant="outlined"
      sx={{
        px: 2,
        py: 1.5,
        mb: 1.5,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderRadius: 2,
        bgcolor: !finanza.finishedAt ? '#fdf1f6' : 'background.paper',
        borderColor: !finanza.finishedAt ? '#f4bfd2' : 'divider',
      }}
    >
      <Typography fontWeight={600} sx={{ pr: 1 }}>
        {finanza.name}
      </Typography>
      <IconButton
        aria-label={`Acciones para ${finanza.name}`}
        onClick={(event) => setMenuAnchor(event.currentTarget)}
      >
        <MoreVertIcon />
      </IconButton>
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={handleCloseMenu}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <MenuItem
          onClick={() => {
            handleCloseMenu();
            onEdit(finanza);
          }}
        >
          Editar
        </MenuItem>
        <MenuItem
          onClick={() => {
            handleCloseMenu();
            onViewDetail(finanza);
          }}
        >
          Detalle
        </MenuItem>
        {!finanza.finishedAt && (
          <MenuItem
            onClick={() => {
              handleCloseMenu();
              onFinalize(finanza);
            }}
          >
            Finalizar proyecto
          </MenuItem>
        )}
      </Menu>
    </Paper>
  );
});

FinanzaMobileCard.displayName = 'FinanzaMobileCard';

interface FinanzasNavGridProps {
  tab: number;
  onTabChange: (index: number) => void;
}

const FinanzasNavGrid = ({ tab, onTabChange }: FinanzasNavGridProps) => (
  <Grid container spacing={2} sx={{ mb: 3 }}>
    {FINANZAS_TABS.map((item, index) => {
      const Icon = item.icon;
      const isActive = tab === index;

      return (
        <Grid key={item.label} size={{ xs: 6 }}>
          <Box
            component="button"
            type="button"
            onClick={() => onTabChange(index)}
            sx={{
              width: '100%',
              aspectRatio: '1',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 1.5,
              p: 2,
              border: isActive ? 'none' : '1px solid',
              borderColor: 'divider',
              borderRadius: 2,
              bgcolor: isActive ? 'primary.main' : 'background.paper',
              color: isActive ? 'primary.contrastText' : 'text.primary',
              cursor: 'pointer',
              transition: 'background-color 0.2s ease',
              '&:hover': {
                bgcolor: isActive ? 'primary.dark' : 'grey.50',
              },
            }}
          >
            <Icon sx={{ fontSize: 40 }} />
            <Typography variant="body2" fontWeight={600}>
              {item.label}
            </Typography>
          </Box>
        </Grid>
      );
    })}
  </Grid>
);

const isFinanzaInDateRange = (
  createdAt: string,
  startDate: string,
  endDate: string
): boolean => {
  if (!startDate && !endDate) return true;
  if (!createdAt) return false;

  const created = new Date(createdAt);
  if (Number.isNaN(created.getTime())) return false;

  if (startDate) {
    const start = new Date(`${startDate}T00:00:00`);
    if (created < start) return false;
  }

  if (endDate) {
    const end = new Date(`${endDate}T23:59:59.999`);
    if (created > end) return false;
  }

  return true;
};

interface FinanzasTableProps {
  idOrg: number;
  title: string;
}

const FinanzasTable: React.FC<FinanzasTableProps> = ({ idOrg, title }) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [finanzas, setFinanzas] = useState<Finanza[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedFinanza, setSelectedFinanza] = useState<Finanza | null>(null);
  const [detailFinanza, setDetailFinanza] = useState<Finanza | null>(null);
  const [nameSearch, setNameSearch] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [showOnlyActive, setShowOnlyActive] = useState(false);

  const loadFinanzas = useCallback(async () => {
    const data = await fetchFinanzasByOrg(idOrg);
    setFinanzas(data);
  }, [idOrg]);

  useEffect(() => {
    loadFinanzas();
  }, [loadFinanzas]);

  const handleFinanzaCreated = useCallback((finanza: Finanza) => {
    setFinanzas((prev) => [...prev, finanza]);
  }, []);

  const handleOpenEdit = useCallback((finanza: Finanza) => {
    setSelectedFinanza(finanza);
    setEditOpen(true);
  }, []);

  const handleFinanzaUpdated = useCallback((finanza: Finanza) => {
    setFinanzas((prev) =>
      prev.map((item) => (item.id === finanza.id ? finanza : item))
    );
    setEditOpen(false);
    setSelectedFinanza(null);
  }, []);

  const handleViewDetail = useCallback((finanza: Finanza) => {
    setDetailFinanza(finanza);
    setDetailOpen(true);
  }, []);

  const handleFinalize = useCallback(async (finanza: Finanza) => {
    const finishedAt = new Date().toISOString();
    await finalizeFinanzaInFirestore(finanza.id, finishedAt);
    setFinanzas((prev) =>
      prev.map((item) => (item.id === finanza.id ? { ...item, finishedAt } : item))
    );
  }, []);

  const handleClearFilters = useCallback(() => {
    setNameSearch('');
    setStartDate('');
    setEndDate('');
    setShowOnlyActive(false);
  }, []);

  const filteredFinanzas = useMemo(() => {
    const search = nameSearch.trim().toLowerCase();

    return finanzas.filter((finanza) => {
      const matchesName = !search || finanza.name.toLowerCase().includes(search);
      const matchesDate = isFinanzaInDateRange(finanza.createdAt, startDate, endDate);
      const matchesActive = !showOnlyActive || !finanza.finishedAt;
      return matchesName && matchesDate && matchesActive;
    });
  }, [finanzas, nameSearch, startDate, endDate, showOnlyActive]);

  const tableRows = useMemo(
    () =>
      filteredFinanzas.map((finanza) => (
        <FinanzaRow
          key={finanza.id}
          finanza={finanza}
          onEdit={handleOpenEdit}
          onViewDetail={handleViewDetail}
          onFinalize={handleFinalize}
        />
      )),
    [filteredFinanzas, handleOpenEdit, handleViewDetail, handleFinalize]
  );

  const mobileCards = useMemo(
    () =>
      filteredFinanzas.map((finanza) => (
        <FinanzaMobileCard
          key={finanza.id}
          finanza={finanza}
          onEdit={handleOpenEdit}
          onViewDetail={handleViewDetail}
          onFinalize={handleFinalize}
        />
      )),
    [filteredFinanzas, handleOpenEdit, handleViewDetail, handleFinalize]
  );

  const hasFilters = Boolean(nameSearch.trim() || startDate || endDate || showOnlyActive);
  const emptyMessage = hasFilters ? 'No se encontraron resultados' : 'No hay registros';

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant={isMobile ? 'h6' : 'h5'} fontWeight={700}>
          {title}
        </Typography>
        <Button
          variant="contained"
          onClick={() => setCreateOpen(true)}
          sx={{ borderRadius: 3, px: 3 }}
        >
          Crear
        </Button>
      </Box>

      <Grid container spacing={2} sx={{ mb: 2 }}>
        <Grid size={{ xs: 12, md: 4 }}>
          <TextField
            fullWidth
            label="Buscar por nombre"
            value={nameSearch}
            onChange={(e) => setNameSearch(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon color="action" />
                </InputAdornment>
              ),
            }}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <TextField
            fullWidth
            label="Fecha inicio desde"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            InputLabelProps={{ shrink: true }}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <TextField
            fullWidth
            label="Fecha inicio hasta"
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            InputLabelProps={{ shrink: true }}
          />
        </Grid>
      </Grid>

      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, gap: 2 }}>
        <FormControlLabel
          control={
            <Checkbox
              checked={showOnlyActive}
              onChange={(e) => setShowOnlyActive(e.target.checked)}
              size="small"
            />
          }
          label="Solo activos"
        />
        <Button
          onClick={handleClearFilters}
          disabled={!hasFilters}
          sx={{ color: 'text.secondary' }}
        >
          Limpiar filtros
        </Button>
      </Box>

      {isMobile ? (
        <Box>
          {mobileCards.length ? mobileCards : (
            <Typography align="center" color="text.secondary" sx={{ py: 4 }}>
              {emptyMessage}
            </Typography>
          )}
        </Box>
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Nombre</TableCell>
                <TableCell>A cuenta</TableCell>
                <TableCell>Costo final</TableCell>
                <TableCell>Saldo</TableCell>
                <TableCell>Gasto total</TableCell>
                <TableCell>Ganancia</TableCell>
                <TableCell>Acciones</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {tableRows.length ? tableRows : (
                <TableRow>
                  <TableCell colSpan={7} align="center">
                    {emptyMessage}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <CrearFinanzaModal
        open={createOpen}
        title={title}
        idOrg={idOrg}
        onClose={() => setCreateOpen(false)}
        onCreated={handleFinanzaCreated}
      />

      <EditarFinanzaModal
        open={editOpen}
        finanza={selectedFinanza}
        onClose={() => {
          setEditOpen(false);
          setSelectedFinanza(null);
        }}
        onUpdated={handleFinanzaUpdated}
      />

      <DetalleFinanzaModal
        open={detailOpen}
        finanza={detailFinanza}
        onClose={() => {
          setDetailOpen(false);
          setDetailFinanza(null);
        }}
      />
    </Box>
  );
};

export const FinanzasPage: React.FC = () => {
  const userEmail = useAuthStore((state) => state.userEmail);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [tab, setTab] = useState(0);

  if (!canAccessFinanzas(userEmail)) {
    return <Navigate to="/material" replace />;
  }

  const selectedTab = FINANZAS_TABS[tab];

  return (
    <Container
      disableGutters={isMobile}
      sx={{ py: { xs: 2, md: 4 }, px: { xs: 0, md: 3 } }}
    >
      <Typography variant="h4" fontWeight={700} gutterBottom sx={{ px: { xs: 0, md: 0 } }}>
        Finanzas
      </Typography>

      {isMobile ? (
        <FinanzasNavGrid tab={tab} onTabChange={setTab} />
      ) : (
        <Tabs value={tab} onChange={(_, value) => setTab(value)} sx={{ mb: 3 }}>
          {FINANZAS_TABS.map((item) => (
            <Tab key={item.label} label={item.label} />
          ))}
        </Tabs>
      )}

      {selectedTab.idOrg != null && (
        <FinanzasTable idOrg={selectedTab.idOrg} title={selectedTab.label} />
      )}
      {tab === 3 && <EmpleadosTable />}
      {tab === 4 && <FinanzasReporteTab />}
    </Container>
  );
};
