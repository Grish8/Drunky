# Architecture

```text
React PWA --> @drunky/api-client --> Express API --> Drizzle ORM --> Neon PostgreSQL/PostGIS
                                      |                    |
                                      |                    +--> Spatial user/venue locations
                                      +--> Socket.IO --> conversation rooms
```

Shared packages hold types, constants, validation, pure business logic, and transport contracts. The web app uses platform adapters for geolocation, maps, and uploads. This keeps React Native migration straightforward.

## React Native migration

Keep `packages/shared`, `packages/validation`, `packages/business-logic`, and `packages/api-client`. Replace web location/maps/upload adapters with Expo implementations, and use `expo-secure-store` for token storage.
