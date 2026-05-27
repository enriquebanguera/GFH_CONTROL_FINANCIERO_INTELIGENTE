import * as Sharing from "expo-sharing";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { BarChart, PieChart } from "react-native-chart-kit";
import { captureRef } from "react-native-view-shot";
import { db } from "../../../services/firebase";

const screenWidth = Dimensions.get("window").width;

export default function ReportsScreen() {
  const [ingresos, setIngresos] = useState([]);
  const [gastos, setGastos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filtroActivo, setFiltroActivo] = useState("mensual");
  const [fechaInicioCustom, setFechaInicioCustom] = useState("");
  const [fechaFinCustom, setFechaFinCustom] = useState("");
  const [mostrarPersonalizado, setMostrarPersonalizado] = useState(false);
  const viewRef = useRef();

  // Calcular rango de fechas según filtro
  const getRangoFechas = () => {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const inicio = new Date();
    const fin = hoy;

    if (filtroActivo === "semanal") {
      inicio.setDate(hoy.getDate() - 7);
    } else if (filtroActivo === "mensual") {
      inicio.setMonth(hoy.getMonth() - 1);
    } else if (filtroActivo === "personalizado") {
      if (fechaInicioCustom && fechaFinCustom) {
        return { inicio: fechaInicioCustom, fin: fechaFinCustom };
      } else {
        return { inicio: "", fin: "" };
      }
    }
    const format = (d) => d.toISOString().split("T")[0];
    return { inicio: format(inicio), fin: format(fin) };
  };

  // Listeners en tiempo real con filtro de fecha
  useEffect(() => {
    const rango = getRangoFechas();
    if (
      filtroActivo === "personalizado" &&
      (!fechaInicioCustom || !fechaFinCustom)
    ) {
      setLoading(false);
      return;
    }

    let qIngresos, qGastos;
    if (rango.inicio) {
      qIngresos = query(
        collection(db, "ingresos"),
        where("fecha", ">=", rango.inicio),
        where("fecha", "<=", rango.fin),
      );
      qGastos = query(
        collection(db, "gastos"),
        where("fecha", ">=", rango.inicio),
        where("fecha", "<=", rango.fin),
      );
    } else {
      qIngresos = collection(db, "ingresos");
      qGastos = collection(db, "gastos");
    }

    const unsubIngresos = onSnapshot(qIngresos, (snap) => {
      const lista = [];
      snap.forEach((doc) => {
        const data = doc.data();
        lista.push({
          ...data,
          monto: Number(data.monto) || 0,
        });
      });
      setIngresos(lista);
    });

    const unsubGastos = onSnapshot(qGastos, (snap) => {
      const lista = [];
      snap.forEach((doc) => {
        const data = doc.data();
        lista.push({
          ...data,
          monto: Number(data.monto) || 0,
        });
      });
      setGastos(lista);
      setLoading(false);
    });

    return () => {
      unsubIngresos();
      unsubGastos();
    };
  }, [filtroActivo, fechaInicioCustom, fechaFinCustom]);

  const totalIngresos = ingresos.reduce((sum, i) => sum + i.monto, 0);
  const totalGastos = gastos.reduce((sum, g) => sum + g.monto, 0);

  const gastosPorCategoria = useMemo(() => {
    const map = {};
    gastos.forEach((g) => {
      const cat = g.categoria || "Sin categoría";
      map[cat] = (map[cat] || 0) + g.monto;
    });
    const colors = [
      "#FF6384",
      "#36A2EB",
      "#FFCE56",
      "#4BC0C0",
      "#9966FF",
      "#FF9F40",
      "#2ecc71",
      "#e74c3c",
    ];
    return Object.entries(map).map(([name, value], index) => ({
      name,
      value,
      color: colors[index % colors.length],
      legendFontColor: "#333",
      legendFontSize: 12,
    }));
  }, [gastos]);

  const barData = {
    labels: ["Ingresos", "Gastos"],
    datasets: [{ data: [totalIngresos, totalGastos] }],
  };

  const capturarYCompartirPNG = async () => {
    try {
      const uri = await captureRef(viewRef, {
        format: "png",
        quality: 1,
      });

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: "image/png",
          dialogTitle: "Compartir reporte financiero",
        });
      } else {
        Alert.alert(
          "Compartir no disponible",
          "Este dispositivo no soporta compartir archivos",
        );
      }
    } catch (error) {
      Alert.alert("Error", "No se pudo exportar la imagen");
      console.error(error);
    }
  };

  const exportarPDF = async () => {
    Alert.alert(
      "Próximamente",
      "La exportación a PDF estará disponible en la siguiente versión.",
    );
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
      style={{ flex: 1, backgroundColor: "#fff" }}
      contentContainerStyle={{ padding: 20 }}
    >
      <Text style={{ fontSize: 24, fontWeight: "bold", marginBottom: 20 }}>
        Reportes Financieros
      </Text>

      {/* Filtros de período (fuera de la captura) */}
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-around",
          marginBottom: 10,
        }}
      >
        {["semanal", "mensual", "personalizado"].map((f) => (
          <TouchableOpacity
            key={f}
            style={{
              padding: 8,
              backgroundColor: filtroActivo === f ? "#1976d2" : "#eee",
              borderRadius: 5,
            }}
            onPress={() => {
              setFiltroActivo(f);
              setMostrarPersonalizado(f === "personalizado");
              setLoading(true);
            }}
          >
            <Text style={{ color: filtroActivo === f ? "#fff" : "#000" }}>
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {mostrarPersonalizado && (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            marginBottom: 10,
          }}
        >
          <TextInput
            placeholder="Inicio (YYYY-MM-DD)"
            value={fechaInicioCustom}
            onChangeText={setFechaInicioCustom}
            style={styles.inputRango}
          />
          <Text style={{ marginHorizontal: 5 }}>→</Text>
          <TextInput
            placeholder="Fin (YYYY-MM-DD)"
            value={fechaFinCustom}
            onChangeText={setFechaFinCustom}
            style={styles.inputRango}
          />
          <TouchableOpacity
            style={{
              marginLeft: 10,
              backgroundColor: "#1976d2",
              padding: 8,
              borderRadius: 5,
            }}
            onPress={() => setLoading(true)}
          >
            <Text style={{ color: "#fff" }}>Aplicar</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Contenido que será capturado (gráficos y resumen) */}
      <View ref={viewRef} collapsable={false}>
        <View
          style={{
            marginBottom: 20,
            padding: 10,
            backgroundColor: "#f5f5f5",
            borderRadius: 8,
          }}
        >
          <Text>Total Ingresos: ${totalIngresos.toLocaleString()}</Text>
          <Text>Total Gastos: ${totalGastos.toLocaleString()}</Text>
          <Text>
            Balance: ${(totalIngresos - totalGastos).toLocaleString()}
          </Text>
        </View>

        <Text style={{ fontSize: 18, fontWeight: "bold", marginBottom: 10 }}>
          Distribución de Gastos por Categoría
        </Text>
        {gastosPorCategoria.length > 0 ? (
          <PieChart
            data={gastosPorCategoria}
            width={screenWidth - 40}
            height={220}
            chartConfig={{
              color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
            }}
            accessor="value"
            backgroundColor="transparent"
            paddingLeft="15"
            absolute
          />
        ) : (
          <Text style={{ fontStyle: "italic", color: "#888" }}>
            No hay gastos en este período
          </Text>
        )}

        <Text
          style={{
            fontSize: 18,
            fontWeight: "bold",
            marginTop: 20,
            marginBottom: 10,
          }}
        >
          Ingresos vs Gastos
        </Text>
        <BarChart
          data={barData}
          width={screenWidth - 40}
          height={220}
          yAxisLabel="$"
          yAxisSuffix=""
          chartConfig={{
            backgroundColor: "#ffffff",
            backgroundGradientFrom: "#ffffff",
            backgroundGradientTo: "#ffffff",
            decimalPlaces: 0,
            color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
            labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
            barPercentage: 0.5,
          }}
          style={{ marginVertical: 8, borderRadius: 8 }}
        />

        <Text
          style={{
            marginTop: 20,
            textAlign: "center",
            fontStyle: "italic",
            color: "#888",
          }}
        >
          Los datos se actualizan automáticamente
        </Text>
      </View>

      {/* Botones de exportar (fuera de la captura) */}
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-around",
          marginTop: 20,
          marginBottom: 20,
        }}
      >
        <TouchableOpacity
          style={{
            backgroundColor: "#388e3c",
            padding: 10,
            borderRadius: 5,
            flex: 1,
            marginRight: 10,
          }}
          onPress={capturarYCompartirPNG}
        >
          <Text
            style={{ color: "#fff", textAlign: "center", fontWeight: "bold" }}
          >
            📸 Exportar PNG
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={{
            backgroundColor: "#1565c0",
            padding: 10,
            borderRadius: 5,
            flex: 1,
          }}
          onPress={exportarPDF}
        >
          <Text
            style={{ color: "#fff", textAlign: "center", fontWeight: "bold" }}
          >
            📄 Exportar PDF (pronto)
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = {
  inputRango: {
    borderWidth: 1,
    borderColor: "#ccc",
    padding: 6,
    borderRadius: 4,
    flex: 1,
    fontSize: 12,
  },
};
