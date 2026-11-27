export default function CompraConfirmada({ venta }) {
  if (!venta) return <section className="container py-4"><div className="alert alert-warning">No hay una venta confirmada en esta sesión. <a href="#/catalogo">Ir al catálogo</a></div></section>
  return <section className="container py-4">
    <div className="card card-body p-4 shadow-sm">
      <h1 className="h3 text-success">Venta registrada correctamente</h1>
      <table className="table"><thead><tr><th>Producto</th><th>Cantidad</th><th>Subtotal</th></tr></thead><tbody>
        {(venta.items || []).map(item => <tr key={item.id}><td>{item.nombre}</td><td>{item.cantidad}</td><td>${Number(item.precio * item.cantidad).toLocaleString('es-CL')}</td></tr>)}
      </tbody></table>
      <p className="h5 text-end">Subtotal registrado: ${Number(venta.subtotal).toLocaleString('es-CL')}</p>
      <a className="btn btn-clanky align-self-start" href="#/catalogo">Seguir comprando</a>
    </div>
  </section>
}
