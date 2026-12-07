import { useCallback, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { useAuth } from "../../context/AuthContext";
import { Caja, getCaja } from "../../services/negocio";
import { precioCOP } from "../../utils/format";
import { radius, spacing, themed, useColors } from "../../theme";

export default function EmpleadoHomeScreen() {
    const styles = useStyles();
    const colors = useColors();
    const navigation = useNavigation<any>();
    const { usuario } = useAuth();
    const vender = !!usuario?.permisos?.puede_vender;
    const gastos = !!usuario?.permisos?.puede_gastos_clientes;
    const [caja, setCaja] = useState<Caja | null>(null);

    useFocusEffect(
        useCallback(() => {
            if (vender) getCaja().then(setCaja).catch(() => { });
        }, [vender])
    );

    const modulo = (icono: keyof typeof Ionicons.glyphMap, titulo: string, texto: string, destino: string) => (
        <Pressable key={destino} style={styles.modulo} onPress={() => navigation.navigate(destino)}>
            <View style={styles.moduloIcono}><Ionicons name={icono} size={22} color={colors.primary} /></View>
            <View style={{ flex: 1 }}>
                <Text style={styles.moduloTitulo}>{titulo}</Text>
                <Text style={styles.moduloTexto}>{texto}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </Pressable>
    );

    return (
        <SafeAreaView style={styles.container} edges={["top"]}>
            <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg }}>
                <View style={styles.hero}>
                    <View style={styles.burbuja} />
                    <Text style={styles.heroTitulo}>Hola, {usuario?.username}</Text>
                    <Text style={styles.heroTexto}>Estas son las herramientas que tu jefe te habilitó.</Text>
                </View>

                {vender && modulo("cash-outline", "Ventas y caja",
                    caja ? `Caja abierta · ${precioCOP(caja.total_vendido)} vendido` : "Abre la caja y registra las ventas.", "Ventas")}
                {(vender || gastos) && modulo("people-outline", "Clientes",
                    gastos ? "La libreta de clientes del negocio." : "Busca clientes al cobrar.", "Clientes")}
                {gastos && modulo("wallet-outline", "Gastos", "Registra lo que sale del negocio.", "Gastos")}

                {!vender && !gastos && (
                    <Text style={styles.vacio}>Todavía no tienes permisos. Pídele a tu jefe que te los active y vuelve a abrir la app.</Text>
                )}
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
    vacio: { textAlign: "center", color: colors.textMuted, fontSize: 14, paddingVertical: spacing.lg },
    modulo: { flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
    moduloIcono: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" },
    moduloTitulo: { fontSize: 15, fontWeight: "800", color: colors.text },
    moduloTexto: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
}));