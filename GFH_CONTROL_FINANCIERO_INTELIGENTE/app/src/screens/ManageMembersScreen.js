import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Button,
  FlatList,
  Modal,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useAuth } from "../../../contexts/AuthContext";
import {
  cambiarRolMiembro,
  eliminarMiembro,
  invitarUsuario,
  obtenerHogar,
} from "../../../services/household";

export default function ManageMembersScreen() {
  const { user } = useAuth();
  const [hogar, setHogar] = useState(null);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [emailInvitado, setEmailInvitado] = useState("");
  const [rolInvitado, setRolInvitado] = useState("miembro");
  const [codigoGenerado, setCodigoGenerado] = useState("");

  const cargarHogar = async () => {
    if (!user) return;
    try {
      const h = await obtenerHogar(); // ← sin argumento (usa auth.currentUser internamente)
      setHogar(h);
    } catch (error) {
      Alert.alert("Error", error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarHogar();
  }, [user]);

  const handleInvitar = async () => {
    if (!emailInvitado.trim()) {
      Alert.alert("Error", "Ingresa un correo electrónico");
      return;
    }
    try {
      const codigo = await invitarUsuario(emailInvitado.trim(), rolInvitado); // ← solo 2 args
      setCodigoGenerado(codigo);
      Alert.alert(
        "Invitación creada",
        `Comparte este código con el invitado: ${codigo}`,
      );
      setEmailInvitado("");
    } catch (error) {
      Alert.alert("Error", error.message);
    }
  };

  const handleCambiarRol = (uidMiembro, nuevoRol) => {
    Alert.alert("Confirmar", `¿Cambiar rol a ${nuevoRol}?`, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Sí",
        onPress: async () => {
          try {
            await cambiarRolMiembro(uidMiembro, nuevoRol); // ← solo 2 args
            Alert.alert("Éxito", "Rol actualizado");
            cargarHogar();
          } catch (error) {
            Alert.alert("Error", error.message);
          }
        },
      },
    ]);
  };

  const handleEliminar = (uidMiembro) => {
    Alert.alert("Confirmar", "¿Eliminar a este miembro del hogar?", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Eliminar",
        style: "destructive",
        onPress: async () => {
          try {
            await eliminarMiembro(uidMiembro); // ← solo 1 arg
            Alert.alert("Éxito", "Miembro eliminado");
            cargarHogar();
          } catch (error) {
            Alert.alert("Error", error.message);
          }
        },
      },
    ]);
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color="#0000ff" />
      </View>
    );
  }

  if (!hogar) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", padding: 20 }}>
        <Text>No perteneces a ningún hogar.</Text>
      </View>
    );
  }

  const esAdmin = hogar.miembros?.find((m) => m.uid === user?.uid)?.rol === "administrador";

  return (
    <View style={{ flex: 1, backgroundColor: "#fff", padding: 16 }}>
      <Text style={{ fontSize: 24, fontWeight: "bold", marginBottom: 10 }}>
        {hogar.nombre}
      </Text>
      <Text style={{ marginBottom: 20 }}>Miembros del hogar</Text>

      <FlatList
        data={hogar.miembros}
        keyExtractor={(item) => item.uid}
        renderItem={({ item }) => (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              marginBottom: 12,
              backgroundColor: "#f9f9f9",
              padding: 12,
              borderRadius: 8,
            }}
          >
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: "bold" }}>{item.nombre || item.email}</Text>
              <Text>{item.email}</Text>
              <Text>Rol: {item.rol}</Text>
            </View>
            {esAdmin && item.uid !== user?.uid && (
              <View style={{ flexDirection: "row" }}>
                <TouchableOpacity
                  style={{
                    backgroundColor: "#1976d2",
                    padding: 8,
                    borderRadius: 4,
                    marginRight: 8,
                  }}
                  onPress={() =>
                    handleCambiarRol(
                      item.uid,
                      item.rol === "administrador" ? "miembro" : "administrador"
                    )
                  }
                >
                  <Text style={{ color: "#fff" }}>
                    {item.rol === "administrador" ? "Quitar admin" : "Hacer admin"}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={{
                    backgroundColor: "#d32f2f",
                    padding: 8,
                    borderRadius: 4,
                  }}
                  onPress={() => handleEliminar(item.uid)}
                >
                  <Text style={{ color: "#fff" }}>Eliminar</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
      />

      {esAdmin && (
        <TouchableOpacity
          style={{
            backgroundColor: "#388e3c",
            padding: 12,
            borderRadius: 8,
            marginTop: 20,
          }}
          onPress={() => setModalVisible(true)}
        >
          <Text style={{ color: "#fff", textAlign: "center", fontWeight: "bold" }}>
            Invitar nuevo miembro
          </Text>
        </TouchableOpacity>
      )}

      {/* Modal de invitación */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.5)",
            justifyContent: "center",
            padding: 20,
          }}
        >
          <View style={{ backgroundColor: "#fff", padding: 20, borderRadius: 10 }}>
            <Text style={{ fontSize: 20, fontWeight: "bold", marginBottom: 10 }}>
              Invitar miembro
            </Text>
            <TextInput
              placeholder="Correo electrónico"
              value={emailInvitado}
              onChangeText={setEmailInvitado}
              style={{
                borderWidth: 1,
                borderColor: "#ccc",
                padding: 10,
                borderRadius: 5,
                marginBottom: 10,
              }}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <Text style={{ marginBottom: 5 }}>Rol:</Text>
            <View style={{ flexDirection: "row", marginBottom: 10 }}>
              <TouchableOpacity
                style={{
                  padding: 8,
                  backgroundColor: rolInvitado === "miembro" ? "#1976d2" : "#eee",
                  borderRadius: 4,
                  marginRight: 10,
                }}
                onPress={() => setRolInvitado("miembro")}
              >
                <Text style={{ color: rolInvitado === "miembro" ? "#fff" : "#000" }}>
                  Miembro
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={{
                  padding: 8,
                  backgroundColor: rolInvitado === "administrador" ? "#1976d2" : "#eee",
                  borderRadius: 4,
                }}
                onPress={() => setRolInvitado("administrador")}
              >
                <Text style={{ color: rolInvitado === "administrador" ? "#fff" : "#000" }}>
                  Administrador
                </Text>
              </TouchableOpacity>
            </View>
            <Button title="Generar código de invitación" onPress={handleInvitar} />
            {codigoGenerado ? (
              <View
                style={{
                  marginTop: 10,
                  padding: 10,
                  backgroundColor: "#e8f5e9",
                  borderRadius: 4,
                }}
              >
                <Text style={{ fontWeight: "bold" }}>Código: {codigoGenerado}</Text>
                <Text>Comparte este código con {emailInvitado || "el invitado"}</Text>
              </View>
            ) : null}
            <View style={{ marginTop: 10 }}>
              <Button title="Cerrar" onPress={() => setModalVisible(false)} color="#888" />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}