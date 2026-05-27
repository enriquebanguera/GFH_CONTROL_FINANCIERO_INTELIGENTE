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
import { unirseAHogar } from "../../../services/household";
import { useAuth } from "../../../contexts/AuthContext";

export default function JoinHouseholdScreen() {
  const { user } = useAuth();
  const [codigo, setCodigo] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleUnirse = async () => {
    if (!user) {
      Alert.alert("Error", "Debes iniciar sesión");
      return;
    }
    if (!codigo.trim()) {
      Alert.alert("Error", "Ingresa el código de invitación");
      return;
    }
    setLoading(true);
    try {
      // unirseAHogar original solo espera el código
      await unirseAHogar(codigo.trim().toUpperCase());
      Alert.alert("Éxito", "Te has unido al hogar correctamente", [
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
        Unirse a un Hogar
      </Text>
      <Text style={{ marginBottom: 10 }}>
        Ingresa el código de invitación que te compartió el administrador.
      </Text>
      <TextInput
        placeholder="Código (ej. A1B2C3)"
        value={codigo}
        onChangeText={setCodigo}
        autoCapitalize="characters"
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
        <Button title="Unirse" onPress={handleUnirse} />
      )}
    </View>
  );
}