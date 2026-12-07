import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Switch, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import PantallaHeader from "../../components/PantallaHeader";
import TextField from "../../components/TextField";
import { actualizarEmpleado, borrarEmpleado, crearEmpleado, DatosEmpleado, Empleado, mensajeError } from "../../services/negocio";
import { radius, spacing, themed, useColors } from "../../theme";

export default function EmpleadoFormScreen() {
    const styles = useStyles();
    const colors = useColors();
    const navigation = useNavigation<any>();
    const route = useRoute<any>();
    const inicial: Empleado | undefined = route.params?.empleado;

    const [nombre, setNombre] = useState(inicial?.nombre ?? "");
    const [usuario, setUsuario] = useState(inicial?.username ?? "");
    const [clave, setClave] = useState("");
    const [vender, setVender] = useState(inicial?.puede_vender ?? true);
    const [gastos, setGastos] = useState(inicial?.puede_gastos_clientes ?? false);
    const [activo, setActivo] = useState(inicial?.activo ?? true);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState("");
    const [confirmaBorrar, setConfirmaBorrar] = useState(false);

    const guardar = async () => {
        if (!inicial && usuario.trim().length < 3) { setError("El usuario debe tener al menos 3 caracteres."); return; }
        if (!inicial && clave.length < 8) { setError("La contraseña debe tener al menos 8 caracteres."); return; }
        if (inicial && clave && clave.length < 8) { setError("La nueva contraseña debe tener al menos 8 caracteres."); return; }
        setGuardando(true);
        setError("");
        try {
            if (inicial) {
                const cambios: DatosEmpleado = { nombre: nombre.trim(), puede_vender: vender, puede_gastos_clientes: gastos, activo };
                if (clave) cambios.password = clave;
                await actualizarEmpleado(inicial.id, cambios);
            } else {
                await crearEmpleado({ username: usuario.trim(), nombre: nombre.trim(), password: clave, puede_vender: vender, puede_gastos_clientes: gastos });
            }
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
            await borrarEmpleado(inicial.id);
            navigation.goBack();
        } catch (e) {
            setError(mensajeError(e));
            setConfirmaBorrar(false);
        }
    };

    const permiso = (titulo: string, texto: string, valor: boolean, cambiar: (v: boolean) => void) => (
        <View style={styles.permiso}>
            <View style={{ flex: 1 }}>
                <Text style={styles.permisoTitulo}>{titulo}</Text>
                <Text style={styles.permisoTexto}>{texto}</Text>
            </View>
            <Switch value={valor} onValueChange={cambiar} trackColor={{ true: colors.primary }} />
        </View>
    );

    return (
        <SafeAreaView style={styles.container} edges={["top"]}>
            <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg }} keyboardShouldPersistTaps="handled">
                <PantallaHeader titulo={inicial ? "Editar empleado" : "Nuevo empleado"} />

                <TextField label="Nombre" icono="person-outline" value={nombre} onChangeText={setNombre} autoCapitalize="words" />
                <TextField label="Usuario para iniciar sesión" icono="at-outline" value={usuario} onChangeText={setUsuario} editable={!inicial} autoCorrect={false} />
                <TextField
                    label={inicial ? "Nueva contraseña (déjala vacía para no cambiarla)" : "Contraseña (mínimo 8 caracteres)"}
                    icono="lock-closed-outline" value={clave} onChangeText={setClave} secure autoCorrect={false}
                />

                <Text style={styles.seccion}>¿Qué puede hacer?</Text>
                {permiso("Vender y cobrar", "Abrir y cerrar la caja, tomar pedidos y cobrar. No puede anular ventas.", vender, setVender)}
                {permiso("Gastos y clientes", "Registrar gastos y administrar la libreta de clientes.", gastos, setGastos)}
                <Text style={styles.nota}>No ve reportes, costos, inventario ni los datos del negocio.</Text>

                {inicial && permiso("Cuenta activa", "Si la desactivas, no podrá iniciar sesión.", activo, setActivo)}

                {!!error && <Text style={styles.error}>{error}</Text>}

                <Pressable style={[styles.boton, guardando && { opacity: 0.6 }]} onPress={guardar} disabled={guardando}>
                    {guardando ? <ActivityIndicator color="#fff" /> : <Text style={styles.botonTxt}>Guardar</Text>}
                </Pressable>

                {inicial && (
                    <Pressable style={styles.borrar} onPress={borrar}>
                        <Ionicons name="trash-outline" size={18} color="#B3261E" />
                        <Text style={styles.borrarTxt}>{confirmaBorrar ? "¿Seguro? Toca otra vez para quitarlo" : "Quitar empleado"}</Text>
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
    nota: { fontSize: 12, color: colors.textMuted },
    permiso: { flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
    permisoTitulo: { fontSize: 15, fontWeight: "800", color: colors.text },
    permisoTexto: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
    boton: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 15, alignItems: "center" },
    botonTxt: { color: "#fff", fontWeight: "800", fontSize: 15 },
    borrar: { flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center", paddingVertical: 12 },
    borrarTxt: { color: "#B3261E", fontWeight: "700" },
}));