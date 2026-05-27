// services/household.js
import {
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "./firebase";

// Crear un hogar nuevo (el creador es administrador)
export async function crearHogar(nombre, userId, userEmail, userNombre) {
  if (!userId) throw new Error("No autenticado");
  const hogarRef = doc(collection(db, "hogares"));
  const miembroInicial = {
    uid: userId,
    email: userEmail,
    nombre: userNombre || userEmail,
    rol: "administrador",
  };
  await setDoc(hogarRef, {
    nombre,
    creadoPor: userId,
    miembros: [miembroInicial],
  });
  // Actualizar perfil del usuario con hogarId y rol
  await updateDoc(doc(db, "usuarios", userId), {
    hogarId: hogarRef.id,
    rolEnHogar: "administrador",
  });
  return hogarRef.id;
}

// Obtener el hogar de un usuario por su userId
export async function obtenerHogar(userId) {
  if (!userId) throw new Error("No autenticado");
  const userDoc = await getDoc(doc(db, "usuarios", userId));
  if (!userDoc.exists() || !userDoc.data().hogarId) return null;
  const hogarDoc = await getDoc(doc(db, "hogares", userDoc.data().hogarId));
  return hogarDoc.exists() ? { id: hogarDoc.id, ...hogarDoc.data() } : null;
}

// Generar código de invitación (6 caracteres alfanuméricos)
function generarCodigo() {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

// Invitar a un usuario por email (crea documento en invitaciones)
export async function invitarUsuario(emailInvitado, rol, adminUserId, hogarId, hogarNombre) {
  if (!adminUserId) throw new Error("Admin no autenticado");
  const codigo = generarCodigo();
  await addDoc(collection(db, "invitaciones"), {
    hogarId,
    hogarNombre,
    emailInvitado,
    rol,
    codigo,
    estado: "pendiente",
    creadoPor: adminUserId,
    createdAt: new Date(),
  });
  return codigo;
}

// Unirse a un hogar usando código de invitación
export async function unirseAHogar(codigo, userId, userEmail, userNombre) {
  if (!userId) throw new Error("No autenticado");
  const q = query(
    collection(db, "invitaciones"),
    where("codigo", "==", codigo),
    where("estado", "==", "pendiente"),
  );
  const snapshot = await getDocs(q);
  if (snapshot.empty) throw new Error("Código inválido o expirado");

  const invitacionDoc = snapshot.docs[0];
  const invitacion = invitacionDoc.data();

  // Agregar al hogar
  const hogarRef = doc(db, "hogares", invitacion.hogarId);
  await updateDoc(hogarRef, {
    miembros: arrayUnion({
      uid: userId,
      email: userEmail,
      nombre: userNombre || userEmail,
      rol: invitacion.rol,
    }),
  });

  // Actualizar perfil de usuario
  await updateDoc(doc(db, "usuarios", userId), {
    hogarId: invitacion.hogarId,
    rolEnHogar: invitacion.rol,
  });

  // Marcar invitación como aceptada
  await updateDoc(doc(db, "invitaciones", invitacionDoc.id), {
    estado: "aceptada",
  });
}

// Cambiar rol de un miembro (solo administrador)
export async function cambiarRolMiembro(hogarId, uidMiembro, nuevoRol) {
  if (!hogarId) throw new Error("Hogar no especificado");
  const hogarDoc = await getDoc(doc(db, "hogares", hogarId));
  if (!hogarDoc.exists()) throw new Error("Hogar no encontrado");
  const hogar = hogarDoc.data();
  const miembro = hogar.miembros.find((m) => m.uid === uidMiembro);
  if (!miembro) throw new Error("Miembro no encontrado");
  await updateDoc(doc(db, "hogares", hogarId), {
    miembros: arrayRemove(miembro),
  });
  await updateDoc(doc(db, "hogares", hogarId), {
    miembros: arrayUnion({ ...miembro, rol: nuevoRol }),
  });
  await updateDoc(doc(db, "usuarios", uidMiembro), { rolEnHogar: nuevoRol });
}

// Eliminar miembro del hogar (solo administrador)
export async function eliminarMiembro(hogarId, uidMiembro) {
  if (!hogarId) throw new Error("Hogar no especificado");
  const hogarDoc = await getDoc(doc(db, "hogares", hogarId));
  if (!hogarDoc.exists()) throw new Error("Hogar no encontrado");
  const hogar = hogarDoc.data();
  const miembro = hogar.miembros.find((m) => m.uid === uidMiembro);
  if (!miembro) throw new Error("Miembro no encontrado");
  await updateDoc(doc(db, "hogares", hogarId), {
    miembros: arrayRemove(miembro),
  });
  await updateDoc(doc(db, "usuarios", uidMiembro), {
    hogarId: null,
    rolEnHogar: null,
  });
}