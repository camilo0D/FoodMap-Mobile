import { api } from "./api";
import { fixImg } from "./restaurant";

export type PerfilNegocio = {
    restaurante?: string;
    razon_social: string;
    nit: string;
    email_contacto: string;
    telefono_contacto: string;
    direccion_fiscal: string;
    nota_pie: string;
    moneda: string;
};

export type ProductoNegocio = {
    id: string;
    nombre: string;
    precio: string;
    disponible: boolean;
    imagen: string | null;
    controla_stock: boolean;
    cantidad: string;
    stock_minimo: string;
    costo: string;
    unidad: string;
    agotado: boolean;
    bajo: boolean;
};

export type ResumenInventario = {
    total: number;
    con_control: number;
    agotados: number;
    bajos: number;
    valor_inventario: string;
};

export type Movimiento = {
    id: string;
    tipo: "entrada" | "salida" | "ajuste";
    cantidad: string;
    saldo: string;
    nota: string;
    created_at: string;
};

const norm = (p: ProductoNegocio): ProductoNegocio => ({ ...p, imagen: fixImg(p.imagen) });

export async function getPerfilNegocio(): Promise<PerfilNegocio> {
    const { data } = await api.get("/negocio/perfil/");
    return data;
}

export async function guardarPerfilNegocio(d: Omit<PerfilNegocio, "restaurante">): Promise<PerfilNegocio> {
    const { data } = await api.put("/negocio/perfil/", d);
    return data;
}

export async function getProductosNegocio(): Promise<{ resumen: ResumenInventario; productos: ProductoNegocio[] }> {
    const { data } = await api.get("/negocio/productos/");
    return { resumen: data.resumen, productos: (data.productos as ProductoNegocio[]).map(norm) };
}

export async function configurarInventario(
    id: string,
    d: { controla_stock?: boolean; stock_minimo?: string; costo?: string; unidad?: string }
): Promise<ProductoNegocio> {
    const { data } = await api.patch(`/negocio/productos/${id}/inventario/`, d);
    return norm(data);
}

export async function registrarMovimiento(
    id: string,
    d: { tipo: Movimiento["tipo"]; cantidad: string; nota?: string }
): Promise<ProductoNegocio> {
    const { data } = await api.post(`/negocio/productos/${id}/movimientos/`, d);
    return norm(data);
}

export async function getMovimientos(id: string): Promise<Movimiento[]> {
    const { data } = await api.get(`/negocio/productos/${id}/movimientos/`);
    return data;
}

/** Extrae un mensaje legible de un error de la API. */
export function mensajeError(e: any, porDefecto = "No pudimos completar la acción. Intenta de nuevo."): string {
    const d = e?.response?.data;
    if (!d) return "No pudimos conectar con el servidor.";
    if (typeof d.error === "string") return d.error;
    if (typeof d.detail === "string") return d.detail;
    const primero = Object.values(d)[0];
    if (Array.isArray(primero) && typeof primero[0] === "string") return primero[0];
    if (typeof primero === "string") return primero;
    return porDefecto;
}

// ── Caja y ventas ────────────────────────────────────────────────────────────

export type TipoVenta = "mostrador" | "mesa" | "domicilio";
export type MedioPago = "efectivo" | "transferencia";

export type Caja = {
    id: string;
    abierta_en: string;
    cerrada_en: string | null;
    base_inicial: string;
    num_ventas: number;
    total_vendido: string;
    total_efectivo: string;
    total_transferencia: string;
    total_propinas: string;
    total_gastos: string;
    efectivo_esperado: string;
    cuentas_abiertas?: number;
    efectivo_contado?: string;
    diferencia?: string;
    nota_cierre?: string;
};

export type ItemVenta = {
    plato_id: string | null;
    nombre: string;
    precio_unitario: string;
    cantidad: number;
    subtotal: string;
};

export type Venta = {
    id: string;
    numero: number;
    tipo: TipoVenta;
    situacion: "abierta" | "pagada" | "anulada";
    mesa: string;
    cliente_nombre: string;
    cliente_telefono: string;
    direccion_entrega: string;
    nota: string;
    subtotal: string;
    costo_envio: string;
    propina: string;
    total: string;
    medio_pago: MedioPago | "";
    efectivo_recibido: string | null;
    cambio: string;
    creada: string;
    pagada_en: string | null;
    cliente_id: string | null;
    num_items: number;
    items?: ItemVenta[];
};

export type DatosVenta = {
    tipo: TipoVenta;
    mesa: string;
    cliente_nombre: string;
    cliente_telefono: string;
    direccion_entrega: string;
    nota: string;
    costo_envio: string;
    cliente_id: string | null;
    items: { plato_id: string; cantidad: number }[];
};

export async function getCaja(): Promise<Caja | null> {
    const { data } = await api.get("/negocio/caja/");
    return data.caja;
}

export async function abrirCaja(base_inicial: string): Promise<Caja> {
    const { data } = await api.post("/negocio/caja/abrir/", { base_inicial });
    return data.caja;
}

export async function cerrarCaja(efectivo_contado: string, nota: string): Promise<Caja> {
    const { data } = await api.post("/negocio/caja/cerrar/", { efectivo_contado, nota });
    return data.caja;
}

export async function getVentas(): Promise<Venta[]> {
    const { data } = await api.get("/negocio/ventas/");
    return data;
}

export async function getVenta(id: string): Promise<Venta> {
    const { data } = await api.get(`/negocio/ventas/${id}/`);
    return data;
}

export async function crearVenta(d: DatosVenta): Promise<Venta> {
    const { data } = await api.post("/negocio/ventas/", d);
    return data;
}

export async function actualizarVenta(id: string, d: DatosVenta): Promise<Venta> {
    const { data } = await api.put(`/negocio/ventas/${id}/`, d);
    return data;
}

