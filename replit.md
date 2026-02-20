# ConnectHub

## Overview
ConnectHub is a SaaS mobile app for managing business integrations. Built with Expo (React Native) frontend and Express backend with PostgreSQL database.

## Architecture
- **Frontend**: Expo Router (file-based routing), React Native, TypeScript, React Query, Secure Store
- **Backend**: Express, JWT authentication, PostgreSQL (Drizzle ORM)
- **Database**: PostgreSQL with tables: users, integrations, uploads

## Features
1. **Authentication** - Email/password with JWT tokens, secure refresh token handling
2. **Dashboard** - Overview of connected integrations and stats
3. **WhatsApp Business Integration** - Connect Cloud API, store credentials, send test messages
4. **Google Business Profile** - Connect via access token, fetch profile details
5. **Data Upload** - CSV/JSON file upload with server-side parsing and validation
6. **Profile** - User profile management, sign out

## Project Structure
### Frontend
- `app/` - Expo Router pages (tabs, auth, integration screens)
- `components/` - Reusable UI components
- `contexts/` - React context providers (AuthContext)
- `lib/` - API client, query client
- `constants/` - Theme colors

### Backend
- `server/index.ts` - Express server setup
- `server/routes.ts` - API route registration
- `server/controllers/` - Route handlers (auth, integrations, uploads)
- `server/middleware/` - JWT auth middleware
- `server/db.ts` - Database connection
- `server/storage.ts` - Data access layer
- `shared/schema.ts` - Drizzle ORM schema

## Recent Changes
- Initial build: Full-stack ConnectHub app with auth, dashboard, integrations, and uploads

## User Preferences
- Clean, minimal architecture
- Production-style error handling
- No unnecessary libraries
