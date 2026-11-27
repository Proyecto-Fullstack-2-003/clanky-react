const BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

export class ApiError extends Error {
  constructor(mensaje, status) {
    super(mensaje)
    this.name = 'ApiError'
    this.status = status
  }
}

export async function api(ruta, { method = 'GET', token, body, credenciales = false } = {}) {
  let respuesta
  try {
    respuesta = await fetch(`${BASE}${ruta}`, {
    method,
    credentials: credenciales ? 'include' : 'same-origin',
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(ruta.startsWith('/api/auth/') && method !== 'GET'
        ? { 'X-Requested-With': 'Clanky' } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    })
  } catch {
    throw new ApiError('No se pudo conectar con la API. Comprueba que el Gateway esté funcionando.', 0)
  }
  const tipo = respuesta.headers.get('content-type') || ''
  const contenido = respuesta.status === 204
    ? null
    : tipo.includes('json') ? await respuesta.json() : await respuesta.text()
  if (!respuesta.ok) {
    const mensaje = typeof contenido === 'object' && contenido
      ? (contenido.mensaje || contenido.error || contenido.detail)
      : contenido
    throw new ApiError(mensaje || `Error HTTP ${respuesta.status}`, respuesta.status)
  }
  return contenido
}
export const obtenerProductos = () => api('/api/productos')
export const iniciarSesion = (usuario, contrasena) => api('/api/auth/login', {
  method: 'POST', body: { usuario, contrasena }, credenciales: true,
})
export const renovarSesion = () => api('/api/auth/refresh', { method: 'POST', credenciales: true })
export const cerrarSesionRemota = () => api('/api/auth/logout', { method: 'POST', credenciales: true })
export const leerCarrito = (id, token) => api(`/api/v1/carrito/${id}`, { token })
export const agregarItem = (id, token, productoId) => api(`/api/v1/carrito/${id}/items`, {
  method: 'POST', token, body: { productoId, cantidad: 1 },
})
export const cambiarItem = (id, token, productoId, cantidad) => api(`/api/v1/carrito/${id}/items/${productoId}`, {
  method: 'PUT', token, body: { cantidad },
})
export const quitarItem = (id, token, productoId) => api(`/api/v1/carrito/${id}/items/${productoId}`, {
  method: 'DELETE', token,
})
export const vaciarItems = (id, token) => api(`/api/v1/carrito/${id}`, { method: 'DELETE', token })

export const comprarCarrito = (id, token) => api(`/api/v1/carrito/${id}/comprar`, { method: 'POST', token })
export const guardarProductoRemoto = (token, datos, id = null) => api(`/api/productos${id === null ? '' : `/${id}`}`, { method: id === null ? 'POST' : 'PUT', token, body: datos })
export const eliminarProductoRemoto = (token, id) => api(`/api/productos/${id}`, { method: 'DELETE', token })
