import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Switch, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import PantallaHeader from "../../components/PantallaHeader";
import TextField from "../../components/TextField";
import {
    actualizarGasto, borrarGasto, CATEGORIAS_GASTO, CategoriaGasto, crearGasto, DatosGasto, Gasto, MedioPago,
    mensajeError,
} from "../../services/negocio";
import { radius, spacing, themed, useColors } from "../../theme";

const FECHA = /^\d{4}-\d{2}-\d{2}$/;

const hoy = () => {
    const h = new Date();
    return `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, "0")}-${String(h.getDate()).padStart(2, "0")}`;
};

export default function GastoFormScreen() {
    const styles = useStyles();
    const colors = useColors();
    const navigation = useNavigation<any>();
    const route = useRoute<any>();
    const inicial: Gasto | undefined = route.params?.gasto;
    const bloqueado = !!inicial && !inicial.editable;

    const [categoria, setCategoria] = useState<CategoriaGasto>(inicial?.categoria ?? "insumos");
    const [descripcion, setDescripcion] = useState(inicial?.descripcion ?? "");
    const [monto, setMonto] = useState(inicial ? String(Number(inicial.monto)) : "");
    const [fecha, setFecha] = useState(inicial?.fecha ?? hoy());
    const [medio, setMedio] = useState<MedioPago>(inicial?.medio_pago ?? "efectivo");
    const [deCaja, setDeCaja] = useState(inicial?.de_caja ?? false);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState("");
    const [confirmaBorrar, setConfirmaBorrar] = useState(false);

    const elegirMedio = (m: MedioPago) => {
        setMedio(m);
        if (m !== "efectivo") setDeCaja(false);
    };

    const guardar = async () => {
        const valor = Number(monto.replace(",", ".").trim());
        if (!descripcion.trim()) { setError("Describe el gasto."); return; }
        if (!Number.isFinite(valor) || valor <= 0) { setError("Escribe un monto mayor que cero."); return; }
        if (!FECHA.test(fecha.trim())) { setError("La fecha debe tener el formato AAAA-MM-DD."); return; }
        const datos: DatosGasto = {
            categoria, descripcion: descripcion.trim(), monto: String(valor), fecha: fecha.trim(),
            medio_pago: medio, de_caja: deCaja,
        };
        setGuardando(true);
        setError("");
        try {
            if (inicial) await actualizarGasto(inicial.id, datos);
            else await crearGasto(datos);
            navigation.goBack();
        } catch (e) {
            setError(mensajeError(e));
        } finally {
            setGuardando(false);
        }
    };

    const borrar = async () => {
        if (!inicial) return;
        if (!confirmaBorrar) { setConfirmaBorrar(true); return; }
        try {
            await borrarGasto(inicial.id);
            navigation.goBack();
        } catch (e) {
            setError(mensajeError(e));
            setConfirmaBorrar(false);
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={["top"]}>
            <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg }} keyboardShouldPersistTaps="handled">
                <PantallaHeader titulo={inicial ? "Gasto" : "Nuevo gasto"} />

                {bloqueado && (
                    <View style={styles.aviso}>
                        <Ionicons name="lock-closed" size={18} color="#C77700" />
                        <Text style={styles.avisoTxt}>Este gasto salió de una caja que ya se cerró y no se puede cambiar.</Text>
                    </View>
                )}

                <Text style={styles.seccion}>Categoría</Text>
                <View style={styles.chips}>
                    {CATEGORIAS_GASTO.map((c) => (
                        <Pressable key={c.id} disabled={bloqueado} onPress={() => setCategoria(c.id)} style={[styles.chip, categoria === c.id && styles.chipActivo]}>
                            <Ionicons name={c.icono as any} size={16} color={categoria === c.id ? "#fff" : colors.textMuted} />
                            <Text style={[styles.chipTxt, categoria === c.id && { color: "#fff" }]}>{c.label}</Text>
                        </Pressable>
                    ))}
                </View>

                <TextField label="Descripción" icono="create-outline" value={descripcion} onChangeText={setDescripcion} editable={!bloqueado} autoCapitalize="sentences" placeholder="Pollo, recibo de la luz…" />
                <TextField label="Monto" icono="cash-outline" value={monto} onChangeText={setMonto} editable={!bloqueado} keyboardType="decimal-pad" placeholder="0" />
                <TextField label="Fecha (AAAA-MM-DD)" icono="calendar-outline" value={fecha} onChangeText={setFecha} editable={!bloqueado} keyboardType="numbers-and-punctuation" />

                <Text style={styles.seccion}>Cómo se pagó</Text>
                <View style={styles.chips}>
                    {(["efectivo", "transferencia"] as MedioPago[]).map((m) => (
                        <Pressable key={m} disabled={bloqueado} onPress={() => elegirMedio(m)} style={[styles.chip, medio === m && styles.chipActivo]}>
                            <Text style={[styles.chipTxt, medio === m && { color: "#fff" }]}>{m === "efectivo" ? "Efectivo" : "Transferencia / Nequi"}</Text>
                        </Pressable>
                    ))}
                </View>

                {medio === "efectivo" && (
                    <View style={styles.cajaFila}>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.cajaTitulo}>Salió del efectivo de la caja</Text>
                            <Text style={styles.sub}>Se resta del efectivo esperado al cerrar la caja. Requiere la caja abierta.</Text>
                        </View>
                        <Switch value={deCaja} onValueChange={setDeCaja} disabled={bloqueado} trackColor={{ true: colors.primary }} />
                    </View>
                )}

                {!!error && <Text style={styles.error}>{error}</Text>}

                {!bloqueado && (
                    <Pressable style={[styles.boton, guardando && { opacity: 0.6 }]} onPress={guardar} disabled={guardando}>
                        {guardando ? <ActivityIndicator color="#fff" /> : <Text style={styles.botonTxt}>Guardar</Text>}
                    </Pressable>
                )}

                {inicial && !bloqueado && (
                    <Pressable style={styles.borrar} onPress={borrar}>
                        <Ionicons name="trash-outline" size={18} color="#B3261E" />
                        <Text style={styles.borrarTxt}>{confirmaBorrar ? "¿Seguro? Toca otra vez para borrar" : "Borrar gasto"}</Text>
                    </Pressable>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

const useStyles = themed((colors) => ({
    container: { flex: 1, backgroundColor: colors.background },
    sub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
    error: { color: "#B3261E", fontSize: 13, fontWeight: "600" },
    seccion: { fontSize: 16, fontWeight: "800", color: colors.text },
    chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
    chip: { flexDirection: "row", gap: 6, alignItems: "center", backgroundColor: colors.surface, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 9, borderWidth: 1, borderColor: colors.border },
    chipActivo: { backgroundColor: colors.primary, borderColor: colors.primary },
    chipTxt: { color: colors.text, fontSize: 13, fontWeight: "600" },
    cajaFila: { flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
    cajaTitulo: { fontSize: 14, fontWeight: "700", color: colors.text },
    aviso: { flexDirection: "row", gap: spacing.sm, alignItems: "center", backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.md, borderWidth: 1, borderColor: "#C77700" },
    avisoTxt: { flex: 1, fontSize: 13, color: colors.text },
    boton: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 15, alignItems: "center" },
    botonTxt: { color: "#fff", fontWeight: "800", fontSize: 15 },
    borrar: { flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center", paddingVertical: 12 },
    borrarTxt: { color: "#B3261E", fontWeight: "700" },
}));