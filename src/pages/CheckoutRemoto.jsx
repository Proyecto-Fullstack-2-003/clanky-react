import { useState } from 'react'
import { validarCheckout } from '../utils/validaciones.js'

export default function CheckoutRemoto({ carrito, onFinalizarCompra, comprando }) {
  const [formulario, setFormulario] = useState({
    nombre: '', email: '', telefono: '', direccion: '', comuna: '', region: ''
  })
  const [errores, setErrores] = useState({})
  const subtotal = carrito.reduce((acc, p) => acc + Number(p.precio) * Number(p.cantidad), 0)
  async function manejarEnvio(e) {
    e.preventDefault()
    const validacion = validarCheckout(formulario)
    setErrores(validacion)
    if (Object.keys(validacion).length) return
    await onFinalizarCompra(formulario)
  }
  if (!carrito.length) return <section className="container py-4"><div className="alert alert-warning">El carrito está vacío. <a href="#/catalogo">Volver al catálogo</a></div></section>
  const campos = [
    ['nombre', 'Nombre completo', 'text'], ['email', 'Correo electrónico', 'email'],
    ['telefono', 'Teléfono', 'tel'], ['direccion', 'Dirección', 'text'],
    ['comuna', 'Comuna', 'text'], ['region', 'Región', 'text']
  ]
  return <section className="container py-4">
    <h1 className="titulo-seccion">Confirmar compra</h1>
    <div className="row g-4">
      <div className="col-lg-7"><form className="card card-body p-4" onSubmit={manejarEnvio} noValidate>
        <h2 className="h5 mb-3">Datos de contacto</h2>
        {campos.map(([nombre, etiqueta, tipo]) => <div className="mb-3" key={nombre}>
          <label className="form-label" htmlFor={`checkout-${nombre}`}>{etiqueta}</label>
          <input id={`checkout-${nombre}`} type={tipo} className={`form-control ${errores[nombre] ? 'is-invalid' : ''}`}
            value={formulario[nombre]} onChange={e => setFormulario(a => ({ ...a, [nombre]: e.target.value }))}
            autoComplete={nombre === 'nombre' ? 'name' : nombre === 'email' ? 'email' : 'off'} />
          {errores[nombre] && <div className="invalid-feedback">{errores[nombre]}</div>}
        </div>)}
        <button type="submit" className="btn btn-clanky" disabled={comprando}>{comprando ? 'Procesando venta...' : 'Confirmar pedido'}</button>
      </form></div>
      <div className="col-lg-5"><div className="card card-body p-4">
        <h2 className="h5">Resumen del carrito</h2>
        {carrito.map(p => <p key={p.id} className="d-flex justify-content-between"><span>{p.nombre} × {p.cantidad}</span><strong>${Number(p.precio * p.cantidad).toLocaleString('es-CL')}</strong></p>)}
        <hr /><p className="d-flex justify-content-between fw-bold"><span>Subtotal</span><span>${subtotal.toLocaleString('es-CL')}</span></p>
      </div></div>
    </div>
  </section>
}
