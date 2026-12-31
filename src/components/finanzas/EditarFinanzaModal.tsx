import React, { useCallback, useEffect, useState } from 'react';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  IconButton,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { Finanza } from '../../models/Interfaces';
import { updateFinanzaInFirestore } from '../../services/finanzasService';
import { FinanzaFormFields } from './FinanzaFormFields';
import {
  finanzaModalActionsSx,
  finanzaModalCancelButtonSx,
  finanzaModalCloseButtonSx,
  finanzaModalContentSx,
  finanzaModalPrimaryButtonSx,
  finanzaModalTitleSx,
} from './finanzaModalStyles';
import { buildFinanzaPayload, finanzaToForm, FinanzaFormData } from './finanzaFormUtils';

interface EditarFinanzaModalProps {
  open: boolean;
  finanza: Finanza | null;
  onClose: () => void;
  onUpdated: (finanza: Finanza) => void;
}

export const EditarFinanzaModal: React.FC<EditarFinanzaModalProps> = ({
  open,
  finanza,
  onClose,
  onUpdated,
}) => {
  const [form, setForm] = useState<FinanzaFormData | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  useEffect(() => {
    setConfirmDiscard(false);
    if (open && finanza) {
      setForm(finanzaToForm(finanza));
    }
  }, [open, finanza]);

  const requestClose = () => {
    if (form && finanza && JSON.stringify(form) !== JSON.stringify(finanzaToForm(finanza))) {
      setConfirmDiscard(true);
      return;
    }
    onClose();
  };

  const handleUpdate = useCallback(async () => {
    if (!finanza || !form) return;

    const payload = buildFinanzaPayload(form, {
      createdAt: finanza.createdAt,
      finishedAt: finanza.finishedAt,
    });
    await updateFinanzaInFirestore(finanza.id, payload);
    onUpdated({ id: finanza.id, ...payload });
    onClose();
  }, [finanza, form, onClose, onUpdated]);

  return (
    <Dialog fullScreen open={open} onClose={requestClose}>
      <DialogTitle sx={finanzaModalTitleSx}>
        Editar finanza
        <IconButton
          onClick={requestClose}
          sx={finanzaModalCloseButtonSx}
          aria-label="cerrar"
          size="small"
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent sx={finanzaModalContentSx}>
        {form && <FinanzaFormFields form={form} onChange={setForm} />}
      </DialogContent>
      <DialogActions sx={finanzaModalActionsSx}>
        <Button onClick={requestClose} variant="outlined" sx={finanzaModalCancelButtonSx}>
          Cancelar
        </Button>
        <Button
          variant="contained"
          onClick={handleUpdate}
          disabled={!form?.name.trim()}
          sx={finanzaModalPrimaryButtonSx}
        >
          Actualizar
        </Button>
      </DialogActions>
      <Dialog
        open={confirmDiscard}
        onClose={() => setConfirmDiscard(false)}
        aria-labelledby="discard-finanza-title"
        aria-describedby="discard-finanza-description"
        maxWidth="xs"
      >
        <DialogTitle id="discard-finanza-title">¿Cerrar sin guardar?</DialogTitle>
        <DialogContent>
          <DialogContentText id="discard-finanza-description">
            Perderás todos los cambios que hiciste en esta finanza.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ flexWrap: 'wrap', gap: 1 }}>
          <Button autoFocus onClick={() => setConfirmDiscard(false)}>Seguir editando</Button>
          <Button color="error" variant="contained" onClick={onClose}>Cerrar sin guardar</Button>
        </DialogActions>
      </Dialog>
    </Dialog>
  );
};
