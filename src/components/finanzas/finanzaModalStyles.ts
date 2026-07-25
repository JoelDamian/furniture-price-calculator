export const finanzaModalTitleSx = {
  bgcolor: 'primary.main',
  color: 'primary.contrastText',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  position: 'relative',
  px: 3,
  py: 1.75,
  m: 0,
  fontSize: '1.125rem',
  fontWeight: 700,
  lineHeight: 1.4,
};

export const finanzaModalContentSx = {
  px: { xs: 2, sm: 3 },
  pt: { xs: 3, sm: 4 },
  pb: 3,
  bgcolor: '#f5f5f7',
};

export const finanzaModalActionsSx = {
  bgcolor: '#f5f5f7',
  borderTop: 0,
  px: { xs: 2, sm: 3 },
  py: 2,
  display: 'flex',
  gap: 2,
};

export const finanzaModalCloseButtonSx = {
  color: 'primary.contrastText',
  position: 'absolute',
  right: 12,
  top: '50%',
  transform: 'translateY(-50%)',
};

export const finanzaModalCancelButtonSx = {
  flex: 1,
  borderRadius: 999,
  py: 1.35,
  fontWeight: 600,
  border: '2px solid',
  borderColor: 'primary.main',
  color: 'primary.main',
  bgcolor: 'transparent',
  transition: 'all 0.2s ease',
  '&:hover': {
    borderColor: 'primary.dark',
    bgcolor: 'primary.50',
  },
  '&:active': {
    bgcolor: 'primary.100',
  },
};

export const finanzaModalPrimaryButtonSx = {
  flex: 1,
  borderRadius: 999,
  py: 1.35,
  fontWeight: 600,
  boxShadow: 'none',
  textTransform: 'none',
  transition: 'all 0.2s ease',
  bgcolor: 'primary.main',
  color: 'primary.contrastText',
  '&:hover': {
    boxShadow: 'none',
    bgcolor: 'primary.dark',
  },
  '&:active': {
    bgcolor: 'primary.dark',
  },
  '&:disabled': {
    bgcolor: 'primary.light',
    color: 'primary.contrastText',
  },
};
