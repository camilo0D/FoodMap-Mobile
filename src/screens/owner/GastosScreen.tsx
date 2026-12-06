import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import PantallaHeader from "../../components/PantallaHeader";
import {
    CATEGORIAS_GASTO, CategoriaGasto, getGastos, mensajeError, ResumenGastos,
} from "../../services/negocio";
import { precioCOP } from "../../utils/format";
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

const fechaCorta = (iso: string) => {
    const [, m, d] = iso.split("-");
    return `${d}/${m}`;
};

export default function GastosScreen() {
    const styles = useStyles();
    const colors = useColors();
    const navigation = useNavigation<any>();
    const [mes, setMes] = useState(mesActual());
    const [cat, setCat] = useState<CategoriaGasto | undefined>(undefined);
    const [datos, setDatos] = useState<ResumenGastos | null>(null);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");

    useFocusEffect(
        useCallback(() => {
            setCargando(true);
            getGastos(mes, cat)
                .then((d) => { setDatos(d); setError(""); })
                .catch((e) => setError(mensajeError(e)))
                .finally(() => setCargando(false));
        }, [mes, cat])
    );

    const r = datos?.resumen;
    const resultado = Number(r?.resultado ?? 0);
    const esActual = mes === mesActual();

    return (
        <SafeAreaView style={styles.container} edges={["top"]}>
            <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg }}>
                <PantallaHeader titulo="Gastos" subtitulo="Lo que sale de tu negocio" />

                <View style={styles.mesFila}>
                    <Pressable style={styles.flecha} onPress={() => setMes(moverMes(mes, -1))} hitSlop={8}>
                        <Ionicons name="chevron-back" size={20} color={colors.text} />
                    </Pressable>
                    <Text style={styles.mesTxt}>{etiquetaMes(mes)}</Text>
                    <Pressable style={[styles.flecha, esActual && { opacity: 0.3 }]} onPress={() => setMes(moverMes(mes, 1))} disabled={esActual} hitSlop={8}>
                        <Ionicons name="chevron-forward" size={20} color={colors.text} />
                    </Pressable>
                </View>

                <View style={styles.hero}>
                    <Text style={styles.heroLbl}>Gastos del mes</Text>
                    <Text style={styles.heroNum}>{precioCOP(r?.total_gastos ?? 0)}</Text>
                    <View style={styles.heroFila}>
                        <View style={styles.heroDato}><Text style={styles.heroDatoLbl}>Vendido</Text><Text style={styles.heroDatoNum}>{precioCOP(r?.total_vendido ?? 0)}</Text></View>
                        <View style={styles.heroDato}>
                            <Text style={styles.heroDatoLbl}>Vendido − gastos</Text>
                            <Text style={styles.heroDatoNum}>{resultado < 0 ? "-" : ""}{precioCOP(Math.abs(resultado))}</Text>
                        </View>
                    </View>
                </View>

                <Pressable style={styles.nuevo} onPress={() => navigation.navigate("GastoForm", {})}>
                    <Ionicons name="add-circle" size={20} color="#fff" />
                    <Text style={styles.nuevoTxt}>Registrar gasto</Text>
                </Pressable>

                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
                    <Pressable style={[styles.chip, !cat && styles.chipActivo]} onPress={() => setCat(undefined)}>
                        <Text style={[styles.chipTxt, !cat && { color: "#fff" }]}>Todos</Text>
                    </Pressable>
                    {CATEGORIAS_GASTO.map((c) => (
                        <Pressable key={c.id} style={[styles.chip, cat === c.id && styles.chipActivo]} onPress={() => setCat(cat === c.id ? undefined : c.id)}>
                            <Text style={[styles.chipTxt, cat === c.id && { color: "#fff" }]}>
                                {c.label}{r ? ` · ${precioCOP(r.por_categoria[c.id])}` : ""}
                            </Text>
                        </Pressable>
                    ))}
                </ScrollView>

                {cargando && <ActivityIndicator style={{ marginTop: spacing.lg }} />}
                {!!error && <Text style={styles.error}>{error}</Text>}
                {!cargando && !error && datos?.gastos.length === 0 && <Text style={styles.sub}>No hay gastos en este mes.</Text>}

                {datos?.gastos.map((g) => {
                    const c = CATEGORIAS_GASTO.find((x) => x.id === g.categoria);
                    return (
                        <Pressable key={g.id} style={styles.fila} onPress={() => navigation.navigate("GastoForm", { gasto: g })}>
                            <View style={styles.icono}><Ionicons name={(c?.icono ?? "cash-outline") as any} size={20} color={colors.primary} /></View>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.nombre} numberOfLines={1}>{g.descripcion}</Text>
                                <Text style={styles.sub}>
                                    {fechaCorta(g.fecha)} · {c?.label} · {g.medio_pago}{g.de_caja ? " · de la caja" : ""}
                                </Text>
                            </View>
                            <Text style={styles.monto}>-{precioCOP(g.monto)}</Text>
                        </Pressable>
                    );
                })}
            </ScrollView>
        </SafeAreaView>
    );
}

const useStyles = themed((colors) => ({
    container: { flex: 1, backgroundColor: colors.background },
    sub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
    error: { color: "#B3261E", fontSize: 13, fontWeight: "600" },
    mesFila: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    flecha: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border },
    mesTxt: { fontSize: 18, fontWeight: "800", color: colors.text },
    hero: { backgroundColor: colors.primary, borderRadius: 28, padding: spacing.xl, gap: 4 },
    heroLbl: { color: "rgba(255,255,255,0.9)", fontSize: 13, fontWeight: "600" },
    heroNum: { color: "#fff", fontSize: 34, fontWeight: "800" },
    heroFila: { flexDirection: "row", gap: spacing.md, marginTop: spacing.md },
    heroDato: { flex: 1, backgroundColor: "rgba(255,255,255,0.18)", borderRadius: radius.md, padding: spacing.sm },
    heroDatoLbl: { color: "rgba(255,255,255,0.9)", fontSize: 11, fontWeight: "600" },
    heroDatoNum: { color: "#fff", fontSize: 14, fontWeight: "800" },
    nuevo: { flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center", backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 14 },
    nuevoTxt: { color: "#fff", fontWeight: "800", fontSize: 15 },
    chip: { backgroundColor: colors.surface, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 9, borderWidth: 1, borderColor: colors.border },
    chipActivo: { backgroundColor: colors.primary, borderColor: colors.primary },
    chipTxt: { color: colors.text, fontSize: 13, fontWeight: "600" },
    fila: { flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
    icono: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" },
    nombre: { fontSize: 15, fontWeight: "700", color: colors.text },
    monto: { fontSize: 15, fontWeight: "800", color: colors.text },
}));