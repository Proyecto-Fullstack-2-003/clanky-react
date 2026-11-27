import { afterEach, describe, expect, it, vi } from 'vitest'
import { obtenerProductos, iniciarSesion, agregarItem, comprarCarrito, ApiError } from './api.js'

const respuesta = (valor, status = 200) => ({
  ok: status < 400,
  status,
  headers: { get: () => 'application/json' },
  json: async () => valor,
})

afterEach(() => vi.unstubAllGlobals())

describe('API real de Clanky', () => {
  it('consulta productos a través del punto de entrada /api', async () => {
    const fetch = vi.fn().mockResolvedValue(respuesta([{ id: 10, nombre: 'Vinilo' }]))
    vi.stubGlobal('fetch', fetch)
    const productos = await obtenerProductos()
    expect(productos).toHaveLength(1)
    expect(fetch.mock.calls[0][0]).toMatch(/\/api\/productos$/)
  })

  it('envía las credenciales al backend y usa el header anti-CSRF', async () => {
    const fetch = vi.fn().mockResolvedValue(respuesta({ accessToken: 'token-de-prueba', usuario: { id: 2 } }))
    vi.stubGlobal('fetch', fetch)
    await iniciarSesion('cliente', 'contraseña-de-prueba')
    const opciones = fetch.mock.calls[0][1]
    expect(opciones.method).toBe('POST')
    expect(opciones.credentials).toBe('include')
    expect(opciones.headers['X-Requested-With']).toBe('Clanky')
    expect(JSON.parse(opciones.body)).toEqual({ usuario: 'cliente', contrasena: 'contraseña-de-prueba' })
  })

  it('agrega al carrito con JWT y el ID autenticado', async () => {
    const fetch = vi.fn().mockResolvedValue({ ...respuesta(null), headers: { get: () => 'text/plain' }, text: async () => 'OK' })
    vi.stubGlobal('fetch', fetch)
    await agregarItem(2, 'token-test', 11)
    expect(fetch.mock.calls[0][0]).toMatch(/\/api\/v1\/carrito\/2\/items$/)
    expect(fetch.mock.calls[0][1].headers.Authorization).toBe('Bearer token-test')
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ productoId: 11, cantidad: 1 })
  })

  it('registra venta por el endpoint de compra real', async () => {
    const fetch = vi.fn().mockResolvedValue(respuesta({ items: [{ id: 11, cantidad: 1 }], subtotal: 19990 }))
    vi.stubGlobal('fetch', fetch)
    await comprarCarrito(2, 'token-test')
    expect(fetch.mock.calls[0][0]).toMatch(/\/api\/v1\/carrito\/2\/comprar$/)
    expect(fetch.mock.calls[0][1].method).toBe('POST')
  })

  it('propaga 403 cuando el usuario no tiene permiso', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(respuesta({ mensaje: 'No tienes permisos' }, 403)))
    await expect(obtenerProductos()).rejects.toBeInstanceOf(ApiError)
    await expect(obtenerProductos()).rejects.toMatchObject({ status: 403 })
  })
})
