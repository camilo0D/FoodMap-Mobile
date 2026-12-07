import { useCallback, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { Caja, getCaja, getProductosNegocio, ProductoNegocio, ResumenInventario } from "../../services/negocio";
import { precioCOP } from "../../utils/format";
import { radius, spacing, themed, useColors } from "../../theme";

export default function AdministrarScreen() {
    const styles = useStyles();
    const colors = useColors();
    const navigation = useNavigation<any>();
    const [resumen, setResumen] = useState<ResumenInventario | null>(null);
    const [alertas, setAlertas] = useState<ProductoNegocio[]>([]);
    const [caja, setCaja] = useState<Caja | null>(null);

    useFocusEffect(
        useCallback(() => {
            getProductosNegocio()
                .then((d) => { setResumen(d.resumen); setAlertas(d.productos.filter((p) => p.agotado || p.bajo).slice(0, 4)); })
                .catch(() => { });
            getCaja().then(setCaja).catch(() => { });
        }, [])
    );

    return (
        <SafeAreaView style={styles.container} edges={["top"]}>
            <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg }}>
                <View style={styles.hero}>
                    <View style={styles.burbuja} />
                    <Text style={styles.heroTitulo}>Administra tu negocio</Text>
                    <Text style={styles.heroTexto}>Tus datos, tus productos y tus existencias en un solo lugar.</Text>
                    {resumen && resumen.con_control > 0 && (
                        <View style={styles.heroValor}>
                            <Text style={styles.heroValorLbl}>Valor del inventario</Text>
                            <Text style={styles.heroValorNum}>{precioCOP(resumen.valor_inventario)}</Text>
                        </View>
                    )}
                </View>

                {alertas.length > 0 && (
                    <View style={styles.alertas}>
                        <View style={styles.alertasCab}>
                            <Ionicons name="warning" size={16} color="#C77700" />
                            <Text style={styles.alertasTitulo}>Necesitan atención</Text>
                        </View>
                        {alertas.map((p) => (
                            <Pressable key={p.id} style={styles.alerta} onPress={() => navigation.navigate("ProductoInventario", { producto: p })}>
                                <Text style={styles.alertaNombre} numberOfLines={1}>{p.nombre}</Text>
                                <Text style={[styles.alertaEstado, { color: p.agotado ? "#B3261E" : "#C77700" }]}>
                                    {p.agotado ? "Agotado" : `Quedan ${Number(p.cantidad)} ${p.unidad}`}
                                </Text>
                            </Pressable>
                        ))}
                    </View>
                )}

                <Text style={styles.seccion}>Tu negocio</Text>
                <Pressable style={styles.modulo} onPress={() => navigation.navigate("Ventas")}>
                    <View style={styles.moduloIcono}><Ionicons name="cash-outline" size={22} color={colors.primary} /></View>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.moduloTitulo}>Ventas y caja</Text>
                        <Text style={styles.moduloTexto}>
                            {caja ? `Caja abierta · ${precioCOP(caja.total_vendido)} vendido` : "Abre tu caja y registra tus ventas."}
                        </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                </Pressable>
                <Pressable style={styles.modulo} onPress={() => navigation.navigate("Clientes")}>
                    <View style={styles.moduloIcono}><Ionicons name="people-outline" size={22} color={colors.primary} /></View>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.moduloTitulo}>Clientes</Text>
                        <Text style={styles.moduloTexto}>Tus clientes frecuentes, sus direcciones y cumpleaños.</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                </Pressable>
                <Pressable style={styles.modulo} onPress={() => navigation.navigate("Gastos")}>
                    <View style={styles.moduloIcono}><Ionicons name="wallet-outline" size={22} color={colors.primary} /></View>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.moduloTitulo}>Gastos</Text>
                        <Text style={styles.moduloTexto}>Controla lo que sale de tu negocio cada mes.</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                </Pressable>
                <Pressable style={styles.modulo} onPress={() => navigation.navigate("Negocio")}>
                    <View style={styles.moduloIcono}><Ionicons name="business-outline" size={22} color={colors.primary} /></View>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.moduloTitulo}>Datos del negocio</Text>
                        <Text style={styles.moduloTexto}>Razón social, NIT, contacto y mensaje de tus reportes.</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                </Pressable>
                <Pressable style={styles.modulo} onPress={() => navigation.navigate("Inventario")}>
                    <View style={styles.moduloIcono}><Ionicons name="cube-outline" size={22} color={colors.primary} /></View>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.moduloTitulo}>Productos e inventario</Text>
                        <Text style={styles.moduloTexto}>
                            {resumen ? `${resumen.total} productos · ${resumen.agotados} agotados · ${resumen.bajos} por agotarse` : "Existencias, entradas y salidas."}
                        </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                </Pressable>

                <Pressable style={styles.modulo} onPress={() => navigation.navigate("Reportes")}>
                    <View style={styles.moduloIcono}><Ionicons name="document-text-outline" size={22} color={colors.primary} /></View>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.moduloTitulo}>Reportes en PDF</Text>
                        <Text style={styles.moduloTexto}>El resumen de cada mes, listo para descargar.</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                </Pressable>

                <Pressable style={styles.modulo} onPress={() => navigation.navigate("Empleados")}>
                    <View style={styles.moduloIcono}><Ionicons name="id-card-outline" size={22} color={colors.primary} /></View>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.moduloTitulo}>Empleados</Text>
                        <Text style={styles.moduloTexto}>Crea cuentas para tu equipo y decide qué puede hacer cada uno.</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                </Pressable>
            </ScrollView>
        </SafeAreaView>
    );
}

const useStyles = themed((colors) => ({
    container: { flex: 1, backgroundColor: colors.background },
    hero: { backgroundColor: colors.primary, borderRadius: 28, padding: spacing.xl, gap: spacing.sm, overflow: "hidden" },
    burbuja: { position: "absolute", width: 180, height: 180, borderRadius: 90, backgroundColor: "rgba(255,255,255,0.13)", top: -60, right: -50 },
    heroTitulo: { color: "#fff", fontSize: 26, fontWeight: "800" },
    heroTexto: { color: "rgba(255,255,255,0.92)", fontSize: 14, lineHeight: 20 },
    heroValor: { marginTop: spacing.sm, backgroundColor: "rgba(255,255,255,0.2)", borderRadius: radius.md, padding: spacing.md },
    heroValorLbl: { color: "rgba(255,255,255,0.9)", fontSize: 12, fontWeight: "600" },
    heroValorNum: { color: "#fff", fontSize: 22, fontWeight: "800" },
    alertas: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm, borderWidth: 1, borderColor: "#C77700" },
    alertasCab: { flexDirection: "row", alignItems: "center", gap: 6 },
    alertasTitulo: { fontSize: 14, fontWeight: "800", color: colors.text },
    alerta: { flexDirection: "row", justifyContent: "space-between", gap: spacing.md, paddingVertical: 4 },
    alertaNombre: { flex: 1, color: colors.text, fontSize: 14 },
    alertaEstado: { fontSize: 13, fontWeight: "800" },
    seccion: { fontSize: 18, fontWeight: "800", color: colors.text, marginTop: spacing.sm },
    modulo: { flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
    moduloIcono: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" },
    moduloTitulo: { fontSize: 15, fontWeight: "800", color: colors.text },
    moduloTexto: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
}));
