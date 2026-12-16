# Security

Authentication uses HTTP-only, SameSite access and refresh cookies. Admin authentication uses separate `admin_` cookie names and an admin scope JWT. CORS allows only configured origins.

- Passwords use bcrypt with cost 12.
- Protected API middleware verifies account role, status, scope, and deletion state.
- RBAC permission wildcard matching is shared with the `*` super-admin permission.
- All admin mutations call the audit logger.
- Raw GPS coordinates are stored only in `user_locations` and are never returned in discovery or match DTOs.
- Venue coordinates are public; venue proximity uses PostGIS geography.
- PostGIS ST_DWithin applies server-side radius limits.
- Rate limits cover general traffic, authentication, chat, and swipes.
- Uploads are restricted to multer multipart handling and stored outside public source output.
