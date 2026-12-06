import { useState } from "react";
import { ActivityIndicator, Linking, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import PantallaHeader from "../../components/PantallaHeader";
import { API_URL } from "../../services/api";
import { getEnlaceReporte, mensajeError } from "../../services/negocio";
import { radius, spacing, themed, useColors } from "../../theme";

const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

const mesActual = () => {
    const h = new Date();
    return `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, "0")}`;
};

const moverMes = (mes: string, delta: number) => {
    const [a, m] = mes.split("-").map(Number);
    const d = new Date(a, m - 1 + delta, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

const etiquetaMes = (mes: string) => {
    const [a, m] = mes.split("-").map(Number);
    return `${MESES[m - 1]} ${a}`;
};

export default function ReportesScreen() {
    const styles = useStyles();
    const colors = useColors();
    const [mes, setMes] = useState(mesActual());
    const [generando, setGenerando] = useState(false);
    const [error, setError] = useState("");

    const esActual = mes === mesActual();

    const descargar = async () => {
        setGenerando(true);
        setError("");
        try {
            const { ruta } = await getEnlaceReporte(mes);
            await Linking.openURL(`${API_URL.replace(/\/$/, "")}/${ruta}`);
        } catch (e) {
            setError(mensajeError(e));
        } finally {
            setGenerando(false);
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={["top"]}>
            <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg }}>
                <PantallaHeader titulo="Reportes" subtitulo="El resumen de tu mes en PDF" />

                <View style={styles.mesFila}>
                    <Pressable style={styles.flecha} onPress={() => setMes(moverMes(mes, -1))} hitSlop={8}>
                        <Ionicons name="chevron-back" size={20} color={colors.text} />
                    </Pressable>
                    <Text style={styles.mesTxt}>{etiquetaMes(mes)}</Text>
                    <Pressable style={[styles.flecha, esActual && { opacity: 0.3 }]} onPress={() => setMes(moverMes(mes, 1))} disabled={esActual} hitSlop={8}>
                        <Ionicons name="chevron-forward" size={20} color={colors.text} />
                    </Pressable>
                </View>

                <View style={styles.tarjeta}>
                    <Text style={styles.titulo}>Qué incluye</Text>
                    {["Ventas cobradas, total vendido y ticket promedio", "Efectivo, transferencias, propinas y domicilios",
                        "Ventas por tipo y productos más vendidos", "Gastos por categoría y resultado del mes"].map((t) => (
                            <View key={t} style={styles.item}>
                                <Ionicons name="checkmark-circle" size={16} color={colors.primary} />
                                <Text style={styles.itemTxt}>{t}</Text>
                            </View>
                        ))}
                </View>

                {!!error && <Text style={styles.error}>{error}</Text>}

                <Pressable style={[styles.boton, generando && { opacity: 0.6 }]} onPress={descargar} disabled={generando}>
                    {generando ? <ActivityIndicator color="#fff" /> : (
                        <>
                            <Ionicons name="download-outline" size={20} color="#fff" />
                            <Text style={styles.botonTxt}>Descargar PDF de {etiquetaMes(mes)}</Text>
                        </>
                    )}
                </Pressable>
                <Text style={styles.nota}>Se abre en tu navegador. Desde ahí puedes guardarlo o compartirlo por WhatsApp.</Text>
            </ScrollView>
        </SafeAreaView>
    );
}

const useStyles = themed((colors) => ({
    container: { flex: 1, backgroundColor: colors.background },
    mesFila: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    flecha: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border },
    mesTxt: { fontSize: 18, fontWeight: "800", color: colors.text },
    tarjeta: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm, borderWidth: 1, borderColor: colors.border },
    titulo: { fontSize: 15, fontWeight: "800", color: colors.text, marginBottom: 2 },
    item: { flexDirection: "row", gap: spacing.sm, alignItems: "center" },
    itemTxt: { flex: 1, fontSize: 13, color: colors.text },
    error: { color: "#B3261E", fontSize: 13, fontWeight: "600" },
    boton: { flexDirection: "row", gap: 8, backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 15, alignItems: "center", justifyContent: "center" },
    botonTxt: { color: "#fff", fontWeight: "800", fontSize: 15 },
    nota: { fontSize: 12, color: colors.textMuted, textAlign: "center" },
}));