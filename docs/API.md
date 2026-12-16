# API

All routes use JSON unless documented. Protected routes require the HTTP-only access cookie or Bearer token.

| Method | Endpoint | Auth | Body |
|---|---|---|---|
| POST | /api/auth/register | public | registerSchema |
| POST | /api/auth/login | public | loginSchema |
| POST | /api/auth/logout | user | none |
| GET | /api/auth/me | user | none |
| POST | /api/auth/verify-email | public | token |
| POST | /api/auth/password-reset/request | public | email |
| POST | /api/auth/password-reset/confirm | public | token,password |
| GET/PATCH | /api/profile/me | user | updateProfileSchema |
| POST | /api/profile/photos | user | multipart photo |
| DELETE | /api/profile/account | user | none |
| GET | /api/discovery/feed | user | radiusKm,interests,drinks,availability,page,pageSize |
| POST | /api/discovery/availability | user | status,radiusKm |
| POST | /api/discovery/location | user | latitude,longitude,accuracyM |
| POST | /api/discovery/swipe | user | targetId,direction |
| GET | /api/matches | user | none |
| DELETE | /api/matches/:id | user | none |
| GET | /api/chat/conversations | user | none |
| GET | /api/chat/conversations/:id/messages | user | none |
| GET | /api/venues/nearby | public | latitude,longitude,radiusKm,category |
| GET/POST | /api/meetups | user | invite fields |
| POST | /api/meetups/:id/respond | user | status |
| POST | /api/meetups/:id/cancel | user | none |
| POST/DELETE | /api/safety/reports, /api/safety/blocks/:userId | user | report/block fields |
| GET/POST | /api/safety/trusted-contacts | user | name,phone,email |
| GET/POST | /api/notifications | user | none/read-all |
| GET/PUT | /api/notifications/preferences | user | preference booleans |
| GET/POST | /api/billing/plans, /api/billing/subscribe | user | provider |
| GET | /api/billing/payments | user | none |

Admin endpoints are mounted under `/api/admin` and require admin scope plus the matching RBAC permission:
`/auth/login`, `/auth/mfa`, `/auth/me`, `/stats`, `/users`, `/users/:id/action`, `/reports`, `/verifications`,
`/venues`, `/admins`, `/settings`, `/audit-logs`, `/notifications/send`, `/payments`.
