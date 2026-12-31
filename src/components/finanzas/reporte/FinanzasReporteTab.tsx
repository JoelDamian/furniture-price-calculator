import { alpha, useTheme } from '@mui/material/styles';
import Layers from '@mui/icons-material/LayersOutlined';
import People from '@mui/icons-material/PeopleOutline';
import Chart from '@mui/icons-material/BarChart';
import { reportView } from '../../../utils/finanzasReportView';
import React, { useCallback, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Grid,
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
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import {
  buildFinanzasReport,
  FinanzasReportData,
} from '../../../utils/finanzasReportUtils';
import { downloadFinanzasReportPdf } from '../../../utils/finanzasReportPdf';
import { fetchAllFinanzas } from '../../../services/finanzasService';
import { fetchEmployees } from '../../../services/employeesService';

export const FinanzasReporteTab: React.FC = () => {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [report, setReport] = useState<FinanzasReportData | null>(null);

  const datesValid = Boolean(startDate && endDate && startDate <= endDate);

  const handleGenerateReport = useCallback(async () => {
    if (!datesValid) return;

    const [finanzas, employees] = await Promise.all([
      fetchAllFinanzas(),
      fetchEmployees(),
    ]);

    setReport(buildFinanzasReport(startDate, endDate, finanzas, employees));
  }, [datesValid, endDate, startDate]);

  const handleDownloadPdf = useCallback(() => {
    if (!report) return;
    downloadFinanzasReportPdf(report);
  }, [report]);

  const view = report && reportView(report);
  const { primary } = useTheme().palette;
  const tint = alpha(primary.main, 0.04);
  const heading = { display: 'flex', alignItems: 'center', gap: 1, fontWeight: 800, bgcolor: 'primary.50', color: primary.dark, px: 2, py: 1, borderRadius: 2 };

  return (
    <Box sx={{ color: 'text.primary' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 1, borderBottom: '2px solid', borderColor: primary.main, pb: 2 }}>
        <Box>
          <Typography variant="h4" color="primary" fontWeight={800}>Reporte financiero</Typography>
          {view && <Typography><strong>Periodo:</strong> {view.period}</Typography>}
        </Box>
        {report && (
          <Button
            variant="contained"
            startIcon={<PictureAsPdfIcon />}
            onClick={handleDownloadPdf}
          >
            Descargar PDF
          </Button>
        )}
      </Box>

      <Grid container spacing={2} sx={{ mb: 2 }}>
        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <TextField
            fullWidth
            label="Fecha inicio"
            type="date"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              setReport(null);
            }}
            InputLabelProps={{ shrink: true }}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <TextField
            fullWidth
            label="Fecha fin"
            type="date"
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              setReport(null);
            }}
            InputLabelProps={{ shrink: true }}
          />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }} sx={{ display: 'flex', alignItems: 'center' }}>
          <Button
            variant="contained"
            onClick={handleGenerateReport}
            disabled={!datesValid}
            fullWidth
          >
            Generar reporte
          </Button>
        </Grid>
      </Grid>

      {startDate && endDate && startDate > endDate && (
        <Alert severity="error" sx={{ mb: 2 }}>
          La fecha de inicio debe ser anterior o igual a la fecha de fin.
        </Alert>
      )}

      {!report && (
        <Alert severity="info" sx={{ bgcolor: tint, color: 'text.primary', '& .MuiAlert-icon': { color: primary.main } }}>
          Selecciona un rango de fechas y genera el reporte. Se incluirán proyectos
          finalizados en ese periodo y pagos a empleados cuya fecha de fin
          esté dentro del rango, incluidos ambos extremos.
        </Alert>
      )}

      {view && report && (
        <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: 'minmax(0, 1fr)' }}>
          <Paper variant="outlined" sx={{ p: { xs: 1.5, sm: 3 } }}>
            <Typography variant="h6" sx={heading}>Resumen ejecutivo</Typography>
            <Typography sx={{ my: 2 }}>{view.intro}</Typography>
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 2 }}>
              {[Layers, People].map((Icon, i) => (
                <Box key={i} sx={{ ...heading, justifyContent: 'center', flexWrap: 'wrap', px: 1, bgcolor: tint, border: 1, borderColor: 'primary.100', fontSize: { sm: 20 } }}>
                  <Icon fontSize="large" />{i ? view.employees : view.jobs}
                </Box>
              ))}
            </Box>
            <Grid container spacing={2} sx={{ my: 2 }}>
              {view.metrics.map(({ label, value, profit }) => {
                const tone = profit == null ? ['primary.50', primary.main, primary.dark]
                  : profit < 0 ? ['#fff0ef', '#c52a20', '#a31810'] : ['#ebf6e9', '#328725', '#146018'];
                return (
                  <Grid key={label} size={{ xs: 12, sm: 6 }} sx={{ bgcolor: tone[0], borderRadius: 2, p: 2 }}>
                    <Box sx={{ borderLeft: '5px solid ' + tone[1], pl: 2 }}>
                      <Typography fontWeight={700}>{label}</Typography>
                      <Typography variant="h5" sx={{ color: tone[2], fontWeight: 800, overflowWrap: 'anywhere' }}>{value}</Typography>
                    </Box>
                  </Grid>
                );
              })}
            </Grid>
            <Typography variant="h6" sx={heading}><Chart />Conclusión del periodo</Typography>
            <Typography sx={{ mt: 1.5 }}>{view.conclusion}</Typography>
          </Paper>
          {view.tables.map(({ title, headers, rows, empty, totals }, index) => {
            const payments = index === 1;
            const numeric = (i: number) => payments ? i === 2 : i >= 4;
            let groupEnd = 0;
            return (
              <Box key={title}>
                <Typography variant="h6" sx={{ ...heading, bgcolor: primary.main, color: 'white', mb: 1.5 }}>
                  {payments ? <People /> : <Layers />}{title}
                </Typography>
                <TableContainer component={Paper} variant="outlined">
                  <Table sx={{ minWidth: 680, '& .MuiTableCell-root': { border: 1, borderColor: 'divider', py: 1.5, px: 1.5, fontVariantNumeric: 'tabular-nums' } }}>
                    <TableHead sx={{ bgcolor: 'primary.50' }}>
                      <TableRow>
                        {headers.map((h, i) => <TableCell key={h} align={numeric(i) ? 'right' : 'left'} sx={{ fontWeight: 700 }}>{h}</TableCell>)}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {!rows.length && <TableRow><TableCell align="center" colSpan={headers.length}>{empty}</TableCell></TableRow>}
                      {rows.map((row, r) => {
                        const first = payments && r === groupEnd;
                        if (first) {
                          const items = report.employeePayments;
                          while (groupEnd < items.length && items[groupEnd].employeeId === items[r].employeeId) groupEnd++;
                        }
                        return (
                          <TableRow key={r} sx={{ bgcolor: r % 2 ? tint : 'white' }}>
                            {row.map((cell, i) => {
                              const employee = payments && i === 0;
                              if (employee && !first) return null;
                              const gain = !payments && i === 5;
                              return (
                                <TableCell key={i} rowSpan={employee ? groupEnd - r : 1} align={numeric(i) ? 'right' : 'left'}
                                  sx={{
                                    bgcolor: employee ? 'primary.50' : undefined,
                                    color: gain ? (report.projects[r].ganancia < 0 ? '#b41912' : '#146018') : employee ? primary.dark : 'text.primary',
                                    fontWeight: gain || employee || (!payments && i === 1) ? 700 : 400,
                                    whiteSpace: numeric(i) ? 'nowrap' : 'pre-line', overflowWrap: 'break-word', maxWidth: 340,
                                  }}>{cell}</TableCell>
                              );
                            })}
                          </TableRow>
                        );
                      })}
                    </TableBody>
                    <tfoot>
                      <TableRow sx={{ bgcolor: primary.main }}>
                        {totals.map((value, i) => (
                          <TableCell key={i} colSpan={i ? 1 : headers.length - totals.length + 1} align={i ? 'right' : 'left'}
                            sx={{ color: 'white', fontWeight: 800, fontSize: 16, whiteSpace: 'nowrap' }}>{value}</TableCell>
                        ))}
                      </TableRow>
                    </tfoot>
                  </Table>
                </TableContainer>
              </Box>
            );
          })}
        </Box>
      )}
    </Box>
  );
};
