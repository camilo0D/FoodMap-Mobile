import type { Plato, Restaurante } from "../types";
import type { Caja, Cliente, Empleado, Gasto, ProductoNegocio, Venta } from "../services/negocio";

// Acción que se retoma al volver de iniciar sesión.
export type AccionPendiente = "resena" | "favorito";

export type RootStackParamList = {
    Onboarding: undefined;
    Inicio: undefined;
    Login: { motivo?: string } | undefined;
    Registro: { tipo?: "usuario" | "restaurante"; motivo?: string } | undefined;
    ExplorarInvitado: { busqueda?: string } | undefined;
    MapaInvitado: undefined;
    RecuperarClave: undefined;
    RestablecerClave: { email: string };
    Tabs: undefined;
    Detalle: { restaurante: Restaurante; distanciaKm?: number | null; accion?: AccionPendiente };
    Ruta: { restaurante: Restaurante };
    EditarPerfil: undefined;
    MisResenas: undefined;
    Configuracion: undefined;
    EditarLocal: { restaurante?: Restaurante } | undefined;
    EditarPlato: { restauranteId: string; plato?: Plato };
    Negocio: undefined;
    Inventario: undefined;
    ProductoInventario: { producto: ProductoNegocio };
    Ventas: undefined;
    VentaForm: { id?: string } | undefined;
    Cobrar: { venta: Venta };
    CierreCaja: { caja: Caja };
    Clientes: undefined;
    ClienteForm: { cliente?: Cliente } | undefined;
    Gastos: undefined;
    GastoForm: { gasto?: Gasto } | undefined;
    Reportes: undefined;
    Empleados: undefined;
    EmpleadoForm: { empleado?: Empleado } | undefined;
};