# Clanky — Integración de React + Spring Boot para la EFT

## Qué integra

- El frontend activo es `src/AppIntegrado.jsx` (en `src/main.jsx`). El `App.jsx` original se conserva para sus pruebas heredadas, pero ya **no** es la aplicación mostrada.
- Catálogo real: `GET /api/productos` a través del Gateway.
- Login JWT: `POST /api/auth/login` y reanudación de la sesión con `POST /api/auth/refresh` mediante cookie HttpOnly.
- Carrito del usuario autenticado: GET, POST, PUT, DELETE en `/api/v1/carrito/{usuarioId}`.
- Panel administrativo: GET público y POST, PUT, DELETE protegidos por JWT de ADMIN en `/api/productos`.
- Venta de prueba real de inventario: `POST /api/v1/carrito/{usuarioId}/comprar`; el backend registra una venta en Catálogo y descuenta stock.

**Límites:** no hay pasarela de pago ni boleta tributaria. El servidor no almacena los datos de entrega de Checkout; se muestran solo como formulario de referencia. Las compras reales se limitan al registro de ventas y descuento de stock.

## Opción A: Docker, backend y frontend juntos

1. Descomprimir los dos proyectos en carpetas hermanas, con **exactamente** estos nombres:

   ```
   entrega/
     clanky-backend/
     clanky-react/
   ```

2. Instalar y abrir Docker Desktop. En PowerShell entrar a `clanky-backend`.
3. `Copy-Item .env.example .env`, editar `.env` y reemplazar **todos** los valores `cambiar_por_...` por contraseñas fuertes y una clave interna larga. `FRONTEND_ORIGINS` debe contener `http://localhost`.
4. `docker compose up --build -d`.
5. Abrir `http://localhost` (sin puerto). Esperar a que inicien MySQL, Usuarios, Catálogo, Carrito y Gateway. Para ver errores: `docker compose logs --tail=100 -f`.
6. Acceder con el usuario `cliente` y la contraseña configurada en `CLIENTE_PASSWORD` o con `admin` y la configurada en `ADMIN_PASSWORD`. Si la base MySQL ya existía, las contraseñas previas no se cambian automáticamente.

Para detener: `docker compose down`. Esto **no** borra la base de datos; `docker compose down -v` **sí elimina volúmenes y datos**, úsalo solo si quieres reiniciar todo.

## Opción B: desarrollo local sin Docker

- Ejecutar los cuatro servicios Java y Gateway según configuración local. La configuración del Gateway subida por el equipo usa nombres de contenedor (`usuarios`, `catalogo`, `carrito`), no `localhost`: para ejecutarlo fuera de Docker hay que adaptar esos destinos.
- Iniciar React desde `clanky-react`: `npm ci`, `npm run dev`.
- La URL será `http://localhost:5173`. `vite.config.js` reenvía `/api` al Gateway `http://localhost:8080` evitando problemas CORS.

## Comprobación mínima

1. Abrir Catálogo: debe mostrar productos del backend (no datos `localStorage`).
2. Iniciar sesión cliente: ver carrito vacío o actual del usuario.
3. Agregar producto, aumentar cantidad, recargar página: la sesión debe recuperarse por cookie y el carrito persistir en DB.
4. Confirmar compra de prueba: debe mostrarse subtotal desde API y al volver a Catálogo debe reflejarse el stock descontado.
5. Iniciar sesión admin: ingresar a Administración y crear/editar/eliminar producto.
6. Comprobar que al intentar leer el carrito de otro usuario el backend devuelve `403`.

## Pruebas de frontend

- `npm run build` (compila el frontend)
- `npm run test:run` (pruebas existentes de React/funciones más pruebas del cliente API con fetch simulado).

Las pruebas de `src/services/api.test.js` simulan respuestas HTTP: **no sustituyen** las pruebas con Docker y MySQL funcionando en un entorno real.

## Seguridad

- El access token se mantiene solamente en memoria; el refresh token está en una cookie HttpOnly del servidor.
- `X-Requested-With: Clanky` en login/refresh/logout, tal como requiere el backend.
- No colocar `.env` con contraseñas en GitHub ni en los ZIP públicos. `.env.example` sí puede publicarse con placeholders.
- Nginx sirve React y reenvía `/api` al Gateway; navegador, React y API comparten origen, también con Docker.
