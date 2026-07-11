# Legends MVP

Scaffolding base con Next.js 16, React 19, TypeScript, Tailwind CSS 4, Supabase y `next-intl`.

## Requisitos

- Node.js 20.9 o superior
- pnpm 11

## Desarrollo

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

La aplicación estará disponible en `http://localhost:3000/es` y `http://localhost:3000/ca`. El endpoint de salud es `GET /api/health`.

## Comandos

```bash
pnpm dev          # Servidor local
pnpm build        # Build de producción
pnpm check        # Formato, lint, tests y tipos
pnpm test:watch   # Tests en modo watch
```

## Estructura

```text
src/
├── app/          # App Router y Route Handlers
├── i18n/         # Routing y configuración de idiomas
├── lib/
│   ├── api/      # Wrappers de API para Client Components
│   ├── db/       # Acceso a datos
│   ├── services/ # Lógica de negocio
│   └── supabase/ # Clientes de navegador y servidor
└── types/        # Tipos de dominio compartidos
```

Consulta `AGENTS.md` para las convenciones de ingeniería y `BUILD_MANUAL.md` para el alcance inicial del producto.
