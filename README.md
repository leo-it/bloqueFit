# BloqueFit

MVP web para coaches y alumnos.

## Desarrollo

1. Copiar `.env.example` a `.env`
2. Pedir autorización e instalar dependencias con `npm install`
3. Levantar Postgres y completar `DATABASE_URL`
4. `npm run db:generate && npm run db:migrate && npm run db:seed`
5. `npm run dev:api` (puerto 3011) y `npm run dev:web` (puerto 3010)

Con `AUTH_DEV_BYPASS=true` se entra con contraseña `bloquefit`:
- coach@bloquefit.local (admin, también trabaja como coach)
- lucia@bloquefit.local
- martin@bloquefit.local

`ADMIN_EMAILS` define los admins iniciales. Los coaches se invitan desde la app.
