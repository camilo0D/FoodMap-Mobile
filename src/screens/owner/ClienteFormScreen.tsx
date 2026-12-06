import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import PantallaHeader from "../../components/PantallaHeader";
import TextField from "../../components/TextField";
import {
    actualizarCliente, borrarCliente, Cliente, crearCliente, DatosCliente, getCliente, mensajeError,
} from "../../services/negocio";
import { precioCOP } from "../../utils/format";
import { radius, spacing, themed, useColors } from "../../theme";

const FECHA = /^\d{4}-\d{2}-\d{2}$/;

export default function ClienteFormScreen() {
    const styles = useStyles();
    const colors = useColors();
    const navigation = useNavigation<any>();
    const route = useRoute<any>();
    const inicial: Cliente | undefined = route.params?.cliente;

    const [nombre, setNombre] = useState(inicial?.nombre ?? "");
    const [telefono, setTelefono] = useState(inicial?.telefono ?? "");
    const [direcciones, setDirecciones] = useState<string[]>(inicial?.direcciones?.length ? inicial.direcciones : [""]);
    const [notas, setNotas] = useState(inicial?.notas ?? "");
    const [cumple, setCumple] = useState(inicial?.cumpleanos ?? "");
    const [detalle, setDetalle] = useState<Cliente | null>(null);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState("");
    const [confirmaBorrar, setConfirmaBorrar] = useState(false);

    useEffect(() => {
        if (inicial) getCliente(inicial.id).then(setDetalle).catch(() => { });
    }, [inicial]);

    const cambiarDir = (i: number, v: string) => setDirecciones((d) => d.map((x, k) => (k === i ? v : x)));

    const guardar = async () => {
        if (!nombre.trim()) { setError("Escribe el nombre del cliente."); return; }
        if (cumple.trim() && !FECHA.test(cumple.trim())) { setError("El cumpleaños debe tener el formato AAAA-MM-DD, por ejemplo 1990-05-20."); return; }
        const datos: DatosCliente = {
            nombre: nombre.trim(),
            telefono: telefono.trim(),
            direcciones: direcciones.map((d) => d.trim()).filter(Boolean),
            notas: notas.trim(),
            cumpleanos: cumple.trim() || null,
        };
        setGuardando(true);
        setError("");
        try {
            if (inicial) await actualizarCliente(inicial.id, datos);
            else await crearCliente(datos);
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
            await borrarCliente(inicial.id);
            navigation.goBack();
        } catch (e) {
            setError(mensajeError(e));
            setConfirmaBorrar(false);
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={["top"]}>
            <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg }} keyboardShouldPersistTaps="handled">
                <PantallaHeader titulo={inicial ? "Editar cliente" : "Nuevo cliente"} />

                {inicial && (
                    <View style={styles.stats}>
                        <View style={styles.stat}><Text style={styles.statNum}>{detalle?.num_compras ?? inicial.num_compras ?? 0}</Text><Text style={styles.statLbl}>Compras</Text></View>
                        <View style={styles.stat}><Text style={styles.statNum}>{precioCOP(detalle?.total_comprado ?? inicial.total_comprado ?? 0)}</Text><Text style={styles.statLbl}>Total comprado</Text></View>
                    </View>
                )}

                <TextField label="Nombre" icono="person-outline" value={nombre} onChangeText={setNombre} autoCapitalize="words" />
                <TextField label="Teléfono" icono="call-outline" value={telefono} onChangeText={setTelefono} keyboardType="phone-pad" />

                <Text style={styles.seccion}>Direcciones</Text>
                {direcciones.map((d, i) => (
                    <View key={i} style={styles.dirFila}>
                        <View style={{ flex: 1 }}>
                            <TextField label={`Dirección ${i + 1}`} icono="location-outline" value={d} onChangeText={(v) => cambiarDir(i, v)} autoCapitalize="sentences" />
                        </View>
                        {direcciones.length > 1 && (
                            <Pressable style={styles.quitar} onPress={() => setDirecciones((x) => x.filter((_, k) => k !== i))} hitSlop={8}>
                                <Ionicons name="trash-outline" size={20} color="#B3261E" />
                            </Pressable>
                        )}
                    </View>
                ))}
                {direcciones.length < 5 && (
                    <Pressable style={styles.agregar} onPress={() => setDirecciones((d) => [...d, ""])}>
                        <Ionicons name="add-circle-outline" size={18} color={colors.primary} />
                        <Text style={styles.agregarTxt}>Agregar otra dirección</Text>
                    </Pressable>
                )}

                <TextField label="Cumpleaños (AAAA-MM-DD)" icono="gift-outline" value={cumple} onChangeText={setCumple} keyboardType="numbers-and-punctuation" placeholder="1990-05-20" />
                <TextField label="Notas" icono="create-outline" value={notas} onChangeText={setNotas} autoCapitalize="sentences" placeholder="Preferencias, alergias…" />

                {!!detalle?.ultimas_ventas?.length && (
                    <>
                        <Text style={styles.seccion}>Últimas compras</Text>
                        {detalle.ultimas_ventas.map((v) => (
                            <View key={v.id} style={styles.compra}>
                                <Text style={styles.compraTxt}>#{v.numero} · {v.tipo}</Text>
                                <Text style={styles.compraTxt}>{precioCOP(v.total)}</Text>
                            </View>
                        ))}
                    </>
                )}

                {!!error && <Text style={styles.error}>{error}</Text>}

                <Pressable style={[styles.boton, guardando && { opacity: 0.6 }]} onPress={guardar} disabled={guardando}>
                    {guardando ? <ActivityIndicator color="#fff" /> : <Text style={styles.botonTxt}>Guardar</Text>}
                </Pressable>

                {inicial && (
                    <Pressable style={styles.borrar} onPress={borrar}>
                        <Ionicons name="trash-outline" size={18} color="#B3261E" />
                        <Text style={styles.borrarTxt}>{confirmaBorrar ? "¿Seguro? Toca otra vez para borrar" : "Borrar cliente"}</Text>
                    </Pressable>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

const useStyles = themed((colors) => ({
    container: { flex: 1, backgroundColor: colors.background },
    error: { color: "#B3261E", fontSize: 13, fontWeight: "600" },
    seccion: { fontSize: 16, fontWeight: "800", color: colors.text },
    stats: { flexDirection: "row", gap: spacing.md },
    stat: { flex: 1, backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
    statNum: { fontSize: 18, fontWeight: "800", color: colors.text },
    statLbl: { fontSize: 12, color: colors.textMuted },
    dirFila: { flexDirection: "row", alignItems: "flex-end", gap: spacing.sm },
    quitar: { width: 44, height: 48, alignItems: "center", justifyContent: "center" },
    agregar: { flexDirection: "row", gap: 6, alignItems: "center" },
    agregarTxt: { color: colors.primary, fontWeight: "700" },
    compra: { flexDirection: "row", justifyContent: "space-between", backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
    compraTxt: { fontSize: 14, color: colors.text },
    boton: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 15, alignItems: "center" },
    botonTxt: { color: "#fff", fontWeight: "800", fontSize: 15 },
    borrar: { flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center", paddingVertical: 12 },
    borrarTxt: { color: "#B3261E", fontWeight: "700" },
}));