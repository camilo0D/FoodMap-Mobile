import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import PantallaHeader from "../../components/PantallaHeader";
import TextField from "../../components/TextField";
import { MedioPago, mensajeError, pagarVenta, Venta } from "../../services/negocio";
import { precioCOP } from "../../utils/format";
import { radius, spacing, themed, useColors } from "../../theme";

const aNum = (v: string) => {
    const n = Number(v.replace(",", ".").trim());
    return Number.isFinite(n) && n > 0 ? n : 0;
};

export default function CobrarScreen() {
    const styles = useStyles();
    const colors = useColors();
    const navigation = useNavigation<any>();
    const route = useRoute<any>();
    const venta: Venta = route.params.venta;

    const [medio, setMedio] = useState<MedioPago>("efectivo");
    const [propinaTxt, setPropinaTxt] = useState("");
    const [recibidoTxt, setRecibidoTxt] = useState("");
    const [pagando, setPagando] = useState(false);
    const [error, setError] = useState("");
    const [pagada, setPagada] = useState<Venta | null>(null);

    const base = Number(venta.subtotal) + Number(venta.costo_envio);
    const propina = aNum(propinaTxt);
    const total = base + propina;
    const recibido = aNum(recibidoTxt);
    const cambio = recibido - total;

    const cobrar = async () => {
        if (medio === "efectivo" && recibido > 0 && recibido < total) {
            setError("El efectivo recibido no alcanza para el total.");
            return;
        }
        setPagando(true);
        setError("");
        try {
            setPagada(
                await pagarVenta(venta.id, {
                    medio_pago: medio,
                    propina: String(propina),
                    efectivo_recibido: medio === "efectivo" && recibido > 0 ? String(recibido) : undefined,
                })
            );
        } catch (e) {
            setError(mensajeError(e));
        } finally {
            setPagando(false);
        }
    };

    if (pagada) {
        return (
            <SafeAreaView style={styles.container} edges={["top"]}>
                <View style={styles.exito}>
                    <View style={styles.check}><Ionicons name="checkmark" size={44} color="#fff" /></View>
                    <Text style={styles.exitoTitulo}>¡Venta cobrada!</Text>
                    <Text style={styles.exitoTotal}>{precioCOP(pagada.total)}</Text>
                    {pagada.medio_pago === "efectivo" && Number(pagada.cambio) > 0 && (
                        <View style={styles.cambioCaja}>
                            <Text style={styles.cambioLbl}>Devuelve de cambio</Text>
                            <Text style={styles.cambioNum}>{precioCOP(pagada.cambio)}</Text>
                        </View>
                    )}
                    <Pressable
                        style={styles.boton}
                        onPress={() => navigation.reset({ index: 2, routes: [{ name: "Tabs" }, { name: "Ventas" }, { name: "VentaForm", params: {} }] })}
                    >
                        <Text style={styles.botonTxt}>Nueva venta</Text>
                    </Pressable>
                    <Pressable onPress={() => navigation.navigate("Ventas")}>
                        <Text style={styles.link}>Volver a ventas</Text>
                    </Pressable>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={["top"]}>
            <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg }} keyboardShouldPersistTaps="handled">
                <PantallaHeader titulo={`Cobrar venta #${venta.numero}`} />

                <View style={styles.totalCaja}>
                    <Text style={styles.totalLbl}>Total a cobrar</Text>
                    <Text style={styles.totalNum}>{precioCOP(total)}</Text>
                    {(propina > 0 || Number(venta.costo_envio) > 0) && (
                        <Text style={styles.totalDetalle}>
                            Productos {precioCOP(venta.subtotal)}
                            {Number(venta.costo_envio) > 0 ? ` + domicilio ${precioCOP(venta.costo_envio)}` : ""}
                            {propina > 0 ? ` + propina ${precioCOP(propina)}` : ""}
                        </Text>
                    )}
                </View>

                <Text style={styles.seccion}>Medio de pago</Text>
                <View style={styles.medios}>
                    {([["efectivo", "Efectivo", "cash-outline"], ["transferencia", "Transferencia / Nequi", "phone-portrait-outline"]] as [MedioPago, string, keyof typeof Ionicons.glyphMap][]).map(([id, label, icono]) => (
                        <Pressable key={id} onPress={() => setMedio(id)} style={[styles.medio, medio === id && styles.medioActivo]}>
                            <Ionicons name={icono} size={20} color={medio === id ? "#fff" : colors.textMuted} />
                            <Text style={[styles.medioTxt, medio === id && { color: "#fff" }]}>{label}</Text>
                        </Pressable>
                    ))}
                </View>

                <Text style={styles.seccion}>Propina (opcional)</Text>
                <View style={styles.chips}>
                    {[["Sin propina", 0], ["5%", 0.05], ["10%", 0.1]].map(([label, p]) => {
                        const valor = Math.round(Number(venta.subtotal) * Number(p));
                        const activo = propina === valor;
                        return (
                            <Pressable key={String(label)} onPress={() => setPropinaTxt(valor ? String(valor) : "")} style={[styles.chip, activo && styles.chipActivo]}>
                                <Text style={[styles.chipTxt, activo && { color: "#fff" }]}>{label}</Text>
                            </Pressable>
                        );
                    })}
                </View>
                <TextField label="Otro valor" icono="heart-outline" value={propinaTxt} onChangeText={setPropinaTxt} keyboardType="decimal-pad" placeholder="0" />

                {medio === "efectivo" && (
                    <>
                        <Text style={styles.seccion}>Efectivo recibido</Text>
                        <View style={styles.chips}>
                            <Pressable style={styles.chip} onPress={() => setRecibidoTxt(String(total))}>
                                <Text style={styles.chipTxt}>Exacto</Text>
                            </Pressable>
                            {[20000, 50000, 100000].filter((v) => v >= total).slice(0, 3).map((v) => (
                                <Pressable key={v} style={styles.chip} onPress={() => setRecibidoTxt(String(v))}>
                                    <Text style={styles.chipTxt}>{precioCOP(v)}</Text>
                                </Pressable>
                            ))}
                        </View>
                        <TextField label="Con cuánto paga" icono="cash-outline" value={recibidoTxt} onChangeText={setRecibidoTxt} keyboardType="decimal-pad" placeholder={String(total)} />
                        {recibido > 0 && (
                            <Text style={[styles.cambio, { color: cambio >= 0 ? "#1F7A44" : "#B3261E" }]}>
                                {cambio >= 0 ? `Cambio: ${precioCOP(cambio)}` : `Faltan ${precioCOP(-cambio)}`}
                            </Text>
                        )}
                    </>
                )}

                {!!error && <Text style={styles.error}>{error}</Text>}

                <Pressable style={[styles.boton, pagando && { opacity: 0.6 }]} onPress={cobrar} disabled={pagando}>
                    {pagando ? <ActivityIndicator color="#fff" /> : <Text style={styles.botonTxt}>Confirmar cobro</Text>}
                </Pressable>
            </ScrollView>
        </SafeAreaView>
    );
}

