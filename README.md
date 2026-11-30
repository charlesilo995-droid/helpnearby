# HelpNearby

A worldwide marketplace that helps people discover and book local service providers.

## Platforms
- Web
- Android
- iOS

## Technology
- Expo SDK 58 / React Native
- TypeScript
- Supabase Auth and Postgres
- GitHub for version control
- Cloudflare Pages for web hosting

## Product areas
- Discover services by category and location
- Customer and provider accounts
- Provider service listings
- Booking requests and booking management
- Customer/provider messaging
- Reviews and favourites

## Current build status
- Home screen reads service categories and active service listings from Supabase.
- Search and category filtering run against the loaded service listings.
- Supabase client is configured for persistent sessions using Expo SQLite.
- Authentication screens, provider publishing, bookings and messaging are still being implemented.
- The database currently has 11 service categories and no active service listings yet.

## Web deployment
Cloudflare Pages builds the Expo web app with `npm run build` and publishes the `dist` directory. The Cloudflare project supplies `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` as build environment variables.

## Local setup
1. Install Node.js 22 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env`.
4. In the HelpNearby Supabase dashboard, open **Project Settings → API Keys** and copy the Project URL and **Publishable key** into the matching variables in `.env`.
5. Run `npm run start` and open the project in Expo Go.

For EAS builds, add the same two `EXPO_PUBLIC_` variables to the Expo project's environment settings for the environments you build.

Never commit `.env`, access tokens, Supabase secret keys, or service-role keys. A publishable key is intended for client apps; Row Level Security must protect every exposed table.
