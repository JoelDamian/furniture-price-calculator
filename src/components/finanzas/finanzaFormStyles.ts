import { SxProps, Theme } from '@mui/material';

export const FINANZA_FORM_COLORS = {
  sellSectionBg: '#fff0f5',
  expenseSectionBg: '#f0f8ff',
  expenseAccent: '#2196f3',
  expenseAccentDark: '#1976d2',
  profitGreen: '#2e7d32',
  summaryBg: '#fafafa',
} as const;

export const finanzaFormFieldSx: SxProps<Theme> = {
  '& .MuiOutlinedInput-root': {
    borderRadius: 2,
    bgcolor: 'background.paper',
  },
};

export const finanzaSectionCardSx = (tint: string): SxProps<Theme> => ({
  bgcolor: tint,
  borderRadius: 3,
  p: { xs: 2, sm: 2.5 },
  mb: 3,
});

export const finanzaSectionAddLinkSx = (color: string): SxProps<Theme> => ({
  color,
  fontWeight: 600,
  fontSize: '0.875rem',
  textTransform: 'none',
  minWidth: 'auto',
  px: 1,
});

export const finanzaItemCardSx: SxProps<Theme> = {
  bgcolor: 'background.paper',
  borderRadius: 2,
  p: 2,
  mb: 1.5,
  boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
};

export const finanzaAddItemButtonSx = (color: string): SxProps<Theme> => ({
  mt: 1,
  borderRadius: 2,
  border: '2px solid',
  borderColor: color,
  color,
  textTransform: 'none',
  fontWeight: 600,
  py: 1.25,
  bgcolor: 'transparent',
  transition: 'all 0.2s ease',
  '&:hover': {
    borderColor: color,
    bgcolor: `${color}10`,
  },
  '&:active': {
    bgcolor: `${color}20`,
  },
});

export const finanzaIndexBadgeSx = (color: string): SxProps<Theme> => ({
  width: 28,
  height: 28,
  borderRadius: '50%',
  bgcolor: color,
  color: '#fff',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontSize: '0.8125rem',
  fontWeight: 700,
  flexShrink: 0,
});

export const finanzaSummaryCardSx: SxProps<Theme> = {
  bgcolor: FINANZA_FORM_COLORS.summaryBg,
  borderRadius: 3,
  p: { xs: 2, sm: 2.5 },
  border: '1px solid',
  borderColor: 'divider',
};

export const finanzaQuantityStepperSx: SxProps<Theme> = {
  display: 'flex',
  alignItems: 'center',
  border: '1px solid',
  borderColor: 'divider',
  borderRadius: 2,
  bgcolor: 'background.paper',
  overflow: 'hidden',
  height: 48,
};

export const formatFinanzaCurrency = (value: number): string =>
  `Bs. ${value.toFixed(2)}`;
