// app/config-budget.js
import { useRouter } from "expo-router";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Button,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { db } from "../../../services/firebase";
import { useAuth } from "../../../contexts/AuthContext";

export default function ConfigBudgetScreen() {
  const { user } = useAuth();
  const userId = user?.uid;
  const [totalPresupuesto, setTotalPresupuesto] = useState("");
  const [categorias, setCategorias] = useState([]);
  const [nuevaCat, setNuevaCat] = useState("");
  const [nuevoLimite, setNuevoLimite] = useState("");
  const [loading, setLoading] = useState(false);
  const [cargando, setCargando] = useState(true);
  const router = useRouter();

  const mesActual = new Date().toISOString().slice(0, 7);
  const docId = userId ? `${userId}_${mesActual}` : null;

  useEffect(() => {
    if (!userId) return;
    const cargarPresupuesto = async () => {
      try {
        const docRef = doc(db, "presupuestos", docId);
        const snap = await getDoc(docRef);
        if (snap.exists()) {
          const data = snap.data();
          setTotalPresupuesto(data.totalPresupuesto.toString());
          const cats = data.limites
            ? Object.entries(data.limites).map(([cat, limite]) => ({
                categoria: cat,
                limite: limite.toString(),
              }))
            : [];
          setCategorias(cats);
        }
      } catch (error) {
        Alert.alert("Error", "No se pudo cargar el presupuesto");
      } finally {
        setCargando(false);
      }
    };
    cargarPresupuesto();
  }, [userId, mesActual]);

  const agregarCategoria = () => {
    if (!nuevaCat.trim() || !nuevoLimite.trim()) {
      Alert.alert("Error", "Ingresa categoría y límite");
      return;
    }
    const limiteNum = parseFloat(nuevoLimite);
    if (isNaN(limiteNum) || limiteNum <= 0) {
      Alert.alert("Error", "Límite inválido");
      return;
    }
    if (categorias.find((c) => c.categoria === nuevaCat.trim())) {
      Alert.alert("Error", "Esa categoría ya existe");
      return;
    }
    setCategorias([
      ...categorias,
      { categoria: nuevaCat.trim(), limite: nuevoLimite },
    ]);
    setNuevaCat("");
    setNuevoLimite("");
  };

  const eliminarCategoria = (index) => {
    const nuevas = [...categorias];
    nuevas.splice(index, 1);
    setCategorias(nuevas);
  };

  const guardarPresupuesto = async () => {
    if (!userId) {
      Alert.alert("Error", "Usuario no autenticado");
      return;
    }
    const total = parseFloat(totalPresupuesto);
    if (isNaN(total) || total <= 0) {
      Alert.alert("Error", "Ingresa un presupuesto total válido");
      return;
    }
    const limites = {};
    categorias.forEach((c) => {
      limites[c.categoria] = parseFloat(c.limite);
    });

    setLoading(true);
    try {
      await setDoc(doc(db, "presupuestos", docId), {
        totalPresupuesto: total,
        limites,
        mes: mesActual,
        userId,
        actualizado: new Date(),
      });
      Alert.alert("Éxito", "Presupuesto guardado", [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (error) {
      Alert.alert("Error", error.message);
    } finally {
      setLoading(false);
    }
  };

  if (cargando || !userId) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color="#0000ff" />
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={{ padding: 20 }}
      style={{ flex: 1, backgroundColor: "#fff" }}
    >
      <Text style={{ fontSize: 24, fontWeight: "bold", marginBottom: 20 }}>
        Configurar Presupuesto ({mesActual})
      </Text>

      <Text style={styles.label}>Presupuesto Total Mensual ($ COP)</Text>
      <TextInput
        value={totalPresupuesto}
        onChangeText={setTotalPresupuesto}
        keyboardType="numeric"
        style={styles.input}
        placeholder="Ej: 3000000"
      />

      <Text
        style={{
          fontSize: 18,
          fontWeight: "bold",
          marginTop: 20,
          marginBottom: 10,
        }}
      >
        Límites por Categoría
      </Text>

      {categorias.map((cat, index) => (
        <View
          key={index}
          style={{
            flexDirection: "row",
            alignItems: "center",
            marginBottom: 8,
          }}
        >
          <Text style={{ flex: 2 }}>{cat.categoria}:</Text>
          <Text style={{ flex: 1 }}>$ {cat.limite}</Text>
          <TouchableOpacity
            onPress={() => eliminarCategoria(index)}
            style={{ marginLeft: 10 }}
          >
            <Text style={{ color: "red" }}>X</Text>
          </TouchableOpacity>
        </View>
      ))}

      <View
        style={{ flexDirection: "row", marginTop: 10, alignItems: "center" }}
      >
        <TextInput
          placeholder="Categoría"
          value={nuevaCat}
          onChangeText={setNuevaCat}
          style={[styles.input, { flex: 2, marginRight: 8, marginBottom: 0 }]}
        />
        <TextInput
          placeholder="Límite"
          value={nuevoLimite}
          onChangeText={setNuevoLimite}
          keyboardType="numeric"
          style={[styles.input, { flex: 1, marginRight: 8, marginBottom: 0 }]}
        />
        <Button title="+" onPress={agregarCategoria} />
      </View>

      {loading ? (
        <ActivityIndicator
          size="large"
          color="#0000ff"
          style={{ marginTop: 20 }}
        />
      ) : (
        <View style={{ marginTop: 30 }}>
          <Button title="Guardar Presupuesto" onPress={guardarPresupuesto} />
        </View>
      )}
    </ScrollView>
  );
}

const styles = {
  label: { fontSize: 16, marginBottom: 5 },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    padding: 10,
    borderRadius: 5,
    marginBottom: 10,
  },
};