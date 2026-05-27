import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Button,
  Text,
  TextInput,
  View,
} from "react-native";
import { crearHogar } from "../../../services/household";
import { useAuth } from "../../../contexts/AuthContext";

export default function CreateHouseholdScreen() {
  const { user } = useAuth();
  const [nombre, setNombre] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleCrear = async () => {
    if (!user) {
      Alert.alert("Error", "Debes iniciar sesión");
      return;
    }
    if (!nombre.trim()) {
      Alert.alert("Error", "El nombre del hogar es obligatorio");
      return;
    }
    setLoading(true);
    try {
      // El servicio crearHogar original solo recibe el nombre, no necesita uid/email
      await crearHogar(nombre.trim());
      Alert.alert("Éxito", "Hogar creado correctamente", [
        { text: "OK", onPress: () => router.replace("/(tabs)") },
      ]);
    } catch (error) {
      Alert.alert("Error", error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: "#fff",
        padding: 20,
        justifyContent: "center",
      }}
    >
      <Text style={{ fontSize: 24, fontWeight: "bold", marginBottom: 20 }}>
        Crear Hogar
      </Text>
      <Text style={{ marginBottom: 10 }}>
        Parece que no perteneces a ningún hogar. Crea uno para comenzar.
      </Text>
      <TextInput
        placeholder="Nombre del hogar (ej. Familia Pérez)"
        value={nombre}
        onChangeText={setNombre}
        style={{
          borderWidth: 1,
          borderColor: "#ccc",
          padding: 10,
          borderRadius: 5,
          marginBottom: 20,
        }}
      />
      {loading ? (
        <ActivityIndicator size="large" color="#0000ff" />
      ) : (
        <Button title="Crear Hogar" onPress={handleCrear} />
      )}
    </View>
  );
}