// app/add-debt.js
import { useRouter } from "expo-router";
import { addDoc, collection, doc, increment, setDoc } from "firebase/firestore";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Button,
  ScrollView,
  Text,
  TextInput,
} from "react-native";
import { db } from "../../../services/firebase";
import { useAuth } from "../../../contexts/AuthContext";
//import {
  //guardarEnHistorial,
//  programarRecordatorioConAnticipacion,
//} from "../../../services/notifications";
//import { obtenerConfigRecordatorios } from "../../../services/reminderConfig";
//
export default function AddDebtScreen() {
  const { user, hogarId } = useAuth();
  const router = useRouter();

  const [acreedor, setAcreedor] = useState("");
  const [montoTotal, setMontoTotal] = useState("");
  const [tasaInteres, setTasaInteres] = useState("");
  const [numeroCuotas, setNumeroCuotas] = useState("");
  const [valorCuota, setValorCuota] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [fechaInicio, setFechaInicio] = useState("");
  const [loading, setLoading] = useState(false);

  const validar = () => {
    const monto = parseFloat(montoTotal);
    const cuotas = parseInt(numeroCuotas);
    const cuotaValor = parseFloat(valorCuota);

    if (!acreedor.trim() || !montoTotal || !numeroCuotas || !valorCuota || !fechaInicio) {
      Alert.alert("Error", "Los campos acreedor, monto, cuotas, valor cuota y fecha son obligatorios");
      return false;
    }
    if (isNaN(monto) || monto <= 0) {
      Alert.alert("Error", "El monto total debe ser positivo");
      return false;
    }
    if (isNaN(cuotas) || cuotas <= 0) {
      Alert.alert("Error", "El número de cuotas debe ser un entero positivo");
      return false;
    }
    if (isNaN(cuotaValor) || cuotaValor <= 0) {
      Alert.alert("Error", "El valor de la cuota debe ser positivo");
      return false;
    }
    if (tasaInteres && (isNaN(parseFloat(tasaInteres)) || parseFloat(tasaInteres) < 0)) {
      Alert.alert("Error", "La tasa de interés debe ser un número no negativo");
      return false;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaInicio)) {
      Alert.alert("Error", "La fecha debe tener formato YYYY-MM-DD");
      return false;
    }
    return true;
  };

  const guardarDeuda = async () => {
    if (!validar()) return;
    if (!user) {
      Alert.alert("Error", "Usuario no autenticado");
      return;
    }

    setLoading(true);
    try {
      const deuda = {
        userId: user.uid, // ← CAMPO CLAVE
        acreedor: acreedor.trim(),
        montoTotal: parseFloat(montoTotal),
        tasaInteres: tasaInteres ? parseFloat(tasaInteres) : 0,
        numeroCuotas: parseInt(numeroCuotas),
        valorCuotaMensual: parseFloat(valorCuota),
        descripcion: descripcion.trim(),
        fechaInicio,
        saldoPendiente: parseFloat(montoTotal),
        estado: "pendiente",
        creadoPor: user.uid,
        createdAt: new Date(),
        hogarId: hogarId,

      };

      await addDoc(collection(db, "deudas"), deuda);

      /* Configurar recordatorios (manteniendo tu lógica)
      const config = await obtenerConfigRecordatorios();
      if (config.deudasActivo) {
        const titulo = `Recordatorio de deuda: ${deuda.acreedor}`;
        const cuerpo = `Recuerda tu cuota de ${deuda.acreedor} (${deuda.descripcion}) de $${deuda.valorCuotaMensual}. Próximo pago en ${config.diasAnticipacionDeudas} días.`;
        await programarRecordatorioConAnticipacion(titulo, cuerpo, deuda.fechaInicio, config.diasAnticipacionDeudas);
        await guardarEnHistorial(titulo, cuerpo, "recordatorio", null);
      }
       */

      // Actualizar balance (global, o podrías cambiarlo a por usuario)
      const balanceRef = doc(db, "balance", hogarId);
      await setDoc(balanceRef, { totalDeudas: increment(parseFloat(montoTotal)) }, { merge: true });

      Alert.alert("Éxito", "Deuda registrada correctamente", [{ text: "OK", onPress: () => router.back() }]);
    } catch (error) {
      Alert.alert("Error", error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 20 }} style={{ flex: 1, backgroundColor: "#fff" }}>
      <Text style={styles.titulo}>Registrar Deuda</Text>

      <Text style={styles.label}>Acreedor</Text>
      <TextInput value={acreedor} onChangeText={setAcreedor} style={styles.input} placeholder="Banco, persona, etc." />

      <Text style={styles.label}>Monto Total ($ COP)</Text>
      <TextInput value={montoTotal} onChangeText={setMontoTotal} keyboardType="numeric" style={styles.input} placeholder="Ej: 5000000" />

      <Text style={styles.label}>Tasa de Interés (%) - Opcional</Text>
      <TextInput value={tasaInteres} onChangeText={setTasaInteres} keyboardType="numeric" style={styles.input} placeholder="Ej: 12.5" />

      <Text style={styles.label}>Número de Cuotas</Text>
      <TextInput value={numeroCuotas} onChangeText={setNumeroCuotas} keyboardType="numeric" style={styles.input} placeholder="Ej: 12" />

      <Text style={styles.label}>Valor Cuota Mensual ($ COP)</Text>
      <TextInput value={valorCuota} onChangeText={setValorCuota} keyboardType="numeric" style={styles.input} placeholder="Ej: 450000" />

      <Text style={styles.label}>Descripción</Text>
      <TextInput value={descripcion} onChangeText={setDescripcion} style={styles.input} placeholder="Préstamo libre inversión..." />

      <Text style={styles.label}>Fecha de Inicio (YYYY-MM-DD)</Text>
      <TextInput value={fechaInicio} onChangeText={setFechaInicio} style={styles.input} placeholder="2026-06-01" />

      {loading ? <ActivityIndicator size="large" color="#0000ff" style={{ marginTop: 20 }} /> : <Button title="Guardar Deuda" onPress={guardarDeuda} />}
    </ScrollView>
  );
}

const styles = {
  titulo: { fontSize: 24, fontWeight: "bold", marginBottom: 20 },
  label: { fontSize: 16, marginTop: 10, marginBottom: 5 },
  input: { borderWidth: 1, borderColor: "#ccc", padding: 10, borderRadius: 5, marginBottom: 10 },
};