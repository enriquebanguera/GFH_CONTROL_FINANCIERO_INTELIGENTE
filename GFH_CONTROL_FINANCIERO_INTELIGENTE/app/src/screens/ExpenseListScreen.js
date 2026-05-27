import { useRouter } from "expo-router";
import { collection, deleteDoc, doc, increment, onSnapshot, query, setDoc, where } from "firebase/firestore";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Text, TouchableOpacity, View } from "react-native";
import { db } from "../../../services/firebase";
import { useAuth } from "../../../contexts/AuthContext";

export default function ExpenseListScreen() {
  const { hogarId } = useAuth();
  const [gastos, setGastos] = useState([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    if (!hogarId) return;
    const q = query(collection(db, "gastos"), where("hogarId", "==", hogarId));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const lista = [];
      snapshot.forEach((docSnap) => {
        lista.push({ id: docSnap.id, ...docSnap.data() });
      });
      lista.sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
      setGastos(lista);
      setLoading(false);
    }, (error) => {
      Alert.alert("Error", "No se pudieron cargar los gastos");
      setLoading(false);
    });
    return () => unsubscribe();
  }, [hogarId]);

  const confirmarEliminar = (gasto) => {
    Alert.alert("Eliminar gasto", `¿Seguro que deseas eliminar el gasto de ${gasto.descripcion || gasto.categoria} por $${gasto.monto}?`, [
      { text: "Cancelar", style: "cancel" },
      { text: "Eliminar", style: "destructive", onPress: () => eliminarGasto(gasto) },
    ]);
  };

  const eliminarGasto = async (gasto) => {
    try {
      await deleteDoc(doc(db, "gastos", gasto.id));
      const balanceRef = doc(db, "balance", hogarId);
      await setDoc(balanceRef, { totalGastos: increment(-gasto.monto) }, { merge: true });
      Alert.alert("Éxito", "Gasto eliminado correctamente");
    } catch (error) {
      Alert.alert("Error", error.message);
    }
  };

  const formatearFecha = (fechaStr) => {
    if (!fechaStr) return "";
    const [year, month, day] = fechaStr.split("-");
    return `${day}/${month}/${year}`;
  };

  if (loading) return <ActivityIndicator size="large" color="#0000ff" />;

  return (
    <View style={{ flex: 1, backgroundColor: "#fff", padding: 16 }}>
      <Text style={{ fontSize: 24, fontWeight: "bold", marginBottom: 16 }}>Lista de Gastos</Text>
      <TouchableOpacity style={{ backgroundColor: "#c62828", padding: 12, borderRadius: 8, marginBottom: 16 }} onPress={() => router.push("/add-expense")}>
        <Text style={{ color: "#fff", textAlign: "center", fontWeight: "bold" }}>+ Agregar Gasto</Text>
      </TouchableOpacity>
      {gastos.length === 0 ? <Text>No hay gastos registrados</Text> : (
        <FlatList
          data={gastos}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: "bold", fontSize: 16 }}>{item.categoria}</Text>
                <Text>{item.descripcion}</Text>
                <Text>Fecha: {formatearFecha(item.fecha)}</Text>
                <Text>Responsable: {item.responsableNombre}</Text>
              </View>
              <Text style={{ fontSize: 18, fontWeight: "bold", color: "#c62828" }}>${item.monto.toLocaleString()}</Text>
              <View style={{ flexDirection: "row", marginTop: 8 }}>
                <TouchableOpacity style={styles.botonEditar} onPress={() => router.push({ pathname: "/edit-expense", params: { id: item.id, ...item } })}>
                  <Text style={{ color: "#fff" }}>Editar</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.botonEliminar} onPress={() => confirmarEliminar(item)}>
                  <Text style={{ color: "#fff" }}>Eliminar</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = {
  card: { backgroundColor: "#f9f9f9", padding: 16, borderRadius: 8, marginBottom: 12, borderLeftWidth: 4, borderLeftColor: "#c62828" },
  botonEditar: { backgroundColor: "#1976d2", paddingVertical: 6, paddingHorizontal: 16, borderRadius: 4, marginRight: 8 },
  botonEliminar: { backgroundColor: "#d32f2f", paddingVertical: 6, paddingHorizontal: 16, borderRadius: 4 },
};