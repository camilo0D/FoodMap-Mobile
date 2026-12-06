import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import PantallaHeader from "../../components/PantallaHeader";
import TextField from "../../components/TextField";
import { abrirCaja, Caja, getCaja, getVentas, mensajeError, Venta } from "../../services/negocio";
import { precioCOP } from "../../utils/format";
import { radius, spacing, themed, useColors } from "../../theme";

const ICONO = { mostrador: "storefront-outline", mesa: "restaurant-outline", domicilio: "bicycle-outline" } as const;

const titulo = (v: Venta) =>
    v.tipo === "mesa" ? `Mesa ${v.mesa}` : v.tipo === "domicilio" ? (v.cliente_nombre || "Domicilio") : "Mostrador";

const hora = (iso: string) => {
    const d = new Date(iso);
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

export default function VentasScreen() {
    const styles = useStyles();
    const colors = useColors();
    const navigation = useNavigation<any>();
    const [caja, setCaja] = useState<Caja | null>(null);
    const [ventas, setVentas] = useState<Venta[]>([]);
    const [cargando, setCargando] = useState(true);
    const [base, setBase] = useState("");
    const [abriendo, setAbriendo] = useState(false);
    const [error, setError] = useState("");

    const cargar = useCallback(() => {
        getCaja()
            .then(async (c) => {
                setCaja(c);
                setVentas(c ? await getVentas() : []);
                setError("");
            })
            .catch((e) => setError(mensajeError(e)))
            .finally(() => setCargando(false));
    }, []);

    useFocusEffect(cargar);

    const abrir = async () => {
        setAbriendo(true);
        setError("");
        try {
            await abrirCaja(base.replace(",", ".").trim() || "0");
            setBase("");
            cargar();
        } catch (e) {
            setError(mensajeError(e));
        } finally {
            setAbriendo(false);
        }
    };

    const abiertas = ventas.filter((v) => v.situacion === "abierta");
    const cerradas = ventas.filter((v) => v.situacion !== "abierta");

    const fila = (v: Venta) => (
        <Pressable key={v.id} style={styles.fila} onPress={() => navigation.navigate("VentaForm", { id: v.id })}>
            <View style={styles.filaIcono}><Ionicons name={ICONO[v.tipo]} size={20} color={colors.primary} /></View>
            <View style={{ flex: 1 }}>
                <Text style={styles.filaTitulo} numberOfLines={1}>#{v.numero} · {titulo(v)}</Text>
                <Text style={styles.filaSub}>
                    {v.num_items} {v.num_items === 1 ? "producto" : "productos"} · {hora(v.creada)}
                    {v.situacion === "pagada" ? ` · ${v.medio_pago}` : ""}
                </Text>
            </View>
            <View style={{ alignItems: "flex-end" }}>
                <Text style={[styles.filaTotal, v.situacion === "anulada" && styles.tachado]}>{precioCOP(v.total)}</Text>
                {v.situacion === "anulada" && <Text style={styles.anulada}>Anulada</Text>}
            </View>
        </Pressable>
    );

    return (
        <SafeAreaView style={styles.container} edges={["top"]}>
            <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg }} keyboardShouldPersistTaps="handled">
                <PantallaHeader titulo="Ventas y caja" subtitulo={caja ? "Caja abierta" : "Caja cerrada"} />

                {cargando && <ActivityIndicator style={{ marginTop: spacing.xl }} />}
                {!!error && <Text style={styles.error}>{error}</Text>}

                {!cargando && !caja && (
                    <View style={styles.tarjeta}>
                        <View style={styles.cajaIcono}><Ionicons name="lock-open-outline" size={26} color={colors.primary} /></View>
                        <Text style={styles.tarjetaTitulo}>Abre tu caja para empezar a vender</Text>
                        <Text style={styles.sub}>Escribe con cuánto efectivo empiezas el turno (la base).</Text>
                        <TextField label="Base inicial" icono="cash-outline" value={base} onChangeText={setBase} keyboardType="decimal-pad" placeholder="0" />
                        <Pressable style={[styles.boton, abriendo && { opacity: 0.6 }]} onPress={abrir} disabled={abriendo}>
                            {abriendo ? <ActivityIndicator color="#fff" /> : <Text style={styles.botonTxt}>Abrir caja</Text>}
                        </Pressable>
                    </View>
                )}

                {caja && (
                    <>
                        <View style={styles.hero}>
                            <Text style={styles.heroLbl}>Vendido en este turno</Text>
                            <Text style={styles.heroNum}>{precioCOP(caja.total_vendido)}</Text>
                            <View style={styles.heroFila}>
                                <View style={styles.heroDato}><Text style={styles.heroDatoLbl}>Ventas</Text><Text style={styles.heroDatoNum}>{caja.num_ventas}</Text></View>
                                <View style={styles.heroDato}><Text style={styles.heroDatoLbl}>Efectivo</Text><Text style={styles.heroDatoNum}>{precioCOP(caja.total_efectivo)}</Text></View>
                                <View style={styles.heroDato}><Text style={styles.heroDatoLbl}>Transferencia</Text><Text style={styles.heroDatoNum}>{precioCOP(caja.total_transferencia)}</Text></View>
                            </View>
                        </View>

                        <View style={styles.acciones}>
                            <Pressable style={styles.boton2} onPress={() => navigation.navigate("VentaForm", {})}>
                                <Ionicons name="add-circle" size={20} color="#fff" />
                                <Text style={styles.botonTxt}>Nueva venta</Text>
                            </Pressable>
                            <Pressable style={styles.botonSec} onPress={() => navigation.navigate("CierreCaja", { caja })}>
                                <Ionicons name="lock-closed-outline" size={18} color={colors.primary} />
                                <Text style={styles.botonSecTxt}>Cerrar caja</Text>
                            </Pressable>
                        </View>

                        <Text style={styles.seccion}>Cuentas abiertas ({abiertas.length})</Text>
                        {abiertas.length === 0 ? <Text style={styles.sub}>No hay cuentas abiertas.</Text> : abiertas.map(fila)}

                        <Text style={styles.seccion}>Ventas del turno</Text>
                        {cerradas.length === 0 ? <Text style={styles.sub}>Aún no hay ventas cobradas.</Text> : cerradas.map(fila)}
                    </>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

const useStyles = themed((colors) => ({
    container: { flex: 1, backgroundColor: colors.background },
    error: { color: "#B3261E", fontSize: 13, fontWeight: "600" },
    sub: { fontSize: 13, color: colors.textMuted },
    tarjeta: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.xl, gap: spacing.md, borderWidth: 1, borderColor: colors.border },
    cajaIcono: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center", alignSelf: "center" },
    tarjetaTitulo: { fontSize: 18, fontWeight: "800", color: colors.text, textAlign: "center" },
    boton: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 14, alignItems: "center" },
    botonTxt: { color: "#fff", fontWeight: "800", fontSize: 15 },
    hero: { backgroundColor: colors.primary, borderRadius: 28, padding: spacing.xl, gap: 4 },
    heroLbl: { color: "rgba(255,255,255,0.9)", fontSize: 13, fontWeight: "600" },
    heroNum: { color: "#fff", fontSize: 34, fontWeight: "800" },
    heroFila: { flexDirection: "row", gap: spacing.md, marginTop: spacing.md },
    heroDato: { flex: 1, backgroundColor: "rgba(255,255,255,0.18)", borderRadius: radius.md, padding: spacing.sm },
    heroDatoLbl: { color: "rgba(255,255,255,0.9)", fontSize: 11, fontWeight: "600" },
    heroDatoNum: { color: "#fff", fontSize: 14, fontWeight: "800" },
    acciones: { flexDirection: "row", gap: spacing.md },
    boton2: { flex: 1.3, flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center", backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 14 },
    botonSec: { flex: 1, flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderColor: colors.primary, borderRadius: radius.md, paddingVertical: 13 },
    botonSecTxt: { color: colors.primary, fontWeight: "800" },
    seccion: { fontSize: 17, fontWeight: "800", color: colors.text, marginTop: spacing.sm },
    fila: { flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
    filaIcono: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" },
    filaTitulo: { fontSize: 15, fontWeight: "700", color: colors.text },
    filaSub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
    filaTotal: { fontSize: 15, fontWeight: "800", color: colors.text },
    tachado: { textDecorationLine: "line-through", color: colors.textMuted },
    anulada: { fontSize: 11, color: "#B3261E", fontWeight: "700" },
}));