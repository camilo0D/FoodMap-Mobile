import { useCallback, useState } from "react";
import { ActivityIndicator, Linking, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import PantallaHeader from "../../components/PantallaHeader";
import { API_URL } from "../../services/api";
import { getEnlaceReporte, getResumenMes, mensajeError, ResumenMes } from "../../services/negocio";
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

const ALTO = 120;

export default function ReportesScreen() {
    const styles = useStyles();
    const colors = useColors();
    const [mes, setMes] = useState(mesActual());
    const [datos, setDatos] = useState<ResumenMes | null>(null);
    const [cargando, setCargando] = useState(true);
    const [generando, setGenerando] = useState(false);
    const [error, setError] = useState("");
    const [sel, setSel] = useState<number | null>(null);

    const esActual = mes === mesActual();

    const cargar = useCallback((m: string) => {
        setCargando(true);
        setError("");
        setSel(null);
        getResumenMes(m)
            .then(setDatos)
            .catch((e) => setError(mensajeError(e)))
            .finally(() => setCargando(false));
    }, []);

    useFocusEffect(useCallback(() => { cargar(mes); }, [mes, cargar]));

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

    const dias = datos?.por_dia ?? [];
    const maxDia = Math.max(1, ...dias.map((d) => Number(d.total)));
    const hayVentas = !!datos && datos.num_ventas > 0;
    const resultado = datos ? Number(datos.resultado) : 0;
    const diaSel = sel !== null ? dias.find((d) => d.dia === sel) : null;

    const barraH = (nombre: string, valor: number, max: number, texto: string, tono: string) => (
        <View key={nombre} style={styles.hFila}>
            <View style={styles.hCab}>
                <Text style={styles.hNombre} numberOfLines={1}>{nombre}</Text>
                <Text style={styles.hValor}>{texto}</Text>
            </View>
            <View style={styles.hPista}>
                <View style={[styles.hBarra, { width: `${Math.max(2, (valor / Math.max(1, max)) * 100)}%`, backgroundColor: tono }]} />
            </View>
        </View>
    );

    return (
        <SafeAreaView style={styles.container} edges={["top"]}>
            <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg, paddingBottom: 120 }}>
                <PantallaHeader titulo="Reportes" subtitulo="Cómo le fue a tu negocio" />

                <View style={styles.mesFila}>
                    <Pressable style={styles.flecha} onPress={() => setMes(moverMes(mes, -1))} hitSlop={8}>
                        <Ionicons name="chevron-back" size={20} color={colors.text} />
                    </Pressable>
                    <Text style={styles.mesTxt}>{etiquetaMes(mes)}</Text>
                    <Pressable style={[styles.flecha, esActual && { opacity: 0.3 }]} onPress={() => setMes(moverMes(mes, 1))} disabled={esActual} hitSlop={8}>
                        <Ionicons name="chevron-forward" size={20} color={colors.text} />
                    </Pressable>
                </View>

                {cargando && <ActivityIndicator style={{ marginTop: spacing.lg }} />}
                {!!error && <Text style={styles.error}>{error}</Text>}

                {!cargando && datos && (
                    <>
                        <View style={styles.kpis}>
                            <View style={styles.kpi}>
                                <Text style={styles.kpiLbl}>Vendido</Text>
                                <Text style={styles.kpiNum}>{precioCOP(datos.total_vendido)}</Text>
                                <Text style={styles.kpiSub}>{datos.num_ventas} ventas</Text>
                            </View>
                            <View style={styles.kpi}>
                                <Text style={styles.kpiLbl}>Gastos</Text>
                                <Text style={styles.kpiNum}>{precioCOP(datos.total_gastos)}</Text>
                                <Text style={styles.kpiSub}>del mes</Text>
                            </View>
                        </View>
                        <View style={[styles.resultado, { borderColor: resultado >= 0 ? "#1F7A44" : "#B3261E" }]}>
                            <Text style={styles.kpiLbl}>Resultado del mes</Text>
                            <Text style={[styles.resNum, { color: resultado >= 0 ? "#1F7A44" : "#B3261E" }]}>
                                {resultado < 0 ? "- " : ""}{precioCOP(Math.abs(resultado))}
                            </Text>
                            <Text style={styles.kpiSub}>Vendido menos gastos · ticket promedio {precioCOP(datos.ticket_promedio)}</Text>
                        </View>

                        {!hayVentas && <Text style={styles.vacio}>Todavía no hay ventas cobradas en este mes.</Text>}

                        {hayVentas && (
                            <View style={styles.tarjeta}>
                                <Text style={styles.titulo}>Ventas por día</Text>
                                <Text style={styles.nota}>
                                    {diaSel ? `Día ${diaSel.dia}: ${precioCOP(diaSel.total)}` : "Toca una barra para ver el valor de ese día."}
                                </Text>
                                <View style={styles.barras}>
                                    {dias.map((d) => {
                                        const alto = Number(d.total) > 0 ? Math.max(3, (Number(d.total) / maxDia) * ALTO) : 0;
                                        const activa = sel === d.dia;
                                        return (
                                            <Pressable key={d.dia} style={styles.col} onPress={() => setSel(activa ? null : d.dia)}>
                                                <View style={{ height: alto, backgroundColor: colors.primary, opacity: sel === null || activa ? 1 : 0.4, borderTopLeftRadius: 3, borderTopRightRadius: 3 }} />
                                            </Pressable>
                                        );
                                    })}
                                </View>
                                <View style={styles.eje}>
                                    {[1, Math.round(dias.length / 4), Math.round(dias.length / 2), Math.round((dias.length * 3) / 4), dias.length].map((n) => (
                                        <Text key={n} style={styles.ejeTxt}>{n}</Text>
                                    ))}
                                </View>
                            </View>
                        )}

                        {hayVentas && (
                            <View style={styles.tarjeta}>
                                <Text style={styles.titulo}>Cómo te pagaron</Text>
                                {barraH("Efectivo", Number(datos.efectivo), Number(datos.efectivo) + Number(datos.transferencia), precioCOP(datos.efectivo), colors.primary)}
                                {barraH("Transferencia", Number(datos.transferencia), Number(datos.efectivo) + Number(datos.transferencia), precioCOP(datos.transferencia), colors.primary)}
                                <Text style={styles.nota}>Propinas {precioCOP(datos.propinas)} · domicilios {precioCOP(datos.envios)}</Text>
                            </View>
                        )}

                        {datos.top_productos.length > 0 && (
                            <View style={styles.tarjeta}>
                                <Text style={styles.titulo}>Lo más vendido</Text>
                                {datos.top_productos.slice(0, 5).map((p) =>
                                    barraH(p.nombre, p.cantidad, datos.top_productos[0].cantidad, `${p.cantidad} uds`, colors.primary)
                                )}
                            </View>
                        )}

                        {datos.gastos_categoria.length > 0 && (
                            <View style={styles.tarjeta}>
                                <Text style={styles.titulo}>En qué se fue el dinero</Text>
                                {datos.gastos_categoria.map((g) =>
                                    barraH(g.categoria, Number(g.total), Number(datos.gastos_categoria[0].total), precioCOP(g.total), colors.textMuted)
                                )}
                            </View>
                        )}
                    </>
                )}
            </ScrollView>

            <View style={styles.barra}>
                <Pressable style={[styles.boton, generando && { opacity: 0.6 }]} onPress={descargar} disabled={generando}>
                    {generando ? <ActivityIndicator color="#fff" /> : (
                        <>
                            <Ionicons name="download-outline" size={20} color="#fff" />
                            <Text style={styles.botonTxt}>Descargar PDF de {etiquetaMes(mes)}</Text>
                        </>
                    )}
                </Pressable>
            </View>
        </SafeAreaView>
    );
}

