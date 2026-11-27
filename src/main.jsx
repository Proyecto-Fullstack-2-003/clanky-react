import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './AppIntegrado.jsx'
import { TiendaProvider } from './context/TiendaContext.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <TiendaProvider backend>
      <App />
    </TiendaProvider>
  </StrictMode>,
)