export async function pagarVenta(
    id: string,
    d: { medio_pago: MedioPago; propina: string; efectivo_recibido?: string }
): Promise<Venta> {
    const { data } = await api.post(`/negocio/ventas/${id}/pagar/`, d);
    return data;
}

export async function anularVenta(id: string): Promise<Venta> {
    const { data } = await api.post(`/negocio/ventas/${id}/anular/`);
    return data;
}

// ── Clientes ─────────────────────────────────────────────────────────────────

export type Cliente = {
    id: string;
    nombre: string;
    telefono: string;
    direcciones: string[];
    notas: string;
    cumpleanos: string | null;
    num_compras?: number;
    total_comprado?: string;
    ultimas_ventas?: { id: string; numero: number; tipo: TipoVenta; situacion: string; total: string; creada: string }[];
};

export type DatosCliente = Pick<Cliente, "nombre" | "telefono" | "direcciones" | "notas" | "cumpleanos">;

export async function getClientes(q = ""): Promise<Cliente[]> {
    const { data } = await api.get("/negocio/clientes/", { params: q ? { q } : undefined });
    return data;
}

export async function getCliente(id: string): Promise<Cliente> {
    const { data } = await api.get(`/negocio/clientes/${id}/`);
    return data;
}

export async function crearCliente(d: DatosCliente): Promise<Cliente> {
    const { data } = await api.post("/negocio/clientes/", d);
    return data;
}

export async function actualizarCliente(id: string, d: DatosCliente): Promise<Cliente> {
    const { data } = await api.put(`/negocio/clientes/${id}/`, d);
    return data;
}

export async function borrarCliente(id: string): Promise<void> {
    await api.delete(`/negocio/clientes/${id}/`);
}

// ── Gastos ───────────────────────────────────────────────────────────────────

export type CategoriaGasto = "insumos" | "servicios" | "arriendo" | "nomina" | "otros";

export type Gasto = {
    id: string;
    categoria: CategoriaGasto;
    descripcion: string;
    monto: string;
    fecha: string;
    medio_pago: MedioPago;
    de_caja: boolean;
    editable: boolean;
};

export type ResumenGastos = {
    mes: string;
    resumen: {
        total_gastos: string;
        total_vendido: string;
        resultado: string;
        por_categoria: Record<CategoriaGasto, string>;
    };
    gastos: Gasto[];
};

export type DatosGasto = {
    categoria: CategoriaGasto;
    descripcion: string;
    monto: string;
    fecha?: string;
    medio_pago: MedioPago;
    de_caja: boolean;
};

export const CATEGORIAS_GASTO: { id: CategoriaGasto; label: string; icono: string }[] = [
    { id: "insumos", label: "Insumos y compras", icono: "basket-outline" },
    { id: "servicios", label: "Servicios", icono: "flash-outline" },
    { id: "arriendo", label: "Arriendo", icono: "home-outline" },
    { id: "nomina", label: "Nómina y personal", icono: "people-outline" },
    { id: "otros", label: "Otros", icono: "ellipsis-horizontal-circle-outline" },
];

export async function getGastos(mes?: string, categoria?: CategoriaGasto): Promise<ResumenGastos> {
    const { data } = await api.get("/negocio/gastos/", { params: { mes, categoria } });
    return data;
}

export async function crearGasto(d: DatosGasto): Promise<Gasto> {
    const { data } = await api.post("/negocio/gastos/", d);
    return data;
}

export async function actualizarGasto(id: string, d: DatosGasto): Promise<Gasto> {
    const { data } = await api.put(`/negocio/gastos/${id}/`, d);
    return data;
}

export async function borrarGasto(id: string): Promise<void> {
    await api.delete(`/negocio/gastos/${id}/`);
}

export async function getEnlaceReporte(mes: string): Promise<{ ruta: string; mes: string }> {
    const { data } = await api.get("/negocio/reportes/mensual/enlace/", { params: { mes } });
    return data;
}

export interface ResumenMes {
    mes: string;
    num_ventas: number;
    total_vendido: string;
    ticket_promedio: string;
    envios: string;
    propinas: string;
    efectivo: string;
    transferencia: string;
    total_gastos: string;
    resultado: string;
    anuladas: number;
    por_dia: { dia: number; total: string }[];
    por_tipo: { tipo: string; n: number; total: string }[];
    top_productos: { nombre: string; cantidad: number; total: string }[];
    gastos_categoria: { categoria: string; total: string }[];
}

export async function getResumenMes(mes: string): Promise<ResumenMes> {
    const { data } = await api.get("/negocio/reportes/mensual/resumen/", { params: { mes } });
    return data;
}

// ── Equipo ───────────────────────────────────────────────────────────────────

export interface Empleado {
    id: string;
    username: string;
    nombre: string;
    email: string;
    puede_vender: boolean;
    puede_gastos_clientes: boolean;
    activo: boolean;
}

export interface DatosEmpleado {
    username?: string;
    nombre?: string;
    password?: string;
    puede_vender?: boolean;
    puede_gastos_clientes?: boolean;
    activo?: boolean;
}

export async function getEmpleados(): Promise<Empleado[]> {
    const { data } = await api.get("/negocio/empleados/");
    return data.empleados;
}

export async function crearEmpleado(d: DatosEmpleado): Promise<Empleado> {
    const { data } = await api.post("/negocio/empleados/", d);
    return data;
}

export async function actualizarEmpleado(id: string, d: DatosEmpleado): Promise<Empleado> {
    const { data } = await api.patch(`/negocio/empleados/${id}/`, d);
    return data;
}

export async function borrarEmpleado(id: string): Promise<void> {
    await api.delete(`/negocio/empleados/${id}/`);
}