const useStyles = themed((colors) => ({
    container: { flex: 1, backgroundColor: colors.background },
    mesFila: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    flecha: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border },
    mesTxt: { fontSize: 18, fontWeight: "800", color: colors.text },
    error: { color: "#B3261E", fontSize: 13, fontWeight: "600" },
    vacio: { textAlign: "center", color: colors.textMuted, fontSize: 14, paddingVertical: spacing.lg },
    kpis: { flexDirection: "row", gap: spacing.md },
    kpi: { flex: 1, backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, borderWidth: 1, borderColor: colors.border, gap: 2 },
    kpiLbl: { fontSize: 12, fontWeight: "700", color: colors.textMuted },
    kpiNum: { fontSize: 19, fontWeight: "800", color: colors.text },
    kpiSub: { fontSize: 12, color: colors.textMuted },
    resultado: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, borderWidth: 1.5, gap: 2 },
    resNum: { fontSize: 26, fontWeight: "800" },
    tarjeta: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md, borderWidth: 1, borderColor: colors.border },
    titulo: { fontSize: 15, fontWeight: "800", color: colors.text },
    nota: { fontSize: 12, color: colors.textMuted },
    barras: { flexDirection: "row", alignItems: "flex-end", height: 120, gap: 2, borderBottomWidth: 1, borderBottomColor: colors.border },
    col: { flex: 1, height: 120, justifyContent: "flex-end" },
    eje: { flexDirection: "row", justifyContent: "space-between" },
    ejeTxt: { fontSize: 11, color: colors.textMuted },
    hFila: { gap: 4 },
    hCab: { flexDirection: "row", justifyContent: "space-between", gap: spacing.md },
    hNombre: { flex: 1, fontSize: 13, color: colors.text },
    hValor: { fontSize: 13, fontWeight: "700", color: colors.text },
    hPista: { height: 8, borderRadius: 4, backgroundColor: colors.border, overflow: "hidden" },
    hBarra: { height: 8, borderRadius: 4 },
    barra: { position: "absolute", left: 0, right: 0, bottom: 0, padding: spacing.lg, backgroundColor: colors.background, borderTopWidth: 1, borderTopColor: colors.border },
    boton: { flexDirection: "row", gap: 8, backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 15, alignItems: "center", justifyContent: "center" },
    botonTxt: { color: "#fff", fontWeight: "800", fontSize: 15 },
}));