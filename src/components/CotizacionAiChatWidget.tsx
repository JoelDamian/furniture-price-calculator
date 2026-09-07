import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { CotizacionAiChat } from './cotizacionAi/CotizacionAiChat';
import { useAuthStore } from '../store/authStore';
import { canAccessFinanzas } from '../constants/finanzasAccess';

const COTIZACION_ROUTES = ['/cotizacion', '/lista-cotizaciones'];

export const CotizacionAiChatWidget = () => {
  const [clienteDialogOpen, setClienteDialogOpen] = useState(false);
  const location = useLocation();
  const userEmail = useAuthStore((state) => state.userEmail);
  const showChat =
    COTIZACION_ROUTES.includes(location.pathname) &&
    canAccessFinanzas(userEmail);

  useEffect(() => {
    const handleClienteDialog = (event: Event) => {
      const customEvent = event as CustomEvent<{ open: boolean }>;
      setClienteDialogOpen(customEvent.detail.open);
    };
    window.addEventListener('cliente-cotizacion-dialog', handleClienteDialog);
    return () => window.removeEventListener('cliente-cotizacion-dialog', handleClienteDialog);
  }, []);

  if (!showChat || clienteDialogOpen) return null;

  return <CotizacionAiChat />;
};
