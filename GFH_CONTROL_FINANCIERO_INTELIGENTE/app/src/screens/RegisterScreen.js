import { useRouter } from "expo-router";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Button,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { auth, db } from "../../../services/firebase";

export default function RegisterScreen() {
  const [nombre, setNombre] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fechaNacimiento, setFechaNacimiento] = useState("");
  const [aceptaTerminos, setAceptaTerminos] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const validarFecha = (fecha) => {
    // Formato simple DD/MM/AAAA
    const regex = /^\d{2}\/\d{2}\/\d{4}$/;
    if (!regex.test(fecha)) return false;
    const [dia, mes, anio] = fecha.split("/");
    const date = new Date(`${anio}-${mes}-${dia}`);
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    return !isNaN(date.getTime()) && date <= hoy;
  };

  const registrarUsuario = async () => {
    if (!nombre || !email || !password || !fechaNacimiento) {
      Alert.alert("Error", "Todos los campos son obligatorios");
      return;
    }
    if (password.length < 6) {
      Alert.alert("Error", "La contraseña debe tener al menos 6 caracteres");
      return;
    }
    if (!validarFecha(fechaNacimiento)) {
      Alert.alert(
        "Error",
        "La fecha de nacimiento no es válida o es futura. Usa formato DD/MM/AAAA",
      );
      return;
    }
    if (!aceptaTerminos) {
      Alert.alert("Error", "Debes aceptar los términos y condiciones");
      return;
    }

    setLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email,
        password,
      );
      const user = userCredential.user;

      await setDoc(doc(db, "usuarios", user.uid), {
        nombre,
        email: user.email,
        fechaNacimiento,
        aceptoTerminos: true, // guardamos la confirmación
        rol: "miembro",
        createdAt: new Date(),
        foto: "", // campo para la foto, inicial vacío
      });

      Alert.alert("Éxito", "Usuario registrado correctamente", [
        { text: "OK", onPress: () => router.replace("/") },
      ]);
    } catch (error) {
      let mensaje = "Error al registrarse";
      if (error.code === "auth/email-already-in-use") {
        mensaje = "Este correo ya está registrado";
      }
      Alert.alert("Error", mensaje);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#fff", padding: 20 }}>
      <Text style={{ fontSize: 24, marginBottom: 20 }}>Registro</Text>

      <TextInput
        placeholder="Nombre"
        value={nombre}
        onChangeText={setNombre}
        style={inputStyle}
      />
      <TextInput
        placeholder="Correo electrónico"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        style={inputStyle}
      />
      <TextInput
        placeholder="Contraseña (mín. 6 caracteres)"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
        style={inputStyle}
      />
      <TextInput
        placeholder="Fecha de nacimiento (DD/MM/AAAA)"
        value={fechaNacimiento}
        onChangeText={setFechaNacimiento}
        style={inputStyle}
        keyboardType="numeric"
      />

      {/* Checkbox de términos */}
      <View
        style={{ flexDirection: "row", alignItems: "center", marginBottom: 20 }}
      >
        <Switch value={aceptaTerminos} onValueChange={setAceptaTerminos} />
        <Text style={{ marginLeft: 8, flex: 1 }}>
          Acepto los términos y condiciones
        </Text>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#0000ff" />
      ) : (
        <Button title="Registrarse" onPress={registrarUsuario} />
      )}

      <TouchableOpacity style={{ marginTop: 15 }} onPress={() => router.back()}>
        {" "}
        {/*router.replace("/login"). por si lo llego a necesitar*/}
        <Text style={{ color: "blue", textAlign: "center" }}>
          ¿Ya tienes cuenta? Inicia sesión
        </Text>
      </TouchableOpacity>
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
