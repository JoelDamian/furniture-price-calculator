import { addDoc, collection, getDocs } from 'firebase/firestore';
import { db } from '../config/firebase';
import { withGlobalLoading } from '../utils/withGlobalLoading';
import { updateDoc, doc } from 'firebase/firestore';

export interface CotizacionClientePayload {
  items: {
    nombre: string;
    precioUnitario: string;
    cantidad: string;
    costoFinal: string;
  }[];
  fecha: string;
  descuento: number;
  conFactura: boolean;
  subtotal: number;
  totalSinFactura: number;
  factura: number;
  totalFinal: number;
  especificaciones: string;
  validez: string;
  tiempoEntrega: string;
  createdAt: string;
}

export interface CotizacionClienteRecord extends CotizacionClientePayload {
  numeroCotizacion: number;
}

export interface CotizacionClienteListRecord extends CotizacionClienteRecord {
  id: string;
  nombre: string;
  cantidadItems: number;
}

export const getNextNumeroCotizacion = async (): Promise<number> => {
  const snapshot = await getDocs(collection(db, 'cotizacionCliente'));
  return snapshot.size + 1;
};

export const saveCotizacionCliente = async (
  payload: CotizacionClientePayload
): Promise<{ id: string; numeroCotizacion: number }> => {
  return withGlobalLoading(async () => {
    const collectionRef = collection(db, 'cotizacionCliente');
    const numeroCotizacion = await getNextNumeroCotizacion();
    const record: CotizacionClienteRecord = {
      ...payload,
      numeroCotizacion,
    };
    const docRef = await addDoc(collectionRef, record);
    return { id: docRef.id, numeroCotizacion };
  });
};

export const fetchCotizacionesCliente = async (): Promise<CotizacionClienteListRecord[]> => {
  return withGlobalLoading(async () => {
    const snapshot = await getDocs(collection(db, 'cotizacionCliente'));
    return snapshot.docs.map((document) => {
      const data = document.data() as CotizacionClienteRecord;
      const items = Array.isArray(data.items) ? data.items : [];
      return {
        ...data,
        id: document.id,
        nombre: items.map((item) => item.nombre).filter(Boolean).join(', '),
        cantidadItems: items.length,
      };
    });
  });
};

export const updateCotizacionCliente = async (
  id: string,
  payload: CotizacionClientePayload
): Promise<void> => {
  return withGlobalLoading(async () => {
    await updateDoc(doc(db, 'cotizacionCliente', id), payload);
  });
};
