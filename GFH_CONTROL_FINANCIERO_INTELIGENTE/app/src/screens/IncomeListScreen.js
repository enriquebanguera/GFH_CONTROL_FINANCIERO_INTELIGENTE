import { useRouter } from "expo-router";
import {
  collection,
  deleteDoc,
  doc,
  increment,
  onSnapshot,
  query,
  setDoc,
  where,
} from "firebase/firestore";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { db } from "../../../services/firebase";
import { useAuth } from "../../../contexts/AuthContext";

export default function IncomeListScreen() {
  const { user } = useAuth();
  const userId = user?.uid;
  const [ingresos, setIngresos] = useState([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    if (!userId) return;
    const q = query(collection(db, "ingresos"), where("userId", "==", userId));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const lista = [];
        snapshot.forEach((docSnap) => {
          lista.push({ id: docSnap.id, ...docSnap.data() });
        });
        lista.sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
        setIngresos(lista);
        setLoading(false);
      },
      (error) => {
        Alert.alert("Error", "No se pudieron cargar los ingresos");
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, [userId]);

  const confirmarEliminar = (ingreso) => {
    Alert.alert(
      "Eliminar ingreso",
      `¿Seguro que deseas eliminar el ingreso de ${ingreso.descripcion || ingreso.categoria} por $${ingreso.monto}?`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: () => eliminarIngreso(ingreso),
        },
      ]
    );
  };

  const eliminarIngreso = async (ingreso) => {
    try {
      await deleteDoc(doc(db, "ingresos", ingreso.id));
      const balanceRef = doc(db, "balance", "total");
      await setDoc(
        balanceRef,
        { totalIngresos: increment(-ingreso.monto) },
        { merge: true }
      );
      Alert.alert("Éxito", "Ingreso eliminado correctamente");
    } catch (error) {
      Alert.alert("Error", error.message);
    }
  };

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
      <Text style={{ fontSize: 24, fontWeight: "bold", marginBottom: 16 }}>
        Lista de Ingresos
      </Text>
      <TouchableOpacity
        style={{
          backgroundColor: "#2e7d32",
          padding: 12,
          borderRadius: 8,
          marginBottom: 16,
        }}
        onPress={() => router.push("/add-income")}
      >
        <Text
          style={{ color: "#fff", textAlign: "center", fontWeight: "bold" }}
        >
          + Agregar Ingreso
        </Text>
      </TouchableOpacity>
      {ingresos.length === 0 ? (
        <Text style={{ textAlign: "center", marginTop: 40 }}>
          No hay ingresos registrados
        </Text>
      ) : (
        <FlatList
          data={ingresos}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: "bold", fontSize: 16 }}>
                  {item.categoria}
                </Text>
                <Text>{item.descripcion}</Text>
                <Text>Fecha: {formatearFecha(item.fecha)}</Text>
                <Text>Responsable: {item.responsableNombre}</Text>
              </View>
              <Text
                style={{ fontSize: 18, fontWeight: "bold", color: "#2e7d32" }}
              >
                ${item.monto.toLocaleString()}
              </Text>
              <View style={{ flexDirection: "row", marginTop: 8 }}>
                <TouchableOpacity
                  style={styles.botonEditar}
                  onPress={() =>
                    router.push({
                      pathname: "/edit-income",
                      params: {
                        id: item.id,
                        monto: item.monto.toString(),
                        fecha: item.fecha,
                        descripcion: item.descripcion,
                        categoria: item.categoria,
                        responsableUid: item.responsableUid,
                        responsableNombre: item.responsableNombre,
                      },
                    })
                  }
                >
                  <Text style={{ color: "#fff" }}>Editar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.botonEliminar}
                  onPress={() => confirmarEliminar(item)}
                >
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
  card: {
    backgroundColor: "#f9f9f9",
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: "#2e7d32",
  },
  botonEditar: {
    backgroundColor: "#1976d2",
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 4,
    marginRight: 8,
  },
  botonEliminar: {
    backgroundColor: "#d32f2f",
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 4,
  },
};