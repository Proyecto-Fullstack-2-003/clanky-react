import { createContext, useContext, useEffect, useReducer, useState } from 'react'
import { cargarTienda, guardarTienda } from '../services/storage.js'
import { tiendaReducer, crearEstado } from '../store/tiendaReducer.js'
import { obtenerProductos } from '../services/api.js'

const TiendaContext = createContext(null)

export function TiendaProvider({ children, backend = false }) {
  const [estado, dispatch] = useReducer(tiendaReducer, undefined, () => backend ? crearEstado([]) : cargarTienda())
  const [catalogoEstado, setCatalogoEstado] = useState(backend ? 'cargando' : 'local')

  useEffect(() => {
    if (!backend) {
      guardarTienda({ productos: estado.productos, carrito: estado.carrito })
    }
  }, [backend, estado.productos, estado.carrito])

  useEffect(() => {
    if (!backend) return
    let activo = true
    obtenerProductos()
      .then((productos) => {
        if (!activo) return
        if (!Array.isArray(productos)) throw new Error('Formato de catálogo inválido')
        dispatch({ type: 'CARGAR_PRODUCTOS', productos })
        setCatalogoEstado('listo')
      })
      .catch(() => { if (activo) setCatalogoEstado('error') })
    return () => { activo = false }
  }, [backend])

  const recargarProductos = async () => {
    const productos = await obtenerProductos()
    if (!Array.isArray(productos)) throw new Error('Catálogo inválido')
    dispatch({ type: 'CARGAR_PRODUCTOS', productos })
    setCatalogoEstado('listo')
    return productos
  }

  return (
    <TiendaContext.Provider value={{ estado, dispatch, catalogoEstado, recargarProductos }}>
      {children}
    </TiendaContext.Provider>
  )
}

export function useTienda() {
  const contexto = useContext(TiendaContext)
  if (!contexto) throw new Error('useTienda debe usarse dentro de TiendaProvider')
  return contexto
}
