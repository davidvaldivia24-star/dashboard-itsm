# Panel Unificado de Gestión de Tickets ITSM
### Junta de Andalucía — Prueba de Concepto

Panel web que centraliza y unifica los tickets de múltiples sistemas ITSM (Redmine y Mantis) en una sola interfaz.

---

##  Requisito previo — Docker Desktop

Antes de nada, necesitas tener **Docker Desktop** instalado y **corriendo** en tu ordenador.

Si no lo tienes, descárgalo aquí:
 https://www.docker.com/products/docker-desktop/

Una vez instalado, ábrelo y espera a que aparezca **"Engine running"** en la parte inferior.

---

##  Cómo arrancar el proyecto

### Opción 1 — Arranque automático (recomendado)

En la carpeta del proyecto encontrarás el archivo **`arrancar.bat`**.

Haz **doble clic** sobre él y automáticamente:
- Arrancará todos los servicios con Docker
- Esperará a que estén listos
- Abrirá el navegador con todas las URLs

> Asegúrate de que Docker Desktop está abierto y corriendo antes de ejecutarlo.

---

### Opción 2 — Arranque manual

**1.** Abre una terminal (CMD) en la carpeta del proyecto

**2.** Ejecuta:
```
docker-compose up -d
```

**3.** Espera 2-3 minutos y abre el navegador en:

| Servicio | URL |
|---|---|
|  Panel ITSM | http://localhost |
|  Redmine (IAJ) | http://localhost:3000 |
|  Mantis (Educación) | http://localhost:8080 |
|  API Backend | http://localhost:4000/health |

---

##  Credenciales de acceso

**Redmine:**
- Usuario: `admin`
- Contraseña: `admin` (te pedirá cambiarla en el primer acceso)

**Mantis:**
- Usuario: `administrator`
- Contraseña: `root`

---

## Primera configuración de Mantis

La primera vez que arranques el proyecto, Mantis necesita instalarse. Sigue estos pasos:

**1.** Ve a `http://localhost:8080/admin/install.php`

**2.** Rellena el formulario con estos datos:
- **Hostname**: `mysql-mantis`
- **Username**: `root`
- **Password**: `rootpass`
- **Database name**: `mantis`
- **Admin Username**: `root`
- **Admin Password**: (déjalo vacío)

**3.** Haz clic en **"Install/Upgrade Database"**

**4.** Inicia sesión con `administrator` / `root`

---

##  Primera configuración de Redmine

**1.** Ve a `http://localhost:3000`

**2.** Inicia sesión con `admin` / `admin`

**3.** Cambia la contraseña cuando te lo pida

**4.** Activa la API REST en:
`http://localhost:3000/settings?tab=api` → marca **"Activar servicio web REST"** → Guardar

**5.** Obtén la API Key en:
`http://localhost:3000/my/account` → **"Mostrar"** junto a "Clave de acceso API"

**6.** Abre el archivo `docker-compose.yml` y reemplaza `PON_AQUI_TU_API_KEY_DE_REDMINE` con tu API Key

**7.** Reinicia el backend:
```
docker-compose restart backend
```

---

##  Cómo parar el proyecto

Abre una terminal en la carpeta del proyecto y ejecuta:
```
docker-compose down
```

---

## Estructura del proyecto

```
dashboard_ITSM/
├── arrancar.bat            → arranque automático (doble clic)
├── docker-compose.yml      → orquestación de todos los servicios
├── README.md               → este archivo
├── mysql/init/             → scripts SQL de inicialización
├── backend/                → API Node.js + TypeScript + scheduler
└── frontend/               → Panel Angular + Angular Material
```

---

##  Arquitectura

| Componente | Tecnología | Puerto |
|---|---|---|
| Panel web | Angular + Angular Material | 80 |
| API Backend | Node.js + Express + TypeScript | 4000 |
| Base de datos panel | MySQL 8 | 3306 |
| Redmine (IAJ) | Redmine 5.1 | 3000 |
| Mantis (Educación) | MantisBT latest | 8080 |
| Base de datos Mantis | MySQL 5.7 | 3307 |

La sincronización se ejecuta automáticamente cada **10 minutos**.