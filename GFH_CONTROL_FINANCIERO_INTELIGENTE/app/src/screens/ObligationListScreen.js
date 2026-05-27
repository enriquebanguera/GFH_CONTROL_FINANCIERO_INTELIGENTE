// app/obligation-list.js
import { useRouter } from "expo-router";
import { collection, deleteDoc, doc, increment, onSnapshot, query, setDoc, updateDoc, where } from "firebase/firestore";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Text, TouchableOpacity, View } from "react-native";
import { db } from "../../../services/firebase";
import { useAuth } from "../../../contexts/AuthContext";

export default function ObligationListScreen() {
  const { user } = useAuth();
  const userId = user?.uid;
  const router = useRouter();
  const [obligaciones, setObligaciones] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) return;
    const q = query(collection(db, "obligaciones"), where("userId", "==", userId));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const lista = [];
        snapshot.forEach((docSnap) => {
          lista.push({ id: docSnap.id, ...docSnap.data() });
        });
        lista.sort((a, b) => new Date(a.fechaLimite) - new Date(b.fechaLimite));
        setObligaciones(lista);
        setLoading(false);
      },
      (error) => {
        Alert.alert("Error", "No se pudieron cargar las obligaciones");
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, [userId]);

  const obtenerEstadoVisual = (obligacion) => {
    if (obligacion.pagada) return "pagada";
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const fechaLimite = new Date(obligacion.fechaLimite + "T00:00:00");
    if (hoy > fechaLimite) return "vencida";
    return "pendiente";
  };

  const getColorEstado = (estado) => {
    switch (estado) {
      case "pagada": return "#2e7d32";
      case "vencida": return "#c62828";
      default: return "#ed6c02";
    }
  };

  const marcarComoPagada = async (obligacion) => {
    try {
      await updateDoc(doc(db, "obligaciones", obligacion.id), { pagada: true });
      const balanceRef = doc(db, "balance", "total");
      await setDoc(balanceRef, { totalObligaciones: increment(-obligacion.valorEstimado) }, { merge: true });
      Alert.alert("Éxito", "Obligación marcada como pagada");
    } catch (error) {
      Alert.alert("Error", error.message);
    }
  };

  const confirmarEliminar = (obligacion) => {
    Alert.alert(
      "Eliminar obligación",
      `¿Seguro que deseas eliminar "${obligacion.descripcion}" por $${obligacion.valorEstimado}?`,
      [
        { text: "Cancelar", style: "cancel" },
        { text: "Eliminar", style: "destructive", onPress: () => eliminarObligacion(obligacion) }
      ]
    );
  };

  const eliminarObligacion = async (obligacion) => {
    try {
      await deleteDoc(doc(db, "obligaciones", obligacion.id));
      if (!obligacion.pagada) {
        const balanceRef = doc(db, "balance", "total");
        await setDoc(balanceRef, { totalObligaciones: increment(-obligacion.valorEstimado) }, { merge: true });
      }
      Alert.alert("Éxito", "Obligación eliminada");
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
      <Text style={{ fontSize: 24, fontWeight: "bold", marginBottom: 16 }}>Obligaciones Mensuales</Text>
      <TouchableOpacity
        style={{ backgroundColor: "#1565c0", padding: 12, borderRadius: 8, marginBottom: 16 }}
        onPress={() => router.push("/add-obligation")}
      >
        <Text style={{ color: "#fff", textAlign: "center", fontWeight: "bold" }}>+ Agregar Obligación</Text>
      </TouchableOpacity>
      {obligaciones.length === 0 ? (
        <Text style={{ textAlign: "center", marginTop: 40 }}>No hay obligaciones registradas</Text>
      ) : (
        <FlatList
          data={obligaciones}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => {
            const estado = obtenerEstadoVisual(item);
            return (
              <View style={[styles.card, { borderLeftColor: getColorEstado(estado) }]}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: "bold", fontSize: 16 }}>{item.descripcion}</Text>
                  <Text>Categoría: {item.categoria}</Text>
                  <Text>Valor: {formatearCOP(item.valorEstimado)}</Text>
                  <Text>Límite: {formatearFecha(item.fechaLimite)}</Text>
                </View>
                <View style={{ alignItems: "flex-end", justifyContent: "center" }}>
                  <Text style={{ color: getColorEstado(estado), fontWeight: "bold", marginBottom: 8 }}>
                    {estado.toUpperCase()}
                  </Text>
                  <View style={{ flexDirection: "row" }}>
                    {!item.pagada && (
                      <TouchableOpacity style={styles.botonPagar} onPress={() => marcarComoPagada(item)}>
                        <Text style={{ color: "#fff" }}>Pagar</Text>
                      </TouchableOpacity>
                    )}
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
  botonPagar: {
    backgroundColor: "#2e7d32",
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