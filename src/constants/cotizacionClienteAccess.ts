const COTIZACION_CLIENTE_ALLOWED_EMAILS = [
  'joel.damian.echeverria@gmail.com',
  'yazmontecinos@gmail.com',
];

export const canAccessCotizacionesCliente = (email: string | null): boolean => {
  if (!email) return false;
  return COTIZACION_CLIENTE_ALLOWED_EMAILS.includes(email.toLowerCase());
};
