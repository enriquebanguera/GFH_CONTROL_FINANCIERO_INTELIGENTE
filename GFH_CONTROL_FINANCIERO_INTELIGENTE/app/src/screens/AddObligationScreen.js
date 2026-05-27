// app/add-obligation.js
import { useRouter } from "expo-router";
import { addDoc, collection, doc, increment, setDoc } from "firebase/firestore";
import { useState } from "react";
import { ActivityIndicator, Alert, Button, ScrollView, Text, TextInput } from "react-native";
import { db } from "../../../services/firebase";
import { useAuth } from "../../../contexts/AuthContext";
// Notificaciones comentadas temporalmente
// import { guardarEnHistorial, programarRecordatorioConAnticipacion } from "../services/notifications";
// import { obtenerConfigRecordatorios } from "../services/reminderConfig";

export default function AddObligationScreen() {
  const { user, hogarId } = useAuth();
  const router = useRouter();

  const [descripcion, setDescripcion] = useState("");
  const [valorEstimado, setValorEstimado] = useState("");
  const [fechaLimite, setFechaLimite] = useState("");
  const [categoria, setCategoria] = useState("");
  const [loading, setLoading] = useState(false);

  const validar = () => {
    const valor = parseFloat(valorEstimado);
    if (!descripcion.trim() || !valorEstimado || !fechaLimite || !categoria.trim()) {
      Alert.alert("Error", "Todos los campos son obligatorios");
      return false;
    }
    if (isNaN(valor) || valor <= 0) {
      Alert.alert("Error", "El valor estimado debe ser un número positivo");
      return false;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaLimite)) {
      Alert.alert("Error", "La fecha debe tener formato YYYY-MM-DD");
      return false;
    }
    const fecha = new Date(fechaLimite + "T00:00:00");
    if (isNaN(fecha.getTime())) {
      Alert.alert("Error", "Fecha inválida");
      return false;
    }
    return true;
  };

  const guardarObligacion = async () => {
    if (!validar()) return;
    if (!user) {
      Alert.alert("Error", "Usuario no autenticado");
      return;
    }

    setLoading(true);
    try {
      const obligacion = {
        userId: user.uid, // ← CLAVE
        descripcion: descripcion.trim(),
        valorEstimado: parseFloat(valorEstimado),
        fechaLimite,
        categoria: categoria.trim(),
        estado: "pendiente",
        pagada: false,
        creadoPor: user.uid,
        createdAt: new Date(),
        hogarId: hogarId,

      };

      await addDoc(collection(db, "obligaciones"), obligacion);

      // Recordatorios comentados temporalmente
      /*
      const config = await obtenerConfigRecordatorios();
      if (config.obligacionesActivo) {
        const titulo = `Recordatorio: ${obligacion.descripcion}`;
        const cuerpo = `El pago de ${obligacion.descripcion} vence en ${config.diasAnticipacionObligaciones} días.`;
        await programarRecordatorioConAnticipacion(titulo, cuerpo, obligacion.fechaLimite, config.diasAnticipacionObligaciones);
        await guardarEnHistorial(titulo, cuerpo, "recordatorio", null);
      }
      */

      // Actualizar balance (global)
      const balanceRef = doc(db, "balance", hogarId);
      await setDoc(balanceRef, { totalObligaciones: increment(parseFloat(valorEstimado)) }, { merge: true });

      Alert.alert("Éxito", "Obligación registrada correctamente", [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (error) {
      Alert.alert("Error", error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 20 }} style={{ flex: 1, backgroundColor: "#fff" }}>
      <Text style={styles.titulo}>Registrar Obligación</Text>

      <Text style={styles.label}>Descripción</Text>
      <TextInput value={descripcion} onChangeText={setDescripcion} style={styles.input} placeholder="Arriendo, administración..." />

      <Text style={styles.label}>Valor Estimado ($ COP)</Text>
      <TextInput value={valorEstimado} onChangeText={setValorEstimado} keyboardType="numeric" style={styles.input} placeholder="Ej: 800000" />

      <Text style={styles.label}>Fecha Límite de Pago (YYYY-MM-DD)</Text>
      <TextInput value={fechaLimite} onChangeText={setFechaLimite} style={styles.input} placeholder="2026-06-15" />

      <Text style={styles.label}>Categoría</Text>
      <TextInput value={categoria} onChangeText={setCategoria} style={styles.input} placeholder="Vivienda, servicios..." />

      {loading ? <ActivityIndicator size="large" color="#0000ff" style={{ marginTop: 20 }} /> : <Button title="Guardar Obligación" onPress={guardarObligacion} />}
    </ScrollView>
  );
}

const styles = {
  titulo: { fontSize: 24, fontWeight: "bold", marginBottom: 20 },
  label: { fontSize: 16, marginTop: 10, marginBottom: 5 },
  input: { borderWidth: 1, borderColor: "#ccc", padding: 10, borderRadius: 5, marginBottom: 10 },
};