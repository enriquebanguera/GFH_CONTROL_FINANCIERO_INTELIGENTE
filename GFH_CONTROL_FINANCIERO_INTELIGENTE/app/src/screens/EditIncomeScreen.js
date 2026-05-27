// app/edit-income.js
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  collection,
  doc,
  getDocs,
  increment,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Button,
  FlatList,
  Modal,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { db } from "../../../services/firebase";
import { useAuth } from "../../../contexts/AuthContext";

export default function EditIncomeScreen() {
  const { user } = useAuth();
  const params = useLocalSearchParams();
  const router = useRouter();
  const ingresoId = params.id;

  const [monto, setMonto] = useState(params.monto || "");
  const [fecha, setFecha] = useState(params.fecha || "");
  const [descripcion, setDescripcion] = useState(params.descripcion || "");
  const [categoria, setCategoria] = useState(params.categoria || "");
  const [responsable, setResponsable] = useState(
    params.responsableUid ? { uid: params.responsableUid, nombre: params.responsableNombre } : null
  );
  const [loading, setLoading] = useState(false);
  const [miembros, setMiembros] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [cargandoMiembros, setCargandoMiembros] = useState(true);
  const montoOriginal = parseFloat(params.monto) || 0;

  useEffect(() => {
    const cargarMiembros = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, "usuarios"));
        const lista = [];
        querySnapshot.forEach((docSnap) => {
          lista.push({ uid: docSnap.id, nombre: docSnap.data().nombre });
        });
        setMiembros(lista);
      } catch (error) {
        Alert.alert("Error", "No se pudieron cargar los miembros");
      } finally {
        setCargandoMiembros(false);
      }
    };
    cargarMiembros();
  }, []);

  const validar = () => {
    const montoNum = parseFloat(monto);
    if (!monto || isNaN(montoNum) || montoNum <= 0) {
      Alert.alert("Error", "Ingresa un monto válido (positivo)");
      return false;
    }
    if (!fecha) {
      Alert.alert("Error", "La fecha es obligatoria");
      return false;
    }
    if (!categoria.trim()) {
      Alert.alert("Error", "La categoría es obligatoria");
      return false;
    }
    if (!responsable) {
      Alert.alert("Error", "Selecciona un responsable");
      return false;
    }
    return true;
  };

  const guardarCambios = async () => {
    if (!validar()) return;
    if (!user) return;
    setLoading(true);
    try {
      const nuevoMonto = parseFloat(monto);
      const diferencia = nuevoMonto - montoOriginal;

      await updateDoc(doc(db, "ingresos", ingresoId), {
        monto: nuevoMonto,
        fecha,
        descripcion: descripcion.trim(),
        categoria: categoria.trim(),
        responsableUid: responsable.uid,
        responsableNombre: responsable.nombre,
      });

      if (diferencia !== 0) {
        const balanceRef = doc(db, "balance", "total");
        await setDoc(balanceRef, { totalIngresos: increment(diferencia) }, { merge: true });
      }

      Alert.alert("Éxito", "Ingreso actualizado correctamente", [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (error) {
      Alert.alert("Error", error.message);
    } finally {
      setLoading(false);
    }
  };

  if (cargandoMiembros) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color="#0000ff" />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 20 }} style={{ flex: 1, backgroundColor: "#fff" }}>
      <Text style={styles.titulo}>Editar Ingreso</Text>

      <Text style={styles.label}>Monto ($ COP)</Text>
      <TextInput value={monto} onChangeText={setMonto} keyboardType="numeric" style={styles.input} />

      <Text style={styles.label}>Fecha (YYYY-MM-DD)</Text>
      <TextInput value={fecha} onChangeText={setFecha} style={styles.input} />

      <Text style={styles.label}>Descripción</Text>
      <TextInput value={descripcion} onChangeText={setDescripcion} style={styles.input} />

      <Text style={styles.label}>Categoría</Text>
      <TextInput value={categoria} onChangeText={setCategoria} style={styles.input} />

      <Text style={styles.label}>Responsable</Text>
      <TouchableOpacity style={styles.selector} onPress={() => setModalVisible(true)}>
        <Text>{responsable ? responsable.nombre : "Seleccionar miembro del hogar"}</Text>
      </TouchableOpacity>

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={{ fontSize: 18, marginBottom: 10 }}>Elige un responsable</Text>
            <FlatList
              data={miembros}
              keyExtractor={(item) => item.uid}
              renderItem={({ item }) => (
                <TouchableOpacity style={styles.miembroItem} onPress={() => { setResponsable(item); setModalVisible(false); }}>
                  <Text>{item.nombre}</Text>
                </TouchableOpacity>
              )}
            />
            <Button title="Cancelar" onPress={() => setModalVisible(false)} />
          </View>
        </View>
      </Modal>

      {loading ? <ActivityIndicator size="large" color="#0000ff" style={{ marginTop: 20 }} /> : <Button title="Guardar Cambios" onPress={guardarCambios} />}
    </ScrollView>
  );
}

const styles = {
  titulo: { fontSize: 24, fontWeight: "bold", marginBottom: 20 },
  label: { fontSize: 16, marginTop: 10, marginBottom: 5 },
  input: { borderWidth: 1, borderColor: "#ccc", padding: 10, borderRadius: 5, marginBottom: 10 },
  selector: { borderWidth: 1, borderColor: "#ccc", padding: 12, borderRadius: 5, marginBottom: 10, justifyContent: "center" },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", padding: 20 },
  modalContent: { backgroundColor: "#fff", borderRadius: 10, padding: 20, maxHeight: "60%" },
  miembroItem: { padding: 15, borderBottomWidth: 1, borderBottomColor: "#eee" },
};