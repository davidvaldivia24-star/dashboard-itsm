-- =============================================================================
-- PANEL UNIFICADO ITSM - Junta de Andalucía
-- 01_create_dbs.sql
-- =============================================================================
-- Este script se ejecuta AUTOMÁTICAMENTE la primera vez que arranca MySQL
-- Se encarga de crear todas las bases de datos y las tablas del panel
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. BASES DE DATOS
--    Creamos una base de datos para cada servicio
-- -----------------------------------------------------------------------------

-- Base de datos para Redmine (el ITSM del IAJ)
CREATE DATABASE IF NOT EXISTS redmine_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

-- Base de datos para Mantis (el ITSM de Educación)
CREATE DATABASE IF NOT EXISTS mantis_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

-- Base de datos propia del panel unificado
CREATE DATABASE IF NOT EXISTS itsm_panel
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;


-- -----------------------------------------------------------------------------
-- 2. PERMISOS
--    El usuario itsm_user (definido en docker-compose.yml) necesita
--    acceso a las tres bases de datos
-- -----------------------------------------------------------------------------

GRANT ALL PRIVILEGES ON redmine_db.* TO 'itsm_user'@'%';
GRANT ALL PRIVILEGES ON mantis_db.*  TO 'itsm_user'@'%';
GRANT ALL PRIVILEGES ON itsm_panel.* TO 'itsm_user'@'%';

FLUSH PRIVILEGES;


-- =============================================================================
-- A partir de aquí trabajamos sobre la base de datos del panel
-- =============================================================================
USE itsm_panel;


-- -----------------------------------------------------------------------------
-- 3. TABLA: itsm_sources
--    Catálogo de los sistemas ITSM integrados en el panel
--    Cada fila representa un ITSM (Redmine del IAJ, Mantis de Educación, etc.)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS itsm_sources (
  id            INT           NOT NULL AUTO_INCREMENT,
  nombre        VARCHAR(100)  NOT NULL,             -- ej: "Redmine IAJ"
  organismo     VARCHAR(150)  NOT NULL,             -- ej: "Instituto Andaluz de la Juventud"
  tipo_api      ENUM('REST', 'SOAP') NOT NULL,      -- tipo de API que usa
  url_base      VARCHAR(255)  NOT NULL,             -- URL base del ITSM
  activo        TINYINT(1)    NOT NULL DEFAULT 1,   -- 1 = activo, 0 = desactivado
  creado_en     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Insertamos los dos ITSM de la PoC
INSERT INTO itsm_sources (nombre, organismo, tipo_api, url_base) VALUES
  ('Redmine IAJ',        'Instituto Andaluz de la Juventud',  'REST', 'http://redmine:3000'),
  ('Mantis Educación',   'Consejería de Educación',           'SOAP', 'http://mantis:80');


-- -----------------------------------------------------------------------------
-- 4. TABLA: issues
--    Aquí se guardan TODOS los tickets de TODOS los ITSM normalizados
--    Es la tabla principal que consulta el panel
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS issues (
  id                  INT           NOT NULL AUTO_INCREMENT,

  -- De dónde viene este ticket
  itsm_source_id      INT           NOT NULL,             -- FK a itsm_sources
  external_id         VARCHAR(100)  NOT NULL,             -- ID del ticket en su ITSM original

  -- Datos principales del ticket
  titulo              VARCHAR(500)  NOT NULL,
  descripcion         TEXT,
  estado              VARCHAR(100),                       -- ej: "Abierto", "En progreso", "Cerrado"
  prioridad           VARCHAR(50),                        -- ej: "Baja", "Media", "Alta", "Crítica"

  -- Personas involucradas
  creado_por          VARCHAR(150),                       -- usuario que abrió el ticket
  asignado_a          VARCHAR(150),                       -- usuario responsable

  -- Fechas del ticket en el ITSM original
  fecha_creacion      DATETIME,
  fecha_actualizacion DATETIME,

  -- Enlace directo al ticket en su plataforma original
  url_issue           VARCHAR(500),

  -- Control interno de sincronización
  sincronizado_en     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id),

  -- Evita duplicados: un mismo ticket externo del mismo ITSM no puede entrar dos veces
  UNIQUE KEY uq_itsm_external (itsm_source_id, external_id),

  -- FK a itsm_sources
  CONSTRAINT fk_issue_itsm FOREIGN KEY (itsm_source_id)
    REFERENCES itsm_sources(id)
    ON DELETE CASCADE,

  -- Índices para que los filtros y ordenaciones del panel sean rápidos
  INDEX idx_estado              (estado),
  INDEX idx_prioridad           (prioridad),
  INDEX idx_itsm_source         (itsm_source_id),
  INDEX idx_fecha_creacion      (fecha_creacion),
  INDEX idx_fecha_actualizacion (fecha_actualizacion),
  INDEX idx_asignado_a          (asignado_a)

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


-- -----------------------------------------------------------------------------
-- 5. TABLA: sync_logs
--    Registro de cada ejecución del scheduler
--    Sirve para saber si las sincronizaciones van bien o hay errores
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS sync_logs (
  id                  INT           NOT NULL AUTO_INCREMENT,
  itsm_source_id      INT           NOT NULL,             -- qué ITSM se sincronizó
  inicio              DATETIME      NOT NULL,             -- cuándo empezó la sync
  fin                 DATETIME,                           -- cuándo terminó
  tickets_creados     INT           DEFAULT 0,            -- tickets nuevos insertados
  tickets_actualizados INT          DEFAULT 0,            -- tickets existentes actualizados
  estado              ENUM('EN_PROCESO', 'OK', 'ERROR') NOT NULL DEFAULT 'EN_PROCESO',
  mensaje_error       TEXT,                               -- si falló, aquí aparece el error

  PRIMARY KEY (id),

  CONSTRAINT fk_log_itsm FOREIGN KEY (itsm_source_id)
    REFERENCES itsm_sources(id)
    ON DELETE CASCADE,

  INDEX idx_log_itsm    (itsm_source_id),
  INDEX idx_log_inicio  (inicio)

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


-- =============================================================================
-- FIN DEL SCRIPT
-- Bases de datos creadas:
--   - redmine_db  → para uso interno de Redmine
--   - mantis_db   → para uso interno de Mantis
--   - itsm_panel  → tablas del panel: itsm_sources, issues, sync_logs
-- =============================================================================