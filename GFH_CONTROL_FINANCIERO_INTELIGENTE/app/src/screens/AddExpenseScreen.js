// app/add-expense.js
import { useRouter } from "expo-router";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  query,
  setDoc,
  where,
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
/*import {
  enviarNotificacionInmediata,
  guardarEnHistorial,
} from "../../../services/notifications.js.bak";*/

export default function AddExpenseScreen() {
  const { user, hogarId } = useAuth();
  const router = useRouter();

  const [monto, setMonto] = useState("");
  const [fecha, setFecha] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [categoria, setCategoria] = useState("");
  const [responsable, setResponsable] = useState(null);
  const [loading, setLoading] = useState(false);
  const [miembros, setMiembros] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [cargandoMiembros, setCargandoMiembros] = useState(true);

  useEffect(() => {
    const cargarMiembros = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, "usuarios"));
        const lista = [];
        querySnapshot.forEach((docSnap) => {
          const data = docSnap.data();
          lista.push({ uid: docSnap.id, nombre: data.nombre });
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

  const guardarGasto = async () => {
    if (!validar()) return;
    if (!user) {
      Alert.alert("Error", "Usuario no autenticado");
      return;
    }

    setLoading(true);
    try {
      const gasto = {
        userId: user.uid,  // ← CLAVE
        monto: parseFloat(monto),
        fecha,
        descripcion: descripcion.trim(),
        categoria: categoria.trim(),
        responsableUid: responsable.uid,
        responsableNombre: responsable.nombre,
        creadoPor: user.uid,
        createdAt: new Date(),
        hogarId: hogarId,


      };

      await addDoc(collection(db, "gastos"), gasto);

      const balanceRef = doc(db, "balance", hogarId);
      await setDoc(
        balanceRef,
        {
          totalGastos: increment(parseFloat(monto)),
          totalIngresos: increment(0),
          totalDeudas: increment(0),
          totalObligaciones: increment(0),
        },
        { merge: true }
      );

      // Verificación de presupuesto (igual que tu código)
      const mesActual = new Date().toISOString().slice(0, 7);
      const presupuestoSnap = await getDoc(doc(db, "presupuestos", mesActual));
      if (presupuestoSnap.exists()) {
        const presupuesto = presupuestoSnap.data();
        const inicioMes = `${mesActual}-01`;
        const finMes = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).toISOString().slice(0, 10);
        const qGastosMes = query(
          collection(db, "gastos"),
          where("fecha", ">=", inicioMes),
          where("fecha", "<=", finMes)
        );
        const snapshot = await getDocs(qGastosMes);
        let total = 0;
        snapshot.forEach((doc) => (total += doc.data().monto));
        if (total > presupuesto.totalPresupuesto) {
          const titulo = "¡Presupuesto excedido!";
          const cuerpo = `Has gastado $${total} del presupuesto mensual de $${presupuesto.totalPresupuesto}.`;
         // await enviarNotificacionInmediata(titulo, cuerpo);
          //await guardarEnHistorial(titulo, cuerpo, "presupuesto_excedido", null);
        }
      }

      Alert.alert("Éxito", "Gasto registrado correctamente", [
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
      <Text style={styles.titulo}>Registrar Gasto</Text>

      <Text style={styles.label}>Monto ($ COP)</Text>
      <TextInput value={monto} onChangeText={setMonto} keyboardType="numeric" style={styles.input} placeholder="Ejemplo: 50000" />

      <Text style={styles.label}>Fecha (YYYY-MM-DD)</Text>
      <TextInput value={fecha} onChangeText={setFecha} style={styles.input} placeholder="2026-05-12" />

      <Text style={styles.label}>Descripción</Text>
      <TextInput value={descripcion} onChangeText={setDescripcion} style={styles.input} placeholder="Mercado, servicios, etc." />

      <Text style={styles.label}>Categoría</Text>
      <TextInput value={categoria} onChangeText={setCategoria} style={styles.input} placeholder="Alimentación, transporte, ocio..." />

      <Text style={styles.label}>Responsable del pago</Text>
      <TouchableOpacity style={styles.selector} onPress={() => setModalVisible(true)}>
        <Text style={{ color: responsable ? "#000" : "#888" }}>
          {responsable ? responsable.nombre : "Seleccionar miembro del hogar"}
        </Text>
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

      {loading ? <ActivityIndicator size="large" color="#0000ff" style={{ marginTop: 20 }} /> : <Button title="Guardar Gasto" onPress={guardarGasto} />}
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