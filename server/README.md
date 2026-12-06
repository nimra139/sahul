# Sahulat API

Express REST API for customer, provider and admin workflows.

## Run

```powershell
npm install
npm run seed
npm run dev
```

Demo users:
- customer@sahulat.pk / Sahulat@123
- provider@sahulat.pk / Sahulat@123
- admin@sahulat.pk / Sahulat@123

## Endpoints

- POST /api/auth/register
- POST /api/auth/login
- GET /api/services
- GET /api/providers
- POST /api/providers/apply
- POST /api/bookings
- GET /api/bookings
- PATCH /api/bookings/:id/status
- POST /api/bookings/:id/pay
- GET /api/notifications
- GET /api/admin/stats
- GET /api/health
