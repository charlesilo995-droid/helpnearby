# HelpNearby

A worldwide marketplace that helps people discover and book trusted local service providers.

## Platforms
- Web
- Android
- iOS

## Technology
- Expo SDK 58 / React Native
- TypeScript
- Supabase (authentication and database)
- GitHub for version control

## Product areas
- Discover services by category and location
- Customer and provider accounts
- Provider service listings
- Booking requests and booking management
- Customer/provider messaging
- Reviews and favourites

## Getting started
1. Install Node.js 22.13 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and add the Supabase project URL and publishable key.
4. Run `npm run start`.

Never commit `.env`, access tokens, Supabase secret keys, or service-role keys.

## Backend
The HelpNearby Supabase project is maintained separately. Frontend authorization must always be enforced by Supabase Row Level Security; never rely on UI checks alone.
