import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import PantallaHeader from "../../components/PantallaHeader";
import TextField from "../../components/TextField";
import { Cliente, getClientes, mensajeError } from "../../services/negocio";
import { precioCOP } from "../../utils/format";
import { radius, spacing, themed, useColors } from "../../theme";

// Días que faltan para el próximo cumpleaños (null si no hay fecha).
export function diasParaCumple(iso: string | null): number | null {
    if (!iso) return null;
    const [, m, d] = iso.split("-").map(Number);
    const hoy = new Date();
    const base = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
    let prox = new Date(hoy.getFullYear(), m - 1, d);
    if (prox < base) prox = new Date(hoy.getFullYear() + 1, m - 1, d);
    return Math.round((prox.getTime() - base.getTime()) / 86400000);
}

export default function ClientesScreen() {
    const styles = useStyles();
    const colors = useColors();
    const navigation = useNavigation<any>();
    const [clientes, setClientes] = useState<Cliente[]>([]);
    const [q, setQ] = useState("");
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");

    const cargar = useCallback((texto: string) => {
        getClientes(texto.trim())
            .then((d) => { setClientes(d); setError(""); })
            .catch((e) => setError(mensajeError(e)))
            .finally(() => setCargando(false));
    }, []);

    useFocusEffect(useCallback(() => cargar(q), [cargar, q]));

    return (
        <SafeAreaView style={styles.container} edges={["top"]}>
            <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg }} keyboardShouldPersistTaps="handled">
                <PantallaHeader titulo="Clientes" subtitulo={`${clientes.length} ${clientes.length === 1 ? "cliente" : "clientes"}`} />

                <TextField label="Buscar" icono="search-outline" value={q} onChangeText={setQ} placeholder="Nombre o teléfono" />

                <Pressable style={styles.nuevo} onPress={() => navigation.navigate("ClienteForm", {})}>
                    <Ionicons name="person-add-outline" size={20} color="#fff" />
                    <Text style={styles.nuevoTxt}>Nuevo cliente</Text>
                </Pressable>

                {cargando && <ActivityIndicator style={{ marginTop: spacing.lg }} />}
                {!!error && <Text style={styles.error}>{error}</Text>}
                {!cargando && !error && clientes.length === 0 && (
                    <Text style={styles.sub}>{q ? "No hay clientes con esa búsqueda." : "Aún no tienes clientes. Agrega el primero."}</Text>
                )}

                {clientes.map((c) => {
                    const dias = diasParaCumple(c.cumpleanos);
                    return (
                        <Pressable key={c.id} style={styles.fila} onPress={() => navigation.navigate("ClienteForm", { cliente: c })}>
                            <View style={styles.avatar}><Text style={styles.avatarTxt}>{c.nombre.trim().charAt(0).toUpperCase()}</Text></View>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.nombre} numberOfLines={1}>{c.nombre}</Text>
                                <Text style={styles.sub} numberOfLines={1}>
                                    {c.telefono || "Sin teléfono"} · {c.num_compras ?? 0} {c.num_compras === 1 ? "compra" : "compras"}
                                </Text>
                                {dias !== null && dias <= 7 && (
                                    <Text style={styles.cumple}>🎂 {dias === 0 ? "¡Cumple hoy!" : `Cumple en ${dias} ${dias === 1 ? "día" : "días"}`}</Text>
                                )}
                            </View>
                            <View style={{ alignItems: "flex-end" }}>
                                <Text style={styles.total}>{precioCOP(c.total_comprado ?? 0)}</Text>
                                <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                            </View>
                        </Pressable>
                    );
                })}
            </ScrollView>
        </SafeAreaView>
    );
}

const useStyles = themed((colors) => ({
    container: { flex: 1, backgroundColor: colors.background },
    sub: { fontSize: 12, color: colors.textMuted },
    error: { color: "#B3261E", fontSize: 13, fontWeight: "600" },
    nuevo: { flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center", backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 14 },
    nuevoTxt: { color: "#fff", fontWeight: "800", fontSize: 15 },
    fila: { flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
    avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" },
    avatarTxt: { fontSize: 18, fontWeight: "800", color: colors.primary },
    nombre: { fontSize: 15, fontWeight: "700", color: colors.text },
    cumple: { fontSize: 12, color: colors.primary, fontWeight: "700", marginTop: 2 },
    total: { fontSize: 14, fontWeight: "800", color: colors.text },
}));