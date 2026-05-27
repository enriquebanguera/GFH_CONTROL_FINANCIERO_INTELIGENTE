// src/screens/MoreScreen.js
import { useRouter } from "expo-router";
import { signOut } from "firebase/auth";
import { StyleSheet, Text, TouchableOpacity, View, Alert } from "react-native"; // ← Agregado Alert
import { auth } from "../../../services/firebase";
import { useAuth } from "../../../contexts/AuthContext";

export default function MoreScreen() {
  const { user } = useAuth();
  const router = useRouter();

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.replace("/(auth)/login");
    } catch (error) {
      Alert.alert("Error", "No se pudo cerrar la sesión");
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.button}
        onPress={() => router.push("/settings")}
      >
        <Text style={styles.text}>Configurar Recordatorios</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={styles.button}
        onPress={() => router.push("/config-budget")}
      >
        <Text style={styles.text}>Configurar Presupuesto</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={styles.button}
        onPress={() => router.push("/manage-members")}
      >
        <Text style={styles.text}>Miembros del Hogar</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={styles.button}
        onPress={() => router.push("/notification-history")}
      >
        <Text style={styles.text}>Historial de Notificaciones</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.button, { backgroundColor: "#d32f2f" }]}
        onPress={handleLogout}
      >
        <Text style={styles.text}>Cerrar Sesión</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff", padding: 20 },
  button: {
    backgroundColor: "#1976d2",
    padding: 15,
    borderRadius: 8,
    marginBottom: 15,
  },
  text: {
    color: "#fff",
    textAlign: "center",
    fontSize: 16,
  },
});