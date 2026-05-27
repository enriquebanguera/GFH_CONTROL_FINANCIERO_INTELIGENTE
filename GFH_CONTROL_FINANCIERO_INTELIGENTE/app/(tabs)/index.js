// app/(tabs)/index.js

import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  where,
} from "firebase/firestore";
import { useEffect, useState } from "react";
import { TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { db } from "../../services/firebase";
import { useAuth } from "../../contexts/AuthContext";


export default function DashboardScreen() {

    const router = useRouter();

  
  const { user, hogarId } = useAuth();
  const userId = user?.uid;
  const [balance, setBalance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [presupuesto, setPresupuesto] = useState(null);
  const [gastosMes, setGastosMes] = useState([]);
  const mesActual = new Date().toISOString().slice(0, 7); // YYYY-MM

  // Cargar presupuesto del mes (por usuario)
  useEffect(() => {
    if (!userId) return;
    const docId = `${userId}_${mesActual}`;
    const cargarPresupuesto = async () => {
      try {
        const snap = await getDoc(doc(db, "presupuestos", docId));
        if (snap.exists()) setPresupuesto(snap.data());
        else setPresupuesto(null);
      } catch (error) {
        console.error(error);
      }
    };
    cargarPresupuesto();
  }, [mesActual, userId]);

  // Listener de gastos del mes actual (solo del usuario logueado)
  useEffect(() => {
    if (!userId) return;
    const inicioMes = `${mesActual}-01`;
    const finMes = new Date(
      new Date().getFullYear(),
      new Date().getMonth() + 1,
      0,
    )
      .toISOString()
      .slice(0, 10);
    const q = query(
      collection(db, "gastos"),
      where("userId", "==", userId),
      where("fecha", ">=", inicioMes),
      where("fecha", "<=", finMes),
    );
    const unsub = onSnapshot(q, (snap) => {
      const lista = [];
      snap.forEach((doc) => lista.push(doc.data()));
      setGastosMes(lista);
    });
    return () => unsub();
  }, [mesActual, userId]);

  // Listener al balance (puede ser global o por usuario; aquí lo dejamos global "total")
  useEffect(() => {
    const unsubscribe = onSnapshot(
      doc(db, "balance", "total"),
      (docSnap) => {
        if (docSnap.exists()) {
          setBalance(docSnap.data());
        } else {
          setBalance({
            totalIngresos: 0,
            totalGastos: 0,
            totalDeudas: 0,
            totalObligaciones: 0,
          });
        }
        setLoading(false);
      },
      (error) => {
        console.error("Error al escuchar balance:", error);
        setLoading(false);
      },
    );
    return () => unsubscribe();
  }, []);

  if (loading || !userId) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#0000ff" />
      </View>
    );
  }

  const totalGastadoMes = gastosMes.reduce((sum, g) => sum + g.monto, 0);
  const porcentajePresupuesto = presupuesto
    ? Math.min(
        100,
        Math.round((totalGastadoMes / presupuesto.totalPresupuesto) * 100),
      )
    : 0;
  const excedido =
    presupuesto && totalGastadoMes > presupuesto.totalPresupuesto;
  const {
    totalIngresos = 0,
    totalGastos = 0,
    totalDeudas = 0,
    totalObligaciones = 0,
  } = balance || {};
  const saldoDisponible =
    totalIngresos - totalGastos - totalDeudas - totalObligaciones;
  const formatearCOP = (valor) =>
    `$ ${valor.toLocaleString("es-CO", { minimumFractionDigits: 0 })}`;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.titulo}>Balance Financiero</Text>
      <View style={styles.card}>
        <Text style={styles.label}>💰 Total Ingresos</Text>
        <Text style={styles.valorPositivo}>{formatearCOP(totalIngresos)}</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.label}>🧾 Total Gastos</Text>
        <Text style={styles.valorNegativo}>{formatearCOP(totalGastos)}</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.label}>🏦 Deudas Pendientes</Text>
        <Text style={styles.valorInfo}>{formatearCOP(totalDeudas)}</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.label}>📋 Obligaciones</Text>
        <Text style={styles.valorInfo}>{formatearCOP(totalObligaciones)}</Text>
      </View>
      <View style={[styles.card, styles.saldoCard]}>
        <Text style={styles.label}>💵 Saldo Disponible</Text>
        <Text
          style={[
            styles.saldoValor,
            { color: saldoDisponible >= 0 ? "#2e7d32" : "#c62828" },
          ]}
        >
          {formatearCOP(saldoDisponible)}
        </Text>
      </View>
      {presupuesto && (
        <View
          style={[
            styles.card,
            { backgroundColor: excedido ? "#ffebee" : "#e8f5e9" },
          ]}
        >
          <Text style={styles.label}>📊 Presupuesto {mesActual}</Text>
          <Text>
            Presupuesto total: ${presupuesto.totalPresupuesto.toLocaleString()}
          </Text>
          <Text>
            Gastado este mes: ${totalGastadoMes.toLocaleString()} (
            {porcentajePresupuesto}%)
          </Text>
          {excedido && (
            <Text
              style={{ color: "#c62828", fontWeight: "bold", marginTop: 4 }}
            >
              ¡Presupuesto excedido!
            </Text>
          )}
          <View
            style={{
              height: 10,
              backgroundColor: "#ddd",
              borderRadius: 5,
              marginTop: 8,
            }}
          >
            <View
              style={{
                width: `${porcentajePresupuesto}%`,
                height: "100%",
                backgroundColor:
                  porcentajePresupuesto > 90
                    ? "#d32f2f"
                    : porcentajePresupuesto > 70
                    ? "#fbc02d"
                    : "#388e3c",
                borderRadius: 5,
              }}
            />
          </View>
          {presupuesto.limites &&
            Object.keys(presupuesto.limites).length > 0 && (
              <View style={{ marginTop: 10 }}>
                <Text style={{ fontWeight: "bold" }}>
                  Límites por categoría:
                </Text>
                {Object.entries(presupuesto.limites).map(([cat, limite]) => {
                  const gastoCat = gastosMes
                    .filter((g) => g.categoria === cat)
                    .reduce((s, g) => s + g.monto, 0);
                  const excedeCat = gastoCat > limite;
                  return (
                    <View key={cat} style={{ marginTop: 4 }}>
                      <Text>
                        {cat}: ${gastoCat.toLocaleString()} / $
                        {limite.toLocaleString()}
                        {excedeCat && (
                          <Text style={{ color: "#c62828" }}> ⚠️</Text>
                        )}
                      </Text>
                    </View>
                  );
                })}
              </View>
            )}
        </View>
      )}
      <Text style={styles.actualizacion}>
        Se actualiza automáticamente al registrar movimientos
      </Text>


      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 20 }}>
  <TouchableOpacity style={styles.botonAccion} onPress={() => router.push('/add-expense')}>
    <Text style={styles.botonTexto}>➕ Gasto</Text>
  </TouchableOpacity>
  <TouchableOpacity style={styles.botonAccion} onPress={() => router.push('/add-income')}>
    <Text style={styles.botonTexto}>💰 Ingreso</Text>
  </TouchableOpacity>
  <TouchableOpacity style={styles.botonAccion} onPress={() => router.push('/add-debt')}>
    <Text style={styles.botonTexto}>📉 Deuda</Text>
  </TouchableOpacity>
  <TouchableOpacity style={styles.botonAccion} onPress={() => router.push('/add-obligation')}>
    <Text style={styles.botonTexto}>📅 Obligación</Text>
  </TouchableOpacity>
  <TouchableOpacity style={styles.botonAccion} onPress={() => router.push('/config-budget')}>
    <Text style={styles.botonTexto}>🎯 Presupuesto</Text>
  </TouchableOpacity>
  <TouchableOpacity style={styles.botonAccion} onPress={() => router.push('/profile')}>
    <Text style={styles.botonTexto}>👤 Perfil</Text>
  </TouchableOpacity>
