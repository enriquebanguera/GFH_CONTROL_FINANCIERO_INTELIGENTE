// app/debt-list.js (o donde tengas el archivo de lista de deudas)
import { useRouter } from "expo-router";
import { collection, deleteDoc, doc, increment, onSnapshot, query, setDoc, where } from "firebase/firestore";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Text, TouchableOpacity, View } from "react-native";
import { db } from "../../../services/firebase";
import { useAuth } from "../../../contexts/AuthContext";

export default function DebtListScreen() {
  const { user } = useAuth();
  const userId = user?.uid;
  const [deudas, setDeudas] = useState([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    if (!userId) return;
    const q = query(collection(db, "deudas"), where("userId", "==", userId));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const lista = [];
        snapshot.forEach((docSnap) => {
          lista.push({ id: docSnap.id, ...docSnap.data() });
        });
        lista.sort((a, b) => new Date(b.fechaInicio) - new Date(a.fechaInicio));
        setDeudas(lista);
        setLoading(false);
      },
      (error) => {
        Alert.alert("Error", "No se pudieron cargar las deudas");
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, [userId]);

  const calcularEstado = (deuda) => {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    if (deuda.saldoPendiente === 0) return "pagada";
    const fechaInicio = new Date(deuda.fechaInicio + "T00:00:00");
    const fechaFin = new Date(fechaInicio);
    fechaFin.setMonth(fechaFin.getMonth() + deuda.numeroCuotas);
    if (hoy > fechaFin) return "vencida";
    return "pendiente";
  };

  const getColorEstado = (estado) => {
    switch (estado) {
      case "pagada":
        return "#2e7d32";
      case "vencida":
        return "#c62828";
      default:
        return "#ed6c02";
    }
  };

  const confirmarEliminar = (deuda) => {
    Alert.alert(
      "Eliminar deuda",
      `¿Seguro que deseas eliminar la deuda con ${deuda.acreedor} por $${deuda.montoTotal}?`,
      [
        { text: "Cancelar", style: "cancel" },
        { text: "Eliminar", style: "destructive", onPress: () => eliminarDeuda(deuda) },
      ]
    );
  };

  const eliminarDeuda = async (deuda) => {
    try {
      await deleteDoc(doc(db, "deudas", deuda.id));
      if (deuda.saldoPendiente > 0) {
        const balanceRef = doc(db, "balance", "total");
        await setDoc(balanceRef, { totalDeudas: increment(-deuda.saldoPendiente) }, { merge: true });
      }
      Alert.alert("Éxito", "Deuda eliminada correctamente");
    } catch (error) {
      Alert.alert("Error", error.message);
    }
  };

  const formatearCOP = (valor) => `$ ${valor.toLocaleString("es-CO", { minimumFractionDigits: 0 })}`;
  const formatearFecha = (fechaStr) => {
    if (!fechaStr) return "";
    const [year, month, day] = fechaStr.split("-");
    return `${day}/${month}/${year}`;
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color="#0000ff" />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#fff", padding: 16 }}>
      <Text style={{ fontSize: 24, fontWeight: "bold", marginBottom: 16 }}>Lista de Deudas</Text>
      <TouchableOpacity
        style={{ backgroundColor: "#ed6c02", padding: 12, borderRadius: 8, marginBottom: 16 }}
        onPress={() => router.push("/add-debt")}
      >
        <Text style={{ color: "#fff", textAlign: "center", fontWeight: "bold" }}>+ Agregar Deuda</Text>
      </TouchableOpacity>
      {deudas.length === 0 ? (
        <Text style={{ textAlign: "center", marginTop: 40 }}>No hay deudas registradas</Text>
      ) : (
        <FlatList
          data={deudas}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => {
            const estado = calcularEstado(item);
            return (
              <View style={[styles.card, { borderLeftColor: getColorEstado(estado) }]}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: "bold", fontSize: 16 }}>{item.acreedor}</Text>
                  <Text>{item.descripcion}</Text>
                  <Text>Cuotas: {item.numeroCuotas} x {formatearCOP(item.valorCuotaMensual)}</Text>
                  <Text>Inicio: {formatearFecha(item.fechaInicio)}</Text>
                  <Text>Saldo pendiente: {formatearCOP(item.saldoPendiente)}</Text>
                  {item.tasaInteres > 0 && <Text>Tasa interés: {item.tasaInteres}%</Text>}
                </View>
                <View style={{ alignItems: "flex-end", justifyContent: "center" }}>
                  <Text style={{ fontSize: 18, fontWeight: "bold", marginBottom: 4 }}>{formatearCOP(item.montoTotal)}</Text>
                  <Text style={{ color: getColorEstado(estado), fontWeight: "bold", marginBottom: 8 }}>{estado.toUpperCase()}</Text>
                  <View style={{ flexDirection: "row" }}>
                    <TouchableOpacity
                      style={styles.botonEditar}
                      onPress={() =>
                        router.push({
                          pathname: "/edit-debt",
                          params: {
                            id: item.id,
                            acreedor: item.acreedor,
                            montoTotal: item.montoTotal.toString(),
                            tasaInteres: item.tasaInteres?.toString() || "0",
                            numeroCuotas: item.numeroCuotas.toString(),
                            valorCuotaMensual: item.valorCuotaMensual.toString(),
                            descripcion: item.descripcion,
                            fechaInicio: item.fechaInicio,
                            saldoPendiente: item.saldoPendiente.toString(),
                          },
                        })
                      }
                    >
                      <Text style={{ color: "#fff" }}>Editar</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.botonEliminar} onPress={() => confirmarEliminar(item)}>
                      <Text style={{ color: "#fff" }}>Eliminar</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = {
  card: {
    backgroundColor: "#f9f9f9",
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
    borderLeftWidth: 4,
    flexDirection: "row",
  },
  botonEditar: {
    backgroundColor: "#1976d2",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 4,
    marginRight: 8,
  },
  botonEliminar: {
    backgroundColor: "#d32f2f",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 4,
  },
};