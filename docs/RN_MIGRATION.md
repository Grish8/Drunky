# React Native migration

The React Native app should live in `apps/mobile` and reuse:

- `@drunky/shared` for contracts and constants
- `@drunky/validation` for forms
- `@drunky/business-logic` for age, distance, swipe, plan, and premium calculations
- `@drunky/api-client` with an `expo-secure-store` token adapter

Implement platform-specific adapters:

- Location: Expo Location
- Notifications: Expo Notifications
- Maps: Expo/Google Maps deep links
- Upload: Expo ImagePicker plus FormData
- Push: Web Push adapter for PWA and Expo push notifications for native