</View>
    </ScrollView>
  );

}

const styles = StyleSheet.create({
  botonAccion: {
  backgroundColor: '#1976d2',
  paddingVertical: 12,
  paddingHorizontal: 8,
  borderRadius: 8,
  marginBottom: 12,
  width: '48%',
  alignItems: 'center',
},
botonTexto: {
  color: '#fff',
  fontWeight: 'bold',
},
  container: { padding: 20, backgroundColor: "#fff", flexGrow: 1 },
  centered: { flex: 1, justifyContent: "center", alignItems: "center" },
  titulo: { fontSize: 24, fontWeight: "bold", marginBottom: 20, textAlign: "center" },
  card: { backgroundColor: "#f5f5f5", padding: 16, borderRadius: 10, marginBottom: 12 },
  label: { fontSize: 16, marginBottom: 4 },
  valorPositivo: { fontSize: 22, fontWeight: "bold", color: "#2e7d32" },
  valorNegativo: { fontSize: 22, fontWeight: "bold", color: "#c62828" },
  valorInfo: { fontSize: 22, fontWeight: "bold", color: "#1565c0" },
  saldoCard: { backgroundColor: "#e8f5e9" },
  saldoValor: { fontSize: 28, fontWeight: "bold" },
  actualizacion: { marginTop: 20, textAlign: "center", fontStyle: "italic", color: "#666" },
});