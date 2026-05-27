import { collection, doc, onSnapshot, updateDoc } from "firebase/firestore";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { db } from "../../../services/firebase";

export default function NotificationHistoryScreen() {
  const [notificaciones, setNotificaciones] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = collection(db, "notificaciones");
    const unsub = onSnapshot(q, (snap) => {
      const lista = [];
      snap.forEach((d) => lista.push({ id: d.id, ...d.data() }));
      lista.sort((a, b) => b.createdAt?.seconds - a.createdAt?.seconds);
      setNotificaciones(lista);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const marcarLeida = async (id) => {
    await updateDoc(doc(db, "notificaciones", id), { leida: true });
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color="#0000ff" />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#fff", padding: 16 }}>
      <Text style={{ fontSize: 24, fontWeight: "bold", marginBottom: 16 }}>
        Historial de Notificaciones
      </Text>
      <FlatList
        data={notificaciones}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={{
              backgroundColor: item.leida ? "#f9f9f9" : "#e3f2fd",
              padding: 16,
              borderRadius: 8,
              marginBottom: 10,
              borderLeftWidth: 4,
              borderLeftColor:
                item.tipo === "presupuesto_excedido" ? "#c62828" : "#1976d2",
            }}
            onPress={() => marcarLeida(item.id)}
          >
            <Text style={{ fontWeight: "bold", fontSize: 16 }}>
              {item.titulo}
            </Text>
            <Text>{item.cuerpo}</Text>
            <Text style={{ color: "#888", marginTop: 4 }}>
              {item.createdAt?.toDate().toLocaleString()}
            </Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}
