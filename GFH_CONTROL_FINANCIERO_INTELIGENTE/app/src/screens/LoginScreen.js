import { useRouter } from "expo-router";
import { signInWithEmailAndPassword } from "firebase/auth";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Button,
  Text,
  TextInput,
  View,
  TouchableOpacity,
} from "react-native";
import { auth } from "../../../services/firebase";

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const iniciarSesion = async () => {
    if (!email || !password) {
      Alert.alert("Error", "Todos los campos son obligatorios");
      return;
    }

    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      // El _layout.tsx raíz se encargará de redirigir a (tabs) o (onboarding)
    } catch (error) {
      let mensaje = "Error al iniciar sesión";
      if (error.code === "auth/invalid-credential") {
        mensaje = "Correo o contraseña incorrectos";
      } else if (error.code === "auth/invalid-email") {
        mensaje = "El formato del correo no es válido";
      } else {
        mensaje = error.message;
      }
      Alert.alert("Error", mensaje);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#fff", padding: 20 }}>
      <Text style={{ fontSize: 24, marginBottom: 20 }}>Iniciar Sesión</Text>

      <TextInput
        placeholder="Correo electrónico"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        style={inputStyle}
      />

      <TextInput
        placeholder="Contraseña"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
        style={inputStyle}
      />

      {loading ? (
        <ActivityIndicator size="large" color="#0000ff" />
      ) : (
        <Button title="Ingresar" onPress={iniciarSesion} />
      )}

      <Text style={{ marginTop: 15, textAlign: "center" }}>
        ¿No tienes cuenta?{" "}
        <Text
          style={{ color: "blue" }}
          onPress={() => router.push("/(auth)/register")}
        >
          Regístrate
        </Text>
      </Text>
    </View>
  );
}

const inputStyle = {
  borderWidth: 1,
  borderColor: "#ccc",
  padding: 10,
  marginBottom: 10,
  borderRadius: 5,
};