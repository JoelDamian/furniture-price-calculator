import React, { useCallback, useMemo, useState } from 'react';
import {
  Box,
  Button,
  Collapse,
  Grid,
  IconButton,
  TextField,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import CheckIcon from '@mui/icons-material/Check';
import DeleteIcon from '@mui/icons-material/Delete';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import SummarizeOutlinedIcon from '@mui/icons-material/SummarizeOutlined';
import RemoveIcon from '@mui/icons-material/Remove';
import { FinanzaLineItem } from '../../models/Interfaces';
import {
  calcCostoFinal,
  calcGanancia,
  calcGastoTotal,
  calcSaldo,
  emptyLineItem,
  getLineItemTotal,
  isValidDecimalInput,
  parseDecimal,
  sumLineItems,
} from '../../utils/finanzasCalculations';
import { FinanzaFormData, formatFinanzaDate } from './finanzaFormUtils';
import { FinanzaLineItemSheet } from './FinanzaLineItemSheet';
import {
  FINANZA_FORM_COLORS,
  finanzaAddItemButtonSx,
  finanzaFormFieldSx,
  finanzaIndexBadgeSx,
  finanzaItemCardSx,
  finanzaSectionAddLinkSx,
  finanzaSectionCardSx,
  finanzaSummaryCardSx,
  finanzaQuantityStepperSx,
  formatFinanzaCurrency,
} from './finanzaFormStyles';

interface DecimalTextFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  readOnly?: boolean;
  helperText?: string;
}

export const DecimalTextField: React.FC<DecimalTextFieldProps> = ({
  label,
  value,
  onChange,
  readOnly,
  helperText,
}) => (
  <TextField
    fullWidth
    label={label}
    value={value}
    onChange={(e) => {
      const next = e.target.value;
      if (isValidDecimalInput(next)) onChange(next);
    }}
    helperText={helperText}
    InputProps={{ readOnly }}
    inputProps={{ inputMode: 'decimal' }}
    sx={finanzaFormFieldSx}
  />
);

interface FinanzaFormFieldsProps {
  form: FinanzaFormData;
  onChange: (form: FinanzaFormData) => void;
  readOnly?: boolean;
  createdAt?: string | null;
  finishedAt?: string | null;
}

type ItemsListKey = 'sellItems' | 'expenseItems';

interface ItemsSectionConfig {
  listKey: ItemsListKey;
  title: string;
  sheetTitle: string;
  icon: React.ReactNode;
  sectionBg: string;
  accentColor: string;
}

const ITEMS_SECTIONS: ItemsSectionConfig[] = [
  {
    listKey: 'sellItems',
    title: 'Items de venta',
    sheetTitle: 'Agregar item de venta',
    icon: <ShoppingBagOutlinedIcon />,
    sectionBg: FINANZA_FORM_COLORS.sellSectionBg,
    accentColor: 'primary.main',
  },
  {
    listKey: 'expenseItems',
    title: 'Items de gasto',
    sheetTitle: 'Agregar item de gasto',
    icon: <ReceiptLongOutlinedIcon />,
    sectionBg: FINANZA_FORM_COLORS.expenseSectionBg,
    accentColor: FINANZA_FORM_COLORS.expenseAccent,
  },
];

interface LineItemSheetState {
  listKey: ItemsListKey;
  title: string;
  item: FinanzaLineItem;
}

