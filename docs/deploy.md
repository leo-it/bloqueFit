# Deploy seguro BloqueFit

## Vercel (apps/web)
- Root: `apps/web`
- Variables: `NEXT_PUBLIC_API_URL`, Firebase públicas, `NEXT_PUBLIC_AUTH_DEV_BYPASS=false`
- Dominio HTTPS
- No exponer claves privadas de Firebase Admin

## Railway o Neon (API + Postgres)
- Root API: `apps/api`
- `DATABASE_URL` con SSL
- `NODE_ENV=production`
- `AUTH_DEV_BYPASS=false`
- `CORS_ORIGINS` solo el dominio de Vercel
- `ADMIN_EMAILS` con los emails de los admins iniciales, separados por coma
- Los coaches se invitan desde la app; el rol se activa en el primer ingreso
- `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`
- Ejecutar `prisma migrate deploy` en release
- Health: `GET /health`

## Firebase
- Authorized domains: localhost y dominio de producción
- Proveedores: email/password y Google
- El backend valida ID tokens; roles viven en Postgres

## Checklist
- HTTPS en web y API
- CORS allowlist estricta
- Helmet activo
- Rate limit en sync, logs y notificaciones
- Secretos fuera del repo
- Dev bypass apagado en producción
- Backups de Postgres
- Logs sin tokens ni claves
