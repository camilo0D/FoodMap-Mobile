import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import PantallaHeader from "../../components/PantallaHeader";
import { Empleado, getEmpleados, mensajeError } from "../../services/negocio";
import { radius, spacing, themed, useColors } from "../../theme";

export default function EmpleadosScreen() {
    const styles = useStyles();
    const colors = useColors();
    const navigation = useNavigation<any>();
    const [lista, setLista] = useState<Empleado[]>([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");

    useFocusEffect(
        useCallback(() => {
            getEmpleados()
                .then((d) => { setLista(d); setError(""); })
                .catch((e) => setError(mensajeError(e)))
                .finally(() => setCargando(false));
        }, [])
    );

    return (
        <SafeAreaView style={styles.container} edges={["top"]}>
            <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg }}>
                <PantallaHeader titulo="Empleados" subtitulo="Cada uno entra con su cuenta y ve solo lo que tú le permitas" />

                <Pressable style={styles.nuevo} onPress={() => navigation.navigate("EmpleadoForm", {})}>
                    <Ionicons name="person-add-outline" size={20} color="#fff" />
                    <Text style={styles.nuevoTxt}>Nuevo empleado</Text>
                </Pressable>

                {cargando && <ActivityIndicator style={{ marginTop: spacing.lg }} />}
                {!!error && <Text style={styles.error}>{error}</Text>}
                {!cargando && !error && lista.length === 0 && (
                    <Text style={styles.sub}>Aún no tienes empleados. Crea la primera cuenta y pásale el usuario y la contraseña.</Text>
                )}

                {lista.map((e) => (
                    <Pressable key={e.id} style={[styles.fila, !e.activo && { opacity: 0.55 }]} onPress={() => navigation.navigate("EmpleadoForm", { empleado: e })}>
                        <View style={styles.icono}><Ionicons name="person-outline" size={22} color={colors.primary} /></View>
                        <View style={{ flex: 1, gap: 4 }}>
                            <Text style={styles.nombre} numberOfLines={1}>{e.nombre || e.username}</Text>
                            <Text style={styles.usuario}>@{e.username}{!e.activo ? " · desactivado" : ""}</Text>
                            <View style={styles.chips}>
                                {e.puede_vender && <View style={styles.chip}><Text style={styles.chipTxt}>Vender y cobrar</Text></View>}
                                {e.puede_gastos_clientes && <View style={styles.chip}><Text style={styles.chipTxt}>Gastos y clientes</Text></View>}
                                {!e.puede_vender && !e.puede_gastos_clientes && <Text style={styles.usuario}>Sin permisos</Text>}
                            </View>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                    </Pressable>
                ))}
            </ScrollView>
        </SafeAreaView>
    );
}

const useStyles = themed((colors) => ({
    container: { flex: 1, backgroundColor: colors.background },
    error: { color: "#B3261E", fontSize: 13, fontWeight: "600" },
    sub: { color: colors.textMuted, fontSize: 14, textAlign: "center", paddingVertical: spacing.lg },
    nuevo: { flexDirection: "row", gap: 8, backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 14, alignItems: "center", justifyContent: "center" },
    nuevoTxt: { color: "#fff", fontWeight: "800", fontSize: 15 },
    fila: { flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
    icono: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" },
    nombre: { fontSize: 15, fontWeight: "800", color: colors.text },
    usuario: { fontSize: 12, color: colors.textMuted },
    chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
    chip: { backgroundColor: colors.primarySoft, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 3 },
    chipTxt: { fontSize: 11, fontWeight: "700", color: colors.primary },
}));