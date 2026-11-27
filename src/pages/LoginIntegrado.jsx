import { useState } from 'react'

export default function LoginIntegrado({ onLogin }) {
  const [usuario, setUsuario] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')

  async function enviar(e) {
    e.preventDefault()
    setCargando(true)
    setError('')
    try {
      await onLogin(usuario.trim(), contrasena)
      window.location.hash = '#/'
    } catch (e) {
      setError(e.message || 'No fue posible iniciar sesión')
    } finally {
      setCargando(false)
    }
  }

  return (
    <section className="container py-4">
      <div className="card shadow mx-auto text-dark" style={{ maxWidth: 480 }}>
        <div className="card-body p-4">
          <h1 className="h3 mb-3">Iniciar sesión en Clanky</h1>
          <p className="text-muted">Utiliza tu usuario o correo registrado en Clanky.</p>
          <form onSubmit={enviar}>
            <label htmlFor="login-usuario" className="form-label">Usuario o correo</label>
            <input id="login-usuario" className="form-control mb-3" value={usuario}
              onChange={e => setUsuario(e.target.value)} required autoComplete="username" />
            <label htmlFor="login-clave" className="form-label">Contraseña</label>
            <input id="login-clave" type="password" className="form-control mb-3"
              value={contrasena} onChange={e => setContrasena(e.target.value)}
              required autoComplete="current-password" />
            {error && <div className="alert alert-danger" role="alert">{error}</div>}
            <button className="btn btn-clanky w-100" disabled={cargando}>
              {cargando ? 'Ingresando...' : 'Iniciar sesión'}
            </button>
          </form>
        </div>
      </div>
    </section>
  )
}
