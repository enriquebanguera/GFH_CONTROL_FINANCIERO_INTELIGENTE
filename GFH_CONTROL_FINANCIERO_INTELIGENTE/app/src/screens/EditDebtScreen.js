// app/edit-debt.js
import { useLocalSearchParams, useRouter } from "expo-router";
import { doc, increment, setDoc, updateDoc } from "firebase/firestore";
import { useState } from "react";
import { ActivityIndicator, Alert, Button, ScrollView, Text, TextInput } from "react-native";
import { db } from "../../../services/firebase";
import { useAuth } from "../../../contexts/AuthContext";

export default function EditDebtScreen() {
  const { user } = useAuth();
  const params = useLocalSearchParams();
  const router = useRouter();
  const deudaId = params.id;

  const [acreedor, setAcreedor] = useState(params.acreedor || "");
  const [montoTotal, setMontoTotal] = useState(params.montoTotal || "");
  const [tasaInteres, setTasaInteres] = useState(params.tasaInteres || "");
  const [numeroCuotas, setNumeroCuotas] = useState(params.numeroCuotas || "");
  const [valorCuota, setValorCuota] = useState(params.valorCuotaMensual || "");
  const [descripcion, setDescripcion] = useState(params.descripcion || "");
  const [fechaInicio, setFechaInicio] = useState(params.fechaInicio || "");
  const [loading, setLoading] = useState(false);

  const montoOriginal = parseFloat(params.montoTotal) || 0;
  const saldoPendienteOriginal = parseFloat(params.saldoPendiente) || 0;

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

  const guardarCambios = async () => {
    if (!validar()) return;
    if (!user) return;
    setLoading(true);
    try {
      const nuevoMonto = parseFloat(montoTotal);
      const nuevoSaldoPendiente = saldoPendienteOriginal === montoOriginal ? nuevoMonto : saldoPendienteOriginal;

      await updateDoc(doc(db, "deudas", deudaId), {
        acreedor: acreedor.trim(),
        montoTotal: nuevoMonto,
        tasaInteres: tasaInteres ? parseFloat(tasaInteres) : 0,
        numeroCuotas: parseInt(numeroCuotas),
        valorCuotaMensual: parseFloat(valorCuota),
        descripcion: descripcion.trim(),
        fechaInicio,
        saldoPendiente: nuevoSaldoPendiente,
      });

      const diferenciaSaldo = nuevoSaldoPendiente - saldoPendienteOriginal;
      if (diferenciaSaldo !== 0) {
        const balanceRef = doc(db, "balance", "total");
        await setDoc(balanceRef, { totalDeudas: increment(diferenciaSaldo) }, { merge: true });
      }

      Alert.alert("Éxito", "Deuda actualizada correctamente", [{ text: "OK", onPress: () => router.back() }]);
    } catch (error) {
      Alert.alert("Error", error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 20 }} style={{ flex: 1, backgroundColor: "#fff" }}>
      <Text style={styles.titulo}>Editar Deuda</Text>

      <Text style={styles.label}>Acreedor</Text>
      <TextInput value={acreedor} onChangeText={setAcreedor} style={styles.input} />

      <Text style={styles.label}>Monto Total ($ COP)</Text>
      <TextInput value={montoTotal} onChangeText={setMontoTotal} keyboardType="numeric" style={styles.input} />

      <Text style={styles.label}>Tasa de Interés (%) - Opcional</Text>
      <TextInput value={tasaInteres} onChangeText={setTasaInteres} keyboardType="numeric" style={styles.input} />

      <Text style={styles.label}>Número de Cuotas</Text>
      <TextInput value={numeroCuotas} onChangeText={setNumeroCuotas} keyboardType="numeric" style={styles.input} />

      <Text style={styles.label}>Valor Cuota Mensual ($ COP)</Text>
      <TextInput value={valorCuota} onChangeText={setValorCuota} keyboardType="numeric" style={styles.input} />

      <Text style={styles.label}>Descripción</Text>
      <TextInput value={descripcion} onChangeText={setDescripcion} style={styles.input} />

      <Text style={styles.label}>Fecha de Inicio (YYYY-MM-DD)</Text>
      <TextInput value={fechaInicio} onChangeText={setFechaInicio} style={styles.input} />

      {loading ? <ActivityIndicator size="large" color="#0000ff" style={{ marginTop: 20 }} /> : <Button title="Guardar Cambios" onPress={guardarCambios} />}
    </ScrollView>
  );
}

const styles = {
  titulo: { fontSize: 24, fontWeight: "bold", marginBottom: 20 },
  label: { fontSize: 16, marginTop: 10, marginBottom: 5 },
  input: { borderWidth: 1, borderColor: "#ccc", padding: 10, borderRadius: 5, marginBottom: 10 },
};