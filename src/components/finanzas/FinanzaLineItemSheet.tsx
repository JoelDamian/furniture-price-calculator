import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Box,
  Button,
  Dialog,
  IconButton,
  TextField,
  Typography,
} from '@mui/material';
import RemoveIcon from '@mui/icons-material/Remove';
import AddIcon from '@mui/icons-material/Add';
import { FinanzaLineItem } from '../../models/Interfaces';
import {
  finanzaFormFieldSx,
  finanzaQuantityStepperSx,
} from './finanzaFormStyles';
import { isValidDecimalInput, parseDecimal } from '../../utils/finanzasCalculations';

interface FinanzaLineItemSheetProps {
  open: boolean;
  title: string;
  initialItem: FinanzaLineItem;
  onClose: () => void;
  onSave: (item: FinanzaLineItem) => void;
}

export const FinanzaLineItemSheet: React.FC<FinanzaLineItemSheetProps> = ({
  open,
  title,
  initialItem,
  onClose,
  onSave,
}) => {
  const [draft, setDraft] = useState<FinanzaLineItem>(initialItem);

  useEffect(() => {
    if (open) {
      setDraft(initialItem);
    }
  }, [open, initialItem]);

  const updateField = useCallback((field: keyof FinanzaLineItem, value: string) => {
    if ((field === 'cost' || field === 'cantidad') && !isValidDecimalInput(value)) return;
    setDraft((prev) => ({ ...prev, [field]: value }));
  }, []);

  const adjustQuantity = useCallback((delta: number) => {
    setDraft((prev) => {
      const next = Math.max(0, parseDecimal(prev.cantidad) + delta);
      return { ...prev, cantidad: String(next) };
    });
  }, []);

  const handleSave = useCallback(() => {
    if (!draft.name.trim()) return;
    onSave({
      ...draft,
      cantidad: draft.cantidad || '1',
      cost: draft.cost || '0',
    });
    onClose();
  }, [draft, onClose, onSave]);

  const dialogContent = (
    <Dialog
      open={open}
      onClose={onClose}
      disableEnforceFocus
      PaperProps={{
        sx: {
          borderRadius: 4,
          maxWidth: 500,
          width: '90%',
        },
      }}
      maxWidth="sm"
      slotProps={{
        backdrop: {
          sx: {
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
          },
        },
      }}
    >
      <Box
        sx={{
          width: 40,
          height: 4,
          borderRadius: 2,
          bgcolor: 'grey.300',
          mx: 'auto',
          mt: 1.5,
        }}
      />
      <Typography variant="h6" fontWeight={700} align="center" sx={{ my: 2 }}>
        {title}
      </Typography>

      <Box sx={{ px: 3, pb: 3, pt: 1 }}>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 0.75 }}>
          Cantidad
        </Typography>
        <Box sx={[finanzaQuantityStepperSx, { mb: 2.5, maxWidth: '100%' }]}>
          <IconButton onClick={() => adjustQuantity(-1)} aria-label="Disminuir cantidad">
            <RemoveIcon />
          </IconButton>
          <Typography sx={{ flex: 1, textAlign: 'center', fontWeight: 600 }}>
            {draft.cantidad || '1'}
          </Typography>
          <IconButton onClick={() => adjustQuantity(1)} aria-label="Aumentar cantidad">
            <AddIcon />
          </IconButton>
        </Box>

        <TextField
          fullWidth
          label="Nombre"
          value={draft.name}
          onChange={(e) => updateField('name', e.target.value)}
          sx={{ ...finanzaFormFieldSx, mb: 2 }}
        />

        <TextField
          fullWidth
          label="Costo"
          value={draft.cost}
          onChange={(e) => updateField('cost', e.target.value)}
          inputProps={{ inputMode: 'decimal' }}
          sx={{ ...finanzaFormFieldSx, mb: 3 }}
        />

        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button
            fullWidth
            variant="outlined"
            onClick={onClose}
            sx={{
              borderRadius: 999,
              py: 1.5,
              fontWeight: 600,
              border: '2px solid',
              borderColor: 'primary.main',
              color: 'primary.main',
              bgcolor: 'transparent',
              textTransform: 'none',
              transition: 'all 0.2s ease',
              '&:hover': {
                borderColor: 'primary.dark',
                bgcolor: 'primary.50',
              },
            }}
          >
            Cancelar
          </Button>
          <Button
            fullWidth
            variant="contained"
            onClick={handleSave}
            disabled={!draft.name.trim()}
            sx={{
              borderRadius: 999,
              py: 1.5,
              fontWeight: 600,
              bgcolor: 'primary.main',
              color: 'primary.contrastText',
              textTransform: 'none',
              transition: 'all 0.2s ease',
              '&:hover': {
                bgcolor: 'primary.dark',
              },
              '&:disabled': {
                bgcolor: 'primary.light',
                color: 'primary.contrastText',
              },
            }}
          >
            Guardar item
          </Button>
        </Box>
      </Box>
    </Dialog>
  );

  return createPortal(dialogContent, document.body);
};
