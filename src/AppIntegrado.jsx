import { useCallback, useEffect, useMemo, useState } from 'react'
import Header from './components/Header.jsx'
import Footer from './components/Footer.jsx'
import { useTienda } from './context/TiendaContext.jsx'
import Inicio from './pages/Inicio.jsx'
import Catalogo from './pages/Catalogo.jsx'
import Vinilos from './pages/Vinilos.jsx'
import CDs from './pages/CDs.jsx'
import Merch from './pages/Merch.jsx'
import Contacto from './pages/Contacto.jsx'
import Carrito from './pages/Carrito.jsx'
import LoginIntegrado from './pages/LoginIntegrado.jsx'
import AdminRemoto from './pages/AdminRemoto.jsx'
import CheckoutRemoto from './pages/CheckoutRemoto.jsx'
import CompraConfirmada from './pages/CompraConfirmada.jsx'
import {
  iniciarSesion, renovarSesion, cerrarSesionRemota, leerCarrito,
  agregarItem, cambiarItem, quitarItem, vaciarItems, comprarCarrito,
} from './services/api.js'

export default function AppIntegrado() {
  const { estado, catalogoEstado, recargarProductos } = useTienda()
  const [ruta, setRuta] = useState(window.location.hash || '#/')
  const [auth, setAuth] = useState(null)
  const [restaurando, setRestaurando] = useState(true)
  const [items, setItems] = useState([])
  const [mensaje, setMensaje] = useState('')
  const [procesando, setProcesando] = useState(false)
  const [ventaConfirmada, setVentaConfirmada] = useState(null)

  useEffect(() => {
    const actualizar = () => setRuta(window.location.hash || '#/')
    window.addEventListener('hashchange', actualizar)
    return () => window.removeEventListener('hashchange', actualizar)
  }, [])

  // El access token solo vive en memoria. Al recargar usamos la cookie refresh HttpOnly.
  useEffect(() => {
    let activo = true
    renovarSesion().then(sesion => {
      if (activo) setAuth(sesion)
    }).catch(() => {
      if (activo) setAuth(null)
    }).finally(() => { if (activo) setRestaurando(false) })
    return () => { activo = false }
  }, [])

  const usuarioId = auth?.usuario?.id
  const token = auth?.accessToken

  const conToken = useCallback(async (solicitud) => {
    if (!token) throw new Error('Debes iniciar sesión para realizar esta operación.')
    try {
      return await solicitud(token)
    } catch (error) {
      if (error.status !== 401) throw error
      // Una renovación tras un 401, no guardar el JWT en localStorage.
      const sesion = await renovarSesion()
      setAuth(sesion)
      return solicitud(sesion.accessToken)
    }
  }, [token])

  const cargarCarrito = useCallback(async () => {
    if (!usuarioId) { setItems([]); return [] }
    const datos = await conToken(jwt => leerCarrito(usuarioId, jwt))
    const lista = Array.isArray(datos) ? datos : []
    setItems(lista)
    return lista
  }, [usuarioId, conToken])

  useEffect(() => {
    if (!usuarioId || !token) return
    let activo = true
    conToken(jwt => leerCarrito(usuarioId, jwt)).then(datos => {
      if (activo) setItems(Array.isArray(datos) ? datos : [])
    }).catch(error => { if (activo) setMensaje(error.message) })
    return () => { activo = false }
  }, [usuarioId, token, conToken])

  const carrito = useMemo(() => items.map(item => {
    const producto = estado.productos.find(p => Number(p.id) === Number(item.productoId))
    return producto ? { ...producto, cantidad: item.cantidad } : null
  }).filter(Boolean), [items, estado.productos])
  const cantidadCarrito = items.reduce((suma, item) => suma + Number(item.cantidad || 0), 0)

  async function login(usuario, contrasena) {
    const sesion = await iniciarSesion(usuario, contrasena)
    setAuth(sesion)
    setMensaje('')
  }

  async function logout() {
    try { await cerrarSesionRemota() } catch { /* Limpiar estado local incluso si no hay conexión. */ }
    setAuth(null)
    setItems([])
    setVentaConfirmada(null)
    window.location.hash = '#/'
  }

  async function ejecutarCambio(operacion) {
    if (!auth) {
      setMensaje('Inicia sesión para utilizar el carrito.')
      window.location.hash = '#/login'
      return
    }
    try {
      setMensaje('')
      await conToken(operacion)
      await cargarCarrito()
    } catch (error) {
      setMensaje(error.message || 'No se pudo modificar el carrito.')
    }
  }

  function agregarAlCarrito(producto) {
    const actual = items.find(i => Number(i.productoId) === Number(producto.id))
    if (Number(actual?.cantidad || 0) >= Number(producto.stock)) {
      setMensaje('No hay suficiente stock disponible de ese producto.')
      return
    }
    return ejecutarCambio(jwt => agregarItem(usuarioId, jwt, producto.id))
  }
  function cambiarCantidad(id, cambio) {
    const actual = items.find(i => Number(i.productoId) === Number(id))
    if (!actual) return
    const cantidad = Number(actual.cantidad) + cambio
    const producto = estado.productos.find(p => Number(p.id) === Number(id))
    if (producto && cantidad > Number(producto.stock)) {
      setMensaje('La cantidad supera el stock disponible.')
      return
    }
    return ejecutarCambio(jwt => cantidad <= 0
      ? quitarItem(usuarioId, jwt, id)
      : cambiarItem(usuarioId, jwt, id, cantidad))
  }
  const eliminarProducto = id => ejecutarCambio(jwt => quitarItem(usuarioId, jwt, id))
  const vaciarCarrito = () => ejecutarCambio(jwt => vaciarItems(usuarioId, jwt))

  async function finalizarCompra() {
    if (!auth) {
      setMensaje('Debes iniciar sesión antes de comprar.')
      window.location.hash = '#/login'
      return
    }
    if (!carrito.length || procesando) return
    setProcesando(true)
    setMensaje('')
    try {
      // Esta operación SÍ llama al backend: registra la venta y descuenta stock en Catálogo.
      // No cobra con una pasarela ni genera factura/boleta electrónica.
      const venta = await conToken(jwt => comprarCarrito(usuarioId, jwt))
      setVentaConfirmada(venta)
      setItems([])
      try { await recargarProductos() } catch { /* La venta ya fue confirmada. */ }
      window.location.hash = '#/compra-exitosa'
    } catch (error) {
      setMensaje(error.message || 'La compra no pudo procesarse. Revisa el carrito.')
    } finally {
      setProcesando(false)
    }
  }

  const sesion = auth ? {
    ...auth.usuario,
    tipo: auth.usuario.rol === 'ADMIN' ? 'admin' : 'cliente',
  } : null

  let pagina
  switch (ruta) {
    case '#/catalogo': pagina = <Catalogo onAgregarCarrito={agregarAlCarrito} />; break
    case '#/vinilos': pagina = <Vinilos onAgregarCarrito={agregarAlCarrito} />; break
    case '#/cds': pagina = <CDs onAgregarCarrito={agregarAlCarrito} />; break
    case '#/merch': pagina = <Merch onAgregarCarrito={agregarAlCarrito} />; break
    case '#/contacto': pagina = <Contacto />; break
    case '#/carrito': pagina = <Carrito carrito={carrito} onCambiarCantidad={cambiarCantidad}
      onEliminarProducto={eliminarProducto} onVaciarCarrito={vaciarCarrito} />; break
    case '#/checkout': pagina = !auth
      ? <LoginIntegrado onLogin={login} />
      : <CheckoutRemoto carrito={carrito} onFinalizarCompra={finalizarCompra} comprando={procesando} />; break
    case '#/compra-exitosa': pagina = <CompraConfirmada venta={ventaConfirmada} />; break
    case '#/login': pagina = <LoginIntegrado onLogin={login} />; break
    case '#/admin': pagina = sesion?.tipo === 'admin'
      ? <AdminRemoto sesion={sesion} conToken={conToken} onCatalogoCambio={recargarProductos} />
      : <LoginIntegrado onLogin={login} />; break
    case '#/': default: pagina = <Inicio />
  }

  return <>
    <Header cantidadCarrito={cantidadCarrito} sesion={sesion} onCerrarSesion={logout} />
    <main>
      {restaurando && <div className="container alert alert-info mt-3" role="status">Comprobando sesión...</div>}
      {catalogoEstado === 'cargando' && <div className="container alert alert-info mt-3" role="status">Cargando productos...</div>}
      {catalogoEstado === 'error' && <div className="container alert alert-danger mt-3" role="alert">No fue posible cargar los productos. Intenta nuevamente.</div>}
      {mensaje && <div className="container alert alert-warning mt-3" role="alert">{mensaje}<button type="button" className="btn-close float-end" aria-label="Cerrar aviso" onClick={() => setMensaje('')} /></div>}
      {pagina}
    </main>
    <Footer />
  </>
}