const useStyles = themed((colors) => ({
    container: { flex: 1, backgroundColor: colors.background },
    totalCaja: { backgroundColor: colors.primary, borderRadius: 28, padding: spacing.xl, alignItems: "center", gap: 4 },
    totalLbl: { color: "rgba(255,255,255,0.9)", fontSize: 13, fontWeight: "600" },
    totalNum: { color: "#fff", fontSize: 38, fontWeight: "800" },
    totalDetalle: { color: "rgba(255,255,255,0.9)", fontSize: 12, textAlign: "center" },
    seccion: { fontSize: 16, fontWeight: "800", color: colors.text },
    medios: { flexDirection: "row", gap: spacing.md },
    medio: { flex: 1, flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface, borderRadius: radius.md, paddingVertical: 14, borderWidth: 1, borderColor: colors.border },
    medioActivo: { backgroundColor: colors.primary, borderColor: colors.primary },
    medioTxt: { fontSize: 13, fontWeight: "700", color: colors.textMuted },
    chips: { flexDirection: "row", gap: spacing.sm, flexWrap: "wrap" },
    chip: { backgroundColor: colors.surface, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 9, borderWidth: 1, borderColor: colors.border },
    chipActivo: { backgroundColor: colors.primary, borderColor: colors.primary },
    chipTxt: { color: colors.text, fontSize: 13, fontWeight: "600" },
    cambio: { fontSize: 18, fontWeight: "800", textAlign: "center" },
    error: { color: "#B3261E", fontSize: 13, fontWeight: "600" },
    boton: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 15, alignItems: "center", alignSelf: "stretch" },
    botonTxt: { color: "#fff", fontWeight: "800", fontSize: 15 },
    exito: { flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.md, padding: spacing.xl },
    check: { width: 84, height: 84, borderRadius: 42, backgroundColor: "#2E9E5B", alignItems: "center", justifyContent: "center" },
    exitoTitulo: { fontSize: 24, fontWeight: "800", color: colors.text },
    exitoTotal: { fontSize: 36, fontWeight: "800", color: colors.primary },
    cambioCaja: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, alignItems: "center", borderWidth: 1, borderColor: colors.border, alignSelf: "stretch" },
    cambioLbl: { fontSize: 13, color: colors.textMuted },
    cambioNum: { fontSize: 28, fontWeight: "800", color: colors.text },
    link: { color: colors.primary, fontWeight: "700", marginTop: spacing.sm },
}));