# 🐕 Veterinaria Rabitos Alegres

Plataforma web moderna para una veterinaria con agenda de citas, pagos QR, gestión de servicios e integración de IA.

## 🚀 Características

- ✅ **Interfaz moderna y responsiva** - Funciona en desktop, tablet y móvil
- ✅ **Agendar citas** - Clientes pueden agendar citas de forma sencilla
- ✅ **Carrito de compras** - Agregar servicios y calcular monto total
- ✅ **Pagos con QR** - Generar códigos QR con información de pago
- ✅ **IA Veterinaria** - Asistente IA especializado en preguntas veterinarias
- ✅ **(Sin panel admin)** - Gestión de servicios realizada via `db.json` o endpoints públicos
- ✅ **Persistencia de datos** - Uso de JSON para almacenamiento (sin dependencias nativas)

## 📋 Requisitos

- Node.js 14+ ([Descargar](https://nodejs.org/))
- npm (incluido con Node.js)
- Una clave API de OpenAI (opcional, para la IA)

## 🔧 Instalación

1. **Clonar o descargar el proyecto**
   ```bash
   cd veterinaria-rabitos-alegres
   ```

2. **Instalar dependencias**
   ```bash
   npm install
   ```

3. **Configurar variables de entorno**
   - Copiar `.env.example` a `.env`
   - Editar `.env` y reemplazar:
   - `OPENAI_API_KEY` con tu clave de API de OpenAI (obtener en [platform.openai.com](https://platform.openai.com/account/api-keys))

4. **Iniciar el servidor**
   ```bash
   npm start
   ```
   O en modo desarrollo con reload automático:
   ```bash
   npm run dev
   ```

5. **Abrir en el navegador**
   - Acceder a `http://localhost:3000`

## 📱 Uso

### Cliente
1. Registrarse o iniciar sesión
2. Ver servicios disponibles en "Servicios"
3. Agregar servicios al carrito
4. Ir a "Pagos QR" para generar código QR de pago
5. Consultar a la IA en "Preguntas IA"

## 🌐 Endpoints API

### Públicos
- `GET /api/services` - Obtener lista de servicios
- `POST /api/appointments` - Crear una cita
- `POST /api/generate-qr` - Generar imagen QR
- `POST /api/chat` - Chat con IA (requiere OPENAI_API_KEY)

## 📁 Estructura del Proyecto

```
├── public/                      # Archivos del frontend
│   ├── index.html              # Página de inicio/login
│   ├── servicios-veterinaria.html  # Catálogo de servicios
│   ├── agendador-citas.html    # Formulario de citas
│   ├── PagosQR.html            # Página de pagos con QR
│   ├── Preguntas-ia.html       # Chat con IA
│   ├── clientes.html           # Gestión de clientes
│   ├── css/
│   │   └── styles.css          # Estilos compartidos
│   └── js/
│       └── client.js           # Lógica del cliente
├── server.js                   # Servidor Express
├── package.json                # Dependencias
├── .env                        # Variables de entorno (NO incluir en Git)
├── .env.example                # Template de .env
├── db.json                     # Base de datos (JSON, auto-generado)
└── README.md                   # Este archivo
```

## 🗄️ Base de Datos

El proyecto usa **JSON para persistencia** (sin dependencias nativas complicadas):
- `db.json` - Archivo de almacenamiento automático

Estructura:
```json
{
   "services": [...],
   "appointments": [...],
   "payments": [...],
   "nextIds": { ... }
}
```

## 🔐 Seguridad

- ⚠️ **Nunca** incluir `.env` en Git (ya está en `.gitignore`)
-- No hay panel admin en esta versión; gestión mediante `db.json`
- Las llamadas a OpenAI se hacen desde el servidor (API key oculta)

## 🤖 Integración de IA

La IA está especializada en temas veterinarios:
- Solo responde preguntas sobre medicina animal, cuidado de mascotas, etc.
- Rechaza preguntas sobre otros temas
- Requiere una clave API válida de OpenAI

### Configurar OpenAI
1. Crear cuenta en [openai.com](https://openai.com)
2. Generar clave API en [platform.openai.com](https://platform.openai.com/account/api-keys)
3. Copiar clave a `.env` en `OPENAI_API_KEY`
4. Reiniciar servidor

## 🐛 Solución de Problemas

### Error: "Module not found"
- Ejecutar `npm install`

### Error: "Cannot connect to localhost:3000"
- Verificar que el servidor está corriendo (`npm start`)
- Cambiar puerto en `.env` si el 3000 está ocupado

### IA no responde
- Verificar que `OPENAI_API_KEY` es válida
- Revisar que la cuenta de OpenAI tiene crédito
- Revisar logs del servidor

### Base de datos vacía
- Verificar que `db.json` existe (se crea automáticamente)
- Crear servicios a través del panel admin

## 📄 Licencia

Proyecto desarrollado para Veterinaria Rabitos Alegres

## 👨‍💻 Soporte

Para issues o sugerencias, contactar al equipo de desarrollo.
