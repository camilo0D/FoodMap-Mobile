import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import PantallaHeader from "../../components/PantallaHeader";
import TextField from "../../components/TextField";
import { Caja, cerrarCaja, mensajeError } from "../../services/negocio";
import { precioCOP } from "../../utils/format";
import { radius, spacing, themed, useColors } from "../../theme";

const aNum = (v: string) => {
    const n = Number(v.replace(",", ".").trim());
    return Number.isFinite(n) && n >= 0 ? n : NaN;
};

export default function CierreCajaScreen() {
    const styles = useStyles();
    const colors = useColors();
    const navigation = useNavigation<any>();
    const route = useRoute<any>();
    const caja: Caja = route.params.caja;

    const [contadoTxt, setContadoTxt] = useState("");
    const [nota, setNota] = useState("");
    const [cerrando, setCerrando] = useState(false);
    const [error, setError] = useState("");
    const [cerrada, setCerrada] = useState<Caja | null>(null);

    const esperado = Number(caja.efectivo_esperado);
    const contado = contadoTxt.trim() === "" ? NaN : aNum(contadoTxt);
    const dif = contado - esperado;

    const cerrar = async () => {
        if (Number.isNaN(contado)) { setError("Escribe el efectivo que contaste en caja."); return; }
        setCerrando(true);
        setError("");
        try {
            setCerrada(await cerrarCaja(String(contado), nota.trim()));
        } catch (e) {
            setError(mensajeError(e));
        } finally {
            setCerrando(false);
        }
    };

    const fila = (l: string, v: string, fuerte = false) => (
        <View style={styles.fila}>
            <Text style={[styles.sub, fuerte && styles.fuerte]}>{l}</Text>
            <Text style={[styles.valor, fuerte && styles.fuerte]}>{v}</Text>
        </View>
    );

    if (cerrada) {
        const d = Number(cerrada.diferencia);
        return (
            <SafeAreaView style={styles.container} edges={["top"]}>
                <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg, alignItems: "center" }}>
                    <View style={styles.check}><Ionicons name="checkmark" size={44} color="#fff" /></View>
                    <Text style={styles.titulo}>Caja cerrada</Text>
                    <View style={styles.tarjeta}>
                        {fila("Ventas cobradas", String(cerrada.num_ventas))}
                        {fila("Total vendido", precioCOP(cerrada.total_vendido), true)}
                        {fila("En efectivo", precioCOP(cerrada.total_efectivo))}
                        {fila("Por transferencia", precioCOP(cerrada.total_transferencia))}
                        {fila("Propinas", precioCOP(cerrada.total_propinas))}
                        {fila("Gastos pagados de la caja", precioCOP(cerrada.total_gastos))}
                    </View>
                    <View style={styles.tarjeta}>
                        {fila("Efectivo esperado", precioCOP(cerrada.efectivo_esperado))}
                        {fila("Efectivo contado", precioCOP(cerrada.efectivo_contado ?? 0))}
                        <Text style={[styles.dif, { color: d === 0 ? "#1F7A44" : "#B3261E" }]}>
                            {d === 0 ? "La caja cuadra" : d > 0 ? `Sobran ${precioCOP(d)}` : `Faltan ${precioCOP(-d)}`}
                        </Text>
                    </View>
                    <Pressable style={[styles.boton, { alignSelf: "stretch" }]} onPress={() => navigation.navigate("Ventas")}>
                        <Text style={styles.botonTxt}>Listo</Text>
                    </Pressable>
                </ScrollView>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={["top"]}>
            <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg }} keyboardShouldPersistTaps="handled">
                <PantallaHeader titulo="Cerrar caja" subtitulo="Cuenta el efectivo y compáralo" />

                {!!caja.cuentas_abiertas && (
                    <View style={styles.aviso}>
                        <Ionicons name="warning" size={18} color="#C77700" />
                        <Text style={styles.avisoTxt}>
                            Tienes {caja.cuentas_abiertas} cuenta(s) abierta(s). Cóbralas o anúlalas antes de cerrar.
                        </Text>
                    </View>
                )}

                <View style={styles.tarjeta}>
                    {fila("Base inicial", precioCOP(caja.base_inicial))}
                    {fila("Ventas en efectivo", precioCOP(caja.total_efectivo))}
                    {Number(caja.total_gastos) > 0 && fila("Gastos pagados de la caja", `- ${precioCOP(caja.total_gastos)}`)}
                    {fila("Efectivo que debe haber", precioCOP(esperado), true)}
                    <Text style={styles.sub}>Las transferencias ({precioCOP(caja.total_transferencia)}) no cuentan en el efectivo.</Text>
                </View>

                <TextField label="Efectivo contado en caja" icono="cash-outline" value={contadoTxt} onChangeText={setContadoTxt} keyboardType="decimal-pad" placeholder="0" />
                {!Number.isNaN(contado) && (
                    <Text style={[styles.dif, { color: dif === 0 ? "#1F7A44" : "#B3261E" }]}>
                        {dif === 0 ? "La caja cuadra" : dif > 0 ? `Sobran ${precioCOP(dif)}` : `Faltan ${precioCOP(-dif)}`}
                    </Text>
                )}
                <TextField label="Nota (opcional)" icono="create-outline" value={nota} onChangeText={setNota} autoCapitalize="sentences" />

                {!!error && <Text style={styles.error}>{error}</Text>}

                <Pressable style={[styles.boton, cerrando && { opacity: 0.6 }]} onPress={cerrar} disabled={cerrando}>
                    {cerrando ? <ActivityIndicator color="#fff" /> : <Text style={styles.botonTxt}>Cerrar caja</Text>}
                </Pressable>
            </ScrollView>
        </SafeAreaView>
    );
}

const useStyles = themed((colors) => ({
    container: { flex: 1, backgroundColor: colors.background },
    sub: { fontSize: 13, color: colors.textMuted },
    titulo: { fontSize: 24, fontWeight: "800", color: colors.text },
    tarjeta: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm, borderWidth: 1, borderColor: colors.border, alignSelf: "stretch" },
    fila: { flexDirection: "row", justifyContent: "space-between", gap: spacing.md },
    valor: { fontSize: 14, fontWeight: "700", color: colors.text },
    fuerte: { fontSize: 16, fontWeight: "800", color: colors.text },
    dif: { fontSize: 18, fontWeight: "800", textAlign: "center" },
    error: { color: "#B3261E", fontSize: 13, fontWeight: "600" },
    aviso: { flexDirection: "row", gap: spacing.sm, alignItems: "center", backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.md, borderWidth: 1, borderColor: "#C77700" },
    avisoTxt: { flex: 1, fontSize: 13, color: colors.text },
    boton: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 15, alignItems: "center" },
    botonTxt: { color: "#fff", fontWeight: "800", fontSize: 15 },
    check: { width: 84, height: 84, borderRadius: 42, backgroundColor: "#2E9E5B", alignItems: "center", justifyContent: "center" },
}));