import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import PantallaHeader from "../../components/PantallaHeader";
import TextField from "../../components/TextField";
import {
    actualizarVenta, anularVenta, Cliente, crearVenta, DatosVenta, getClientes, getProductosNegocio, getVenta,
    mensajeError, ProductoNegocio, TipoVenta, Venta,
} from "../../services/negocio";
import { precioCOP } from "../../utils/format";
import { radius, spacing, themed, useColors } from "../../theme";

const TIPOS: { id: TipoVenta; label: string; icono: keyof typeof Ionicons.glyphMap }[] = [
    { id: "mostrador", label: "Mostrador", icono: "storefront-outline" },
    { id: "mesa", label: "Mesa", icono: "restaurant-outline" },
    { id: "domicilio", label: "Domicilio", icono: "bicycle-outline" },
];

const aNum = (v: string) => {
    const n = Number(v.replace(",", ".").trim());
    return Number.isFinite(n) && n > 0 ? n : 0;
};

export default function VentaFormScreen() {
    const styles = useStyles();
    const colors = useColors();
    const navigation = useNavigation<any>();
    const route = useRoute<any>();
    const id: string | undefined = route.params?.id;

    const [venta, setVenta] = useState<Venta | null>(null);
    const [productos, setProductos] = useState<ProductoNegocio[]>([]);
    const [cargando, setCargando] = useState(true);
    const [tipo, setTipo] = useState<TipoVenta>("mostrador");
    const [mesa, setMesa] = useState("");
    const [nombre, setNombre] = useState("");
    const [telefono, setTelefono] = useState("");
    const [direccion, setDireccion] = useState("");
    const [envio, setEnvio] = useState("");
    const [nota, setNota] = useState("");
    const [cant, setCant] = useState<Record<string, number>>({});
    const [ocupado, setOcupado] = useState(false);
    const [error, setError] = useState("");
    const [confirmaAnular, setConfirmaAnular] = useState(false);
    const [cliente, setCliente] = useState<Cliente | null>(null);
    const [clienteId, setClienteId] = useState<string | null>(null);
    const [busca, setBusca] = useState("");
    const [sugeridos, setSugeridos] = useState<Cliente[]>([]);

    useEffect(() => {
        (async () => {
            try {
                const [p, v] = await Promise.all([getProductosNegocio(), id ? getVenta(id) : Promise.resolve(null)]);
                setProductos(p.productos);
                if (v) {
                    setVenta(v);
                    setTipo(v.tipo);
                    setMesa(v.mesa);
                    setNombre(v.cliente_nombre);
                    setTelefono(v.cliente_telefono);
                    setDireccion(v.direccion_entrega);
                    setEnvio(Number(v.costo_envio) ? String(Number(v.costo_envio)) : "");
                    setNota(v.nota);
                    setClienteId(v.cliente_id);
                    const c: Record<string, number> = {};
                    v.items?.forEach((i) => { if (i.plato_id) c[i.plato_id] = i.cantidad; });
                    setCant(c);
                }
            } catch (e) {
                setError(mensajeError(e));
            } finally {
                setCargando(false);
            }
        })();
    }, [id]);

    const soloLectura = !!venta && venta.situacion !== "abierta";

    useEffect(() => {
        if (busca.trim().length < 2) { setSugeridos([]); return; }
        const t = setTimeout(() => { getClientes(busca.trim()).then((d) => setSugeridos(d.slice(0, 4))).catch(() => { }); }, 300);
        return () => clearTimeout(t);
    }, [busca]);

    const elegirCliente = (c: Cliente) => {
        setCliente(c);
        setClienteId(c.id);
        setBusca("");
        setSugeridos([]);
        if (!nombre.trim()) setNombre(c.nombre);
        if (!telefono.trim()) setTelefono(c.telefono);
        if (!direccion.trim() && c.direcciones[0]) setDireccion(c.direcciones[0]);
    };

    const quitarCliente = () => { setCliente(null); setClienteId(null); };

    const lista = useMemo(
        () => productos.filter((p) => (p.disponible && !p.agotado) || (cant[p.id] ?? 0) > 0),
        [productos, cant]
    );

    const subtotal = productos.reduce((s, p) => s + Number(p.precio) * (cant[p.id] ?? 0), 0);
    const costoEnvio = tipo === "domicilio" ? aNum(envio) : 0;
    const total = subtotal + costoEnvio;
    const unidades = Object.values(cant).reduce((a, b) => a + b, 0);

    const cambiar = (pid: string, delta: number) =>
        setCant((c) => {
            const n = Math.max(0, (c[pid] ?? 0) + delta);
            const { [pid]: _, ...resto } = c;
            return n > 0 ? { ...resto, [pid]: n } : resto;
        });

    const datos = (): DatosVenta => ({
        tipo,
        mesa: mesa.trim(),
        cliente_nombre: nombre.trim(),
        cliente_telefono: telefono.trim(),
        direccion_entrega: direccion.trim(),
        nota: nota.trim(),
        costo_envio: String(costoEnvio),
        cliente_id: clienteId,
        items: Object.entries(cant).map(([plato_id, cantidad]) => ({ plato_id, cantidad })),
    });

    const guardar = async (): Promise<Venta | null> => {
        if (unidades === 0) { setError("Agrega al menos un producto."); return null; }
        if (tipo === "mesa" && !mesa.trim()) { setError("Indica la mesa."); return null; }
        if (tipo === "domicilio" && !direccion.trim()) { setError("Indica la dirección de entrega."); return null; }
        setOcupado(true);
        setError("");
        try {
            const v = venta ? await actualizarVenta(venta.id, datos()) : await crearVenta(datos());
            setVenta(v); // si vuelves desde Cobrar, los siguientes guardados editan esta misma cuenta
            return v;
        } catch (e) {
            setError(mensajeError(e));
            return null;
        } finally {
            setOcupado(false);
        }
    };

    const guardarCuenta = async () => {
        if (await guardar()) navigation.goBack();
    };

    const cobrar = async () => {
        const v = await guardar();
        if (v) navigation.navigate("Cobrar", { venta: v });
    };

    const anular = async () => {
        if (!venta) return;
        if (!confirmaAnular) { setConfirmaAnular(true); return; }
        setOcupado(true);
        try {
            await anularVenta(venta.id);
            navigation.goBack();
        } catch (e) {
            setError(mensajeError(e));
            setConfirmaAnular(false);
        } finally {
            setOcupado(false);
        }
    };

    if (cargando) {
        return <SafeAreaView style={styles.container}><ActivityIndicator style={{ marginTop: 80 }} /></SafeAreaView>;
    }

    return (
        <SafeAreaView style={styles.container} edges={["top"]}>
            <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg, paddingBottom: 140 }} keyboardShouldPersistTaps="handled">
                <PantallaHeader
                    titulo={venta ? `Venta #${venta.numero}` : "Nueva venta"}
                    subtitulo={venta ? (venta.situacion === "abierta" ? "Cuenta abierta" : venta.situacion === "pagada" ? "Pagada" : "Anulada") : undefined}
                />

                {!soloLectura && (
                    <>
                        <View style={styles.tipos}>
                            {TIPOS.map((t) => (
                                <Pressable key={t.id} onPress={() => setTipo(t.id)} style={[styles.tipo, tipo === t.id && styles.tipoActivo]}>
                                    <Ionicons name={t.icono} size={18} color={tipo === t.id ? "#fff" : colors.textMuted} />
                                    <Text style={[styles.tipoTxt, tipo === t.id && { color: "#fff" }]}>{t.label}</Text>
                                </Pressable>
                            ))}
                        </View>

                        {clienteId ? (
                            <View style={styles.clienteSel}>
                                <Ionicons name="person-circle-outline" size={22} color={colors.primary} />
                                <Text style={styles.nombre} numberOfLines={1}>{cliente?.nombre ?? "Cliente guardado"}</Text>
                                <Pressable onPress={quitarCliente} hitSlop={8}><Ionicons name="close-circle" size={20} color={colors.textMuted} /></Pressable>
                            </View>
                        ) : (
                            <>
                                <TextField label="Cliente (opcional)" icono="search-outline" value={busca} onChangeText={setBusca} placeholder="Buscar por nombre o teléfono" />
                                {sugeridos.map((c) => (
                                    <Pressable key={c.id} style={styles.sugerido} onPress={() => elegirCliente(c)}>
                                        <Text style={styles.nombre} numberOfLines={1}>{c.nombre}</Text>
                                        <Text style={styles.sub}>{c.telefono || "Sin teléfono"}</Text>
                                    </Pressable>
                                ))}
                            </>
                        )}

                        {tipo === "mesa" && <TextField label="Mesa" icono="grid-outline" value={mesa} onChangeText={setMesa} placeholder="Ej: 4" />}
                        {tipo === "domicilio" && (
                            <>
                                <TextField label="Nombre del cliente" icono="person-outline" value={nombre} onChangeText={setNombre} autoCapitalize="words" />
                                <TextField label="Teléfono" icono="call-outline" value={telefono} onChangeText={setTelefono} keyboardType="phone-pad" />
                                <TextField label="Dirección de entrega" icono="location-outline" value={direccion} onChangeText={setDireccion} autoCapitalize="sentences" />
                                <TextField label="Costo del domicilio" icono="bicycle-outline" value={envio} onChangeText={setEnvio} keyboardType="decimal-pad" placeholder="0" />
                            </>
                        )}
                    </>
                )}

                <Text style={styles.seccion}>{soloLectura ? "Productos" : "Elige los productos"}</Text>
                {soloLectura ? (
                    venta?.items?.map((i, k) => (
                        <View key={k} style={styles.lineaLectura}>
                            <Text style={styles.nombre}>{i.cantidad} × {i.nombre}</Text>
                            <Text style={styles.nombre}>{precioCOP(i.subtotal)}</Text>
                        </View>
                    ))
                ) : lista.length === 0 ? (
                    <Text style={styles.sub}>No tienes productos disponibles. Agrégalos en la pestaña Menú.</Text>
                ) : (
                    lista.map((p) => {
                        const n = cant[p.id] ?? 0;
                        return (
                            <View key={p.id} style={[styles.fila, n > 0 && styles.filaActiva]}>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.nombre} numberOfLines={1}>{p.nombre}</Text>
                                    <Text style={styles.sub}>
                                        {precioCOP(p.precio)}
                                        {p.controla_stock ? ` · quedan ${Number(p.cantidad)}` : ""}
                                    </Text>
                                </View>
                                {n > 0 && (
                                    <>
                                        <Pressable style={styles.mas} onPress={() => cambiar(p.id, -1)} hitSlop={6}>
                                            <Ionicons name="remove" size={18} color={colors.primary} />
                                        </Pressable>
                                        <Text style={styles.cantidad}>{n}</Text>
                                    </>
                                )}
                                <Pressable style={[styles.mas, styles.masLleno]} onPress={() => cambiar(p.id, 1)} hitSlop={6}>
                                    <Ionicons name="add" size={18} color="#fff" />
                                </Pressable>
                            </View>
                        );
                    })
                )}

                {!soloLectura && <TextField label="Nota (opcional)" icono="create-outline" value={nota} onChangeText={setNota} autoCapitalize="sentences" placeholder="Sin cebolla, para llevar…" />}

                {soloLectura && (
                    <View style={styles.resumen}>
                        {Number(venta!.costo_envio) > 0 && <View style={styles.lineaLectura}><Text style={styles.sub}>Domicilio</Text><Text style={styles.sub}>{precioCOP(venta!.costo_envio)}</Text></View>}
                        {Number(venta!.propina) > 0 && <View style={styles.lineaLectura}><Text style={styles.sub}>Propina</Text><Text style={styles.sub}>{precioCOP(venta!.propina)}</Text></View>}
                        <View style={styles.lineaLectura}><Text style={styles.totalTxt}>Total</Text><Text style={styles.totalTxt}>{precioCOP(venta!.total)}</Text></View>
                        {venta!.medio_pago === "efectivo" && <Text style={styles.sub}>Pagó {precioCOP(venta!.efectivo_recibido ?? venta!.total)} en efectivo · cambio {precioCOP(venta!.cambio)}</Text>}
                        {venta!.medio_pago === "transferencia" && <Text style={styles.sub}>Pagada por transferencia.</Text>}
                    </View>
                )}

                {!!error && <Text style={styles.error}>{error}</Text>}

                {(soloLectura ? venta!.situacion === "pagada" : !!venta) && (
                    <Pressable style={styles.anular} onPress={anular} disabled={ocupado}>
                        <Ionicons name="close-circle-outline" size={18} color="#B3261E" />
                        <Text style={styles.anularTxt}>{confirmaAnular ? "¿Seguro? Toca otra vez para anular" : "Anular venta"}</Text>
                    </Pressable>
                )}
            </ScrollView>

            {!soloLectura && (
                <View style={styles.barra}>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.sub}>{unidades} {unidades === 1 ? "producto" : "productos"}</Text>
                        <Text style={styles.barraTotal}>{precioCOP(total)}</Text>
                    </View>
                    <Pressable style={[styles.botonSec, ocupado && { opacity: 0.6 }]} onPress={guardarCuenta} disabled={ocupado}>
                        <Text style={styles.botonSecTxt}>Guardar</Text>
                    </Pressable>
                    <Pressable style={[styles.boton, ocupado && { opacity: 0.6 }]} onPress={cobrar} disabled={ocupado}>
                        {ocupado ? <ActivityIndicator color="#fff" /> : <Text style={styles.botonTxt}>Cobrar</Text>}
                    </Pressable>
                </View>
            )}
        </SafeAreaView>
    );
}

