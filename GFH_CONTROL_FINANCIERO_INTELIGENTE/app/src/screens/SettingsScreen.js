import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Button,
    ScrollView,
    Switch,
    Text,
    TextInput,
    View,
} from "react-native";
import {
    guardarConfigRecordatorios,
    obtenerConfigRecordatorios,
} from "../../../services/reminderConfig";

export default function SettingsScreen() {
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const cargar = async () => {
      try {
        const cfg = await obtenerConfigRecordatorios();
        setConfig(cfg);
      } catch (error) {
        Alert.alert("Error", "No se pudo cargar la configuración");
      } finally {
        setLoading(false);
      }
    };
    cargar();
  }, []);

  const actualizar = (campo, valor) => {
    setConfig((prev) => ({ ...prev, [campo]: valor }));
  };

  const guardar = async () => {
    try {
      await guardarConfigRecordatorios(config);
      Alert.alert("Éxito", "Configuración guardada", [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (error) {
      Alert.alert("Error", error.message);
    }
  };

  if (loading) {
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
        Configurar Recordatorios
      </Text>

      <Text style={{ fontSize: 18, fontWeight: "bold", marginTop: 10 }}>
        Obligaciones fijas
      </Text>
      <View
        style={{ flexDirection: "row", alignItems: "center", marginBottom: 10 }}
      >
        <Text>Activar recordatorios</Text>
        <Switch
          value={config.obligacionesActivo}
          onValueChange={(val) => actualizar("obligacionesActivo", val)}
          style={{ marginLeft: 10 }}
        />
      </View>
      <Text>Días de anticipación:</Text>
      <TextInput
        value={config.diasAnticipacionObligaciones?.toString()}
        onChangeText={(t) =>
          actualizar("diasAnticipacionObligaciones", parseInt(t) || 0)
        }
        keyboardType="numeric"
        style={styles.input}
        placeholder="2"
      />

      <Text style={{ fontSize: 18, fontWeight: "bold", marginTop: 20 }}>
        Deudas
      </Text>
      <View
        style={{ flexDirection: "row", alignItems: "center", marginBottom: 10 }}
      >
        <Text>Activar recordatorios</Text>
        <Switch
          value={config.deudasActivo}
          onValueChange={(val) => actualizar("deudasActivo", val)}
          style={{ marginLeft: 10 }}
        />
      </View>
      <Text>Días de anticipación:</Text>
      <TextInput
        value={config.diasAnticipacionDeudas?.toString()}
        onChangeText={(t) =>
          actualizar("diasAnticipacionDeudas", parseInt(t) || 0)
        }
        keyboardType="numeric"
        style={styles.input}
        placeholder="2"
      />

      <View style={{ marginTop: 30 }}>
        <Button title="Guardar configuración" onPress={guardar} />
      </View>
    </ScrollView>
  );
}

const styles = {
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    padding: 8,
    borderRadius: 4,
    marginBottom: 10,
    width: 60,
  },
};
