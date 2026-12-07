import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { GoogleSignin, isErrorWithCode, isSuccessResponse, statusCodes } from "@react-native-google-signin/google-signin";
import { radius, themed, useColors } from "../theme";

const WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;

type Props = { onCredential: (idToken: string) => void; onError?: (mensaje: string) => void };

// En el celular se usa el inicio de sesión nativo de Google (sale la lista de cuentas del teléfono).
export default function GoogleButton({ onCredential, onError }: Props) {
    const styles = useStyles();
    const colors = useColors();
    const [abriendo, setAbriendo] = useState(false);

    useEffect(() => {
        if (WEB_CLIENT_ID) GoogleSignin.configure({ webClientId: WEB_CLIENT_ID });
    }, []);

    const entrar = async () => {
        if (!WEB_CLIENT_ID) {
            onError?.("Falta EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID en la configuración de la app.");
            return;
        }
        setAbriendo(true);
        try {
            await GoogleSignin.hasPlayServices();
            try { await GoogleSignin.signOut(); } catch { /* sin sesión previa */ }
            const r = await GoogleSignin.signIn();
            if (!isSuccessResponse(r)) return; // el usuario cerró la ventana
            const token = r.data.idToken;
            if (!token) { onError?.("Google no entregó la identificación. Intenta de nuevo."); return; }
            onCredential(token);
        } catch (e: any) {
            if (isErrorWithCode(e)) {
                if (e.code === statusCodes.SIGN_IN_CANCELLED || e.code === statusCodes.IN_PROGRESS) return;
                if (e.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
                    onError?.("Tu teléfono necesita Google Play Services para usar esta opción.");
                    return;
                }
            }
            onError?.("No pudimos abrir Google. Revisa tu conexión e intenta de nuevo.");
        } finally {
            setAbriendo(false);
        }
    };

    return (
        <Pressable style={[styles.boton, abriendo && { opacity: 0.6 }]} onPress={entrar} disabled={abriendo}>
            {abriendo ? <ActivityIndicator color={colors.primary} /> : <Ionicons name="logo-google" size={20} color={colors.text} />}
            <Text style={styles.texto}>Continuar con Google</Text>
        </Pressable>
    );
}

const useStyles = themed((colors) => ({
    boton: {
        flexDirection: "row", gap: 10, alignItems: "center", justifyContent: "center",
        backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
        borderRadius: radius.pill, paddingVertical: 14,
    },
    texto: { color: colors.text, fontWeight: "700", fontSize: 15 },
}));