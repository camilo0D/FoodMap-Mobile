import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import EmpleadoHomeScreen from "../screens/empleado/EmpleadoHomeScreen";
import ProfileScreen from "../screens/ProfileScreen";
import FavoritesScreen from "../screens/FavoritesScreen";
import { useColors } from "../theme";

const Tab = createBottomTabNavigator();

const iconos: Record<string, [keyof typeof Ionicons.glyphMap, keyof typeof Ionicons.glyphMap]> = {
    Trabajo: ["briefcase", "briefcase-outline"],
    Perfil: ["person", "person-outline"],
};

export default function EmpleadoTabs() {
    const colors = useColors();
    return (
        <Tab.Navigator
            screenOptions={({ route }) => ({
                headerShown: false,
                tabBarActiveTintColor: colors.primary,
                tabBarInactiveTintColor: colors.textMuted,
                tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
                tabBarIcon: ({ focused, color, size }) => {
                    const par = iconos[route.name];
                    return par ? <Ionicons name={par[focused ? 0 : 1]} size={size} color={color} /> : null;
                },
            })}
        >
            <Tab.Screen name="Trabajo" component={EmpleadoHomeScreen} />
            <Tab.Screen name="Perfil" component={ProfileScreen} />
            <Tab.Screen name="Favoritos" component={FavoritesScreen} options={{ tabBarButton: () => null, tabBarItemStyle: { display: "none" } }} />
        </Tab.Navigator>
    );
}