const useStyles = themed((colors) => ({
    container: { flex: 1, backgroundColor: colors.background },
    sub: { fontSize: 12, color: colors.textMuted },
    error: { color: "#B3261E", fontSize: 13, fontWeight: "600" },
    tipos: { flexDirection: "row", gap: spacing.sm },
    tipo: { flex: 1, flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface, borderRadius: radius.md, paddingVertical: 11, borderWidth: 1, borderColor: colors.border },
    tipoActivo: { backgroundColor: colors.primary, borderColor: colors.primary },
    clienteSel: { flexDirection: "row", alignItems: "center", gap: spacing.sm, backgroundColor: colors.primarySoft, borderRadius: radius.md, padding: spacing.md },
    sugerido: { backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
    tipoTxt: { fontSize: 13, fontWeight: "700", color: colors.textMuted },
    seccion: { fontSize: 17, fontWeight: "800", color: colors.text },
    fila: { flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
    filaActiva: { borderColor: colors.primary },
    nombre: { fontSize: 15, fontWeight: "700", color: colors.text },
    mas: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderColor: colors.primary },
    masLleno: { backgroundColor: colors.primary },
    cantidad: { minWidth: 22, textAlign: "center", fontSize: 16, fontWeight: "800", color: colors.text },
    lineaLectura: { flexDirection: "row", justifyContent: "space-between", gap: spacing.md },
    resumen: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm, borderWidth: 1, borderColor: colors.border },
    totalTxt: { fontSize: 17, fontWeight: "800", color: colors.text },
    anular: { flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center", paddingVertical: 12 },
    anularTxt: { color: "#B3261E", fontWeight: "700" },
    barra: {
        position: "absolute", left: 0, right: 0, bottom: 0, flexDirection: "row", alignItems: "center", gap: spacing.md,
        padding: spacing.lg, backgroundColor: colors.background, borderTopWidth: 1, borderTopColor: colors.border,
    },
    barraTotal: { fontSize: 20, fontWeight: "800", color: colors.text },
    boton: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 14, paddingHorizontal: 26 },
    botonTxt: { color: "#fff", fontWeight: "800", fontSize: 15 },
    botonSec: { borderWidth: 1.5, borderColor: colors.primary, borderRadius: radius.md, paddingVertical: 13, paddingHorizontal: 18 },
    botonSecTxt: { color: colors.primary, fontWeight: "800" },
}));