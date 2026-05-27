import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, db } from "./firebase";

const CONFIG_DOC = "recordatoriosConfig";

// Valores por defecto
const defaultConfig = {
  obligacionesActivo: true,
  deudasActivo: true,
  diasAnticipacionObligaciones: 2,
  diasAnticipacionDeudas: 2,
};

// Obtener configuración del usuario actual
export async function obtenerConfigRecordatorios() {
  const user = auth.currentUser;
  if (!user) throw new Error("No autenticado");
  const docRef = doc(db, CONFIG_DOC, user.uid);
  const snap = await getDoc(docRef);
  if (snap.exists()) {
    return { ...defaultConfig, ...snap.data() };
  }
  // Si no existe, se crea con valores por defecto
  await setDoc(docRef, defaultConfig);
  return defaultConfig;
}

// Guardar configuración
export async function guardarConfigRecordatorios(config) {
  const user = auth.currentUser;
  if (!user) throw new Error("No autenticado");
  const docRef = doc(db, CONFIG_DOC, user.uid);
  await setDoc(docRef, config, { merge: true });
}