export const FinanzaFormFields: React.FC<FinanzaFormFieldsProps> = ({
  form,
  onChange,
  readOnly = false,
  createdAt,
  finishedAt,
}) => {
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [sheetState, setSheetState] = useState<LineItemSheetState | null>(null);

  const costoFinal = useMemo(
    () => calcCostoFinal(form.sellItems, parseDecimal(form.discount)),
    [form.sellItems, form.discount]
  );
  const totalVenta = useMemo(() => sumLineItems(form.sellItems), [form.sellItems]);
  const saldo = useMemo(
    () => calcSaldo(costoFinal, parseDecimal(form.onAccount)),
    [costoFinal, form.onAccount]
  );
  const gastoTotal = useMemo(() => calcGastoTotal(form.expenseItems), [form.expenseItems]);
  const ganancia = useMemo(
    () => calcGanancia(costoFinal, gastoTotal),
    [costoFinal, gastoTotal]
  );

  const handleNameChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onChange({ ...form, name: e.target.value });
    },
    [form, onChange]
  );

  const handleOnAccountChange = useCallback(
    (value: string) => {
      onChange({ ...form, onAccount: value });
    },
    [form, onChange]
  );

  const handleDiscountChange = useCallback(
    (value: string) => {
      onChange({ ...form, discount: value });
    },
    [form, onChange]
  );

  const updateLineItem = useCallback(
    (
      listKey: ItemsListKey,
      index: number,
      field: keyof FinanzaLineItem,
      value: string
    ) => {
      if ((field === 'cost' || field === 'cantidad') && !isValidDecimalInput(value)) return;

      const items = [...form[listKey]];
      items[index] = {
        ...items[index],
        [field]: value,
      };
      onChange({ ...form, [listKey]: items });
    },
    [form, onChange]
  );

  const saveLineItem = useCallback(
    (listKey: ItemsListKey, index: number | null, item: FinanzaLineItem) => {
      const items = [...form[listKey]];
      if (index == null) {
        items.push(item);
      } else {
        items[index] = item;
      }
      onChange({ ...form, [listKey]: items });
    },
    [form, onChange]
  );

  const removeLineItem = useCallback(
    (listKey: ItemsListKey, index: number) => {
      const items = form[listKey].filter((_, i) => i !== index);
      onChange({ ...form, [listKey]: items });
      setExpandedKey(null);
    },
    [form, onChange]
  );

  const adjustItemQuantity = useCallback(
    (listKey: ItemsListKey, index: number, delta: number) => {
      const current = parseDecimal(form[listKey][index].cantidad);
      const next = Math.max(0, current + delta);
      updateLineItem(listKey, index, 'cantidad', String(next));
    },
    [form, updateLineItem]
  );

  const openAddSheet = useCallback((config: ItemsSectionConfig) => {
    setSheetState({
      listKey: config.listKey,
      title: config.sheetTitle,
      item: emptyLineItem(),
    });
  }, []);

  const toggleExpanded = useCallback((listKey: ItemsListKey, index: number) => {
    const key = `${listKey}-${index}`;
    setExpandedKey((prev) => (prev === key ? null : key));
  }, []);

  const renderItemsSection = (config: ItemsSectionConfig) => {
    const { listKey, title, icon, sectionBg, accentColor } = config;
    const items = form[listKey];
    const resolvedAccent =
      accentColor === 'primary.main' ? undefined : accentColor;

    return (
      <Box key={listKey} sx={finanzaSectionCardSx(sectionBg)}>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            mb: 2,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Box
              sx={{
                width: 36,
                height: 36,
                borderRadius: '50%',
                bgcolor: 'background.paper',
                color: resolvedAccent ?? 'primary.main',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {icon}
            </Box>
            <Typography variant="h6" fontWeight={700}>
              {title}
            </Typography>
          </Box>
          {!readOnly && (
            <Button
              onClick={() => openAddSheet(config)}
              sx={finanzaSectionAddLinkSx(resolvedAccent ?? 'primary.main')}
            >
              + Agregar
            </Button>
          )}
        </Box>

        {items.length === 0 && (
          <Typography color="text.secondary" sx={{ py: 1 }}>
            No hay items registrados
          </Typography>
        )}

        {items.map((item, index) => {
          const itemKey = `${listKey}-${index}`;
          const isExpanded = expandedKey === itemKey;
          const itemTotal = getLineItemTotal(item);
          const badgeColor = resolvedAccent ?? 'primary.main';

          return (
            <Box key={itemKey} sx={finanzaItemCardSx}>
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 1.5,
                }}
              >
                <Box sx={finanzaIndexBadgeSx(badgeColor)}>{index + 1}</Box>

                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      gap: 1,
                    }}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Typography fontWeight={700} noWrap>
                        {item.name || 'Sin nombre'}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Cantidad: {item.cantidad || '1'}
                      </Typography>
                    </Box>

                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexShrink: 0 }}>
                      <Typography fontWeight={700} sx={{ mr: 0.5 }}>
                        {formatFinanzaCurrency(itemTotal)}
                      </Typography>
                      {!readOnly && (
                        <>
                          <IconButton
                            size="small"
                            aria-label={`Editar ${item.name || 'item'}`}
                            onClick={() => toggleExpanded(listKey, index)}
                          >
                            {isExpanded ? <ExpandLessIcon /> : <EditOutlinedIcon fontSize="small" />}
                          </IconButton>
                          <IconButton
                            size="small"
                            color="error"
                            aria-label={`Eliminar ${item.name || 'item'}`}
                            onClick={() => removeLineItem(listKey, index)}
                          >
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </>
                      )}
                    </Box>
                  </Box>

                  {!readOnly && (
                    <Collapse in={isExpanded}>
                      <Box sx={{ mt: 2 }}>
                        <Grid container spacing={1.5} alignItems="center">
                          <Grid size={{ xs: 12, sm: 3 }}>
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 0.75 }}>
                              Cantidad
                            </Typography>
                            <Box sx={finanzaQuantityStepperSx}>
                              <IconButton
                                size="small"
                                onClick={() => adjustItemQuantity(listKey, index, -1)}
                                aria-label="Disminuir cantidad"
                              >
                                <RemoveIcon fontSize="small" />
                              </IconButton>
                              <Typography sx={{ flex: 1, textAlign: 'center', fontWeight: 600 }}>
                                {item.cantidad || '1'}
                              </Typography>
                              <IconButton
                                size="small"
                                onClick={() => adjustItemQuantity(listKey, index, 1)}
                                aria-label="Aumentar cantidad"
                              >
                                <AddIcon fontSize="small" />
                              </IconButton>
                            </Box>
                          </Grid>
                          <Grid size={{ xs: 12, sm: 4 }}>
                            <TextField
                              fullWidth
                              label="Nombre"
                              value={item.name}
                              onChange={(e) =>
                                updateLineItem(listKey, index, 'name', e.target.value)
                              }
                              sx={finanzaFormFieldSx}
                            />
                          </Grid>
                          <Grid size={{ xs: 12, sm: 3 }}>
                            <DecimalTextField
                              label="Costo"
                              value={item.cost}
                              onChange={(value) =>
                                updateLineItem(listKey, index, 'cost', value)
                              }
                            />
                          </Grid>
                          <Grid
                            size={{ xs: 12, sm: 2 }}
                            sx={{ display: 'flex', gap: 0.5, justifyContent: { xs: 'flex-end', sm: 'center' } }}
                          >
                            <IconButton
                              color="success"
                              aria-label={`Terminar edición de ${item.name || 'ítem'}`}
                              title="Terminar edición"
                              onClick={() => setExpandedKey(null)}
                            >
                              <CheckIcon />
                            </IconButton>
                            <IconButton
                              color="error"
                              onClick={() => removeLineItem(listKey, index)}
                              aria-label="Eliminar item"
                            >
                              <DeleteIcon />
                            </IconButton>
                          </Grid>
                        </Grid>
                      </Box>
                    </Collapse>
                  )}
                </Box>
              </Box>
            </Box>
          );
        })}

        {!readOnly && (
          <Button
            fullWidth
            variant="outlined"
            startIcon={<AddIcon />}
            onClick={() => openAddSheet(config)}
            sx={finanzaAddItemButtonSx(resolvedAccent ?? 'primary.main')}
          >
            Agregar otro item
          </Button>
        )}
      </Box>
    );
  };

  return (
    <Box sx={{ pt: 1 }}>
      {(createdAt !== undefined || finishedAt !== undefined) && (
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              Fecha de inicio
            </Typography>
            <Typography variant="body1">{formatFinanzaDate(createdAt)}</Typography>
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              Fecha de finalización
            </Typography>
            <Typography variant="body1">
              {formatFinanzaDate(finishedAt, 'Pendiente')}
            </Typography>
          </Grid>
        </Grid>
      )}

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 6 }}>
          <TextField
            fullWidth
            label="Nombre"
            value={form.name}
            onChange={handleNameChange}
            InputProps={{ readOnly }}
            sx={finanzaFormFieldSx}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <DecimalTextField
            label="A cuenta"
            value={form.onAccount}
            onChange={handleOnAccountChange}
            readOnly={readOnly}
          />
        </Grid>
      </Grid>

      {!readOnly && (
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              label="Fecha de finalización"
              type="date"
              value={form.finishedAt ?? ''}
              onChange={(e) => onChange({ ...form, finishedAt: e.target.value || '' })}
              InputLabelProps={{ shrink: true }}
              helperText="Deja vacío si el proyecto sigue activo"
              sx={finanzaFormFieldSx}
            />
          </Grid>
        </Grid>
      )}

      {ITEMS_SECTIONS.map(renderItemsSection)}

      <Box sx={finanzaSummaryCardSx}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2.5 }}>
          <Box
            sx={{
              width: 36,
              height: 36,
              borderRadius: '50%',
              bgcolor: FINANZA_FORM_COLORS.sellSectionBg,
              color: 'primary.main',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <SummarizeOutlinedIcon />
          </Box>
          <Typography variant="h6" fontWeight={700}>
            Resumen
          </Typography>
        </Box>

        {!readOnly && (
          <Box sx={{ mb: 2.5, maxWidth: 280 }}>
            <DecimalTextField
              label="Descuento"
              value={form.discount}
              onChange={handleDiscountChange}
              helperText="Se resta del total de ventas"
            />
          </Box>
        )}

        <Grid container spacing={2} sx={{ mb: 2 }}>
          <Grid size={{ xs: 6 }}>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              Total venta
            </Typography>
            <Typography
              variant="h6"
              fontWeight={700}
              sx={{ color: FINANZA_FORM_COLORS.profitGreen }}
            >
              {formatFinanzaCurrency(totalVenta)}
            </Typography>
          </Grid>
          <Grid size={{ xs: 6 }}>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              Total gasto
            </Typography>
            <Typography variant="h6" fontWeight={700} color="primary.main">
              {formatFinanzaCurrency(gastoTotal)}
            </Typography>
          </Grid>
          {readOnly && parseDecimal(form.discount) > 0 && (
            <Grid size={{ xs: 6 }}>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Descuento
              </Typography>
              <Typography variant="h6" fontWeight={700}>
                {formatFinanzaCurrency(parseDecimal(form.discount))}
              </Typography>
            </Grid>
          )}
          <Grid size={{ xs: 6 }}>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              Costo final
            </Typography>
            <Typography variant="h6" fontWeight={700}>
              {formatFinanzaCurrency(costoFinal)}
            </Typography>
          </Grid>
          <Grid size={{ xs: 6 }}>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              Saldo
            </Typography>
            <Typography variant="h6" fontWeight={700}>
              {formatFinanzaCurrency(saldo)}
            </Typography>
          </Grid>
        </Grid>

        <Box sx={{ textAlign: 'center', pt: 1, borderTop: 1, borderColor: 'divider' }}>
          <Typography variant="body2" color="text.secondary" gutterBottom>
            Ganancia
          </Typography>
          <Typography
            variant="h5"
            fontWeight={800}
            sx={{ color: FINANZA_FORM_COLORS.profitGreen }}
          >
            {formatFinanzaCurrency(ganancia)}
          </Typography>
        </Box>
      </Box>

      {sheetState && (
        <FinanzaLineItemSheet
          open={true}
          title={sheetState.title}
          initialItem={sheetState.item}
          onClose={() => setSheetState(null)}
          onSave={(item) => {
            saveLineItem(sheetState.listKey, null, item);
            setSheetState(null);
          }}
        />
      )}
    </Box>
  );
};
