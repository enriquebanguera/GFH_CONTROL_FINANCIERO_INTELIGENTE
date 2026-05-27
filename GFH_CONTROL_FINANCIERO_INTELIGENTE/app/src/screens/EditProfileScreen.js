import { useRouter } from "expo-router";
import { updatePassword, verifyBeforeUpdateEmail } from "firebase/auth";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Button, ScrollView, Text, TextInput, View, TouchableOpacity } from "react-native";
import { db } from "../../../services/firebase";
import { useAuth } from "../../../contexts/AuthContext";
import {  auth } from "../../../services/firebase"; // ← importa auth aquí
import { signOut } from "firebase/auth";

export default function EditProfileScreen() {
  
  const { user, loading: authLoading } = useAuth();
  const [nombre, setNombre] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();


  // Cargar datos del perfil
  useEffect(() => {
    if (!user) return;
    const cargarPerfil = async () => {
      try {
        setEmail(user.email);
        const docRef = doc(db, "usuarios", user.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setNombre(data.nombre || "");
        }
      } catch (error) {
        Alert.alert("Error", "No se pudo cargar el perfil");
      }
    };
    cargarPerfil();
  }, [user]);

  const validar = () => {
    if (!nombre.trim()) { Alert.alert("Error", "El nombre es obligatorio"); return false; }
    if (!email.trim() || !email.includes("@")) { Alert.alert("Error", "Ingresa un correo válido"); return false; }
    if (password.length > 0 && password.length < 6) { Alert.alert("Error", "La contraseña debe tener al menos 6 caracteres"); return false; }
    return true;
  };

  const guardarCambios = async () => {
    if (!validar() || !user) return;
    setLoading(true);
    try {
      // Actualizar solo nombre (la foto la dejamos sin cambios, o incluso podríamos no actualizarla)
      await updateDoc(doc(db, "usuarios", user.uid), { nombre: nombre.trim() });

      // Cambiar correo si es diferente
      if (email.trim() !== user.email) {
        try {
          await verifyBeforeUpdateEmail(user, email.trim());
          Alert.alert("Verificación enviada", "Confirma el enlace en tu nuevo correo.");
        } catch (error) {
          if (error.code === "auth/requires-recent-login") {
            Alert.alert("Reautenticación requerida", "Cierra sesión y vuelve a iniciar para cambiar el correo.");
            setLoading(false);
            return;
          }
          throw error;
        }
      }

      // Cambiar contraseña si se escribió
      if (password.trim().length > 0) {
        try {
          await updatePassword(user, password.trim());
        } catch (error) {
          if (error.code === "auth/requires-recent-login") {
            Alert.alert("Reautenticación requerida", "Cierra sesión y vuelve a iniciar para cambiar la contraseña.");
            setLoading(false);
            return;
          }
          throw error;
        }
      }

      Alert.alert("Éxito", "Perfil actualizado correctamente");
      setPassword("");
    } catch (error) {
      Alert.alert("Error", error.message);
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) return <ActivityIndicator size="large" color="#0000ff" />;

  return (
    <ScrollView contentContainerStyle={{ padding: 20 }} style={{ flex: 1, backgroundColor: "#fff" }}>
      <Text style={{ fontSize: 24, fontWeight: "bold", marginBottom: 20 }}>Editar Perfil</Text>

      <Text style={styles.label}>Nombre</Text>
      <TextInput value={nombre} onChangeText={setNombre} style={styles.input} />

      <Text style={styles.label}>Correo electrónico</Text>
      <TextInput value={email} onChangeText={setEmail} style={styles.input} keyboardType="email-address" autoCapitalize="none" />

      <Text style={styles.label}>Nueva contraseña (dejar en blanco para no cambiar)</Text>
      <TextInput value={password} onChangeText={setPassword} style={styles.input} secureTextEntry placeholder="Mínimo 6 caracteres" />

      {loading ? <ActivityIndicator size="large" color="#0000ff" /> : <Button title="Guardar cambios" onPress={guardarCambios} />}
      <TouchableOpacity
      style={{ backgroundColor: '#d32f2f', padding: 12, borderRadius: 8, marginTop: 20 }}
      onPress={async () => {
        await signOut(auth);
        router.replace('/(auth)/login');
      }}
>
  <Text style={{ color: '#fff', textAlign: 'center' }}>Cerrar Sesión</Text>
</TouchableOpacity>
    </ScrollView>
  );
}

const styles = {
  label: { fontSize: 16, marginBottom: 5, marginTop: 10 },
  input: { borderWidth: 1, borderColor: "#ccc", padding: 10, borderRadius: 5, marginBottom: 10 },
};