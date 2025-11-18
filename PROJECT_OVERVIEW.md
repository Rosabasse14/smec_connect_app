# SMEC Connect - Project Overview

Official companion platform for Semaine Mondiale de l'Entrepreneuriat au Cameroun (World Entrepreneurship Week in Cameroon).

## Features Implemented

### 1. Event Schedule
- Centralized calendar showing national and regional activities
- Event registration system
- Event filtering by type and region
- Real-time event status tracking

### 2. Notifications System
- Instant alerts for program changes and announcements
- Priority-based notification system (urgent, high, medium, low)
- Read/unread status tracking
- Targeted notifications by role and region

### 3. Networking Space
- Participant directory with search functionality
- Profile viewing by role (entrepreneurs, students, mentors, etc.)
- Direct messaging capability
- Organization and region filtering

### 4. Delegate Dashboard
- Regional participation tracking
- Event metrics and statistics
- Startup counting and monitoring
- Period-based reporting system

### 5. Resource Hub
- Access to presentations, videos, and materials
- Category-based filtering (business planning, funding, marketing, legal, technology)
- Download tracking
- Multilingual resource descriptions

### 6. Feedback System
- Real-time surveys with multiple question types (text, rating, choice)
- Event-specific feedback collection
- Response tracking
- Active/closed survey status

### 7. Multilingual Interface
- Full English and French support
- User language preference persistence
- Context-aware translations throughout the app

## Technical Stack

- **Frontend**: React.js with TypeScript
- **Styling**: Tailwind CSS
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth with email/password
- **Icons**: Lucide React
- **Build Tool**: Vite

## User Roles

1. **Entrepreneur** - Primary user accessing events and resources
2. **Student** - Educational program participant
3. **Delegate** - Regional coordinator with dashboard access
4. **Mentor** - Advisor and guide for participants
5. **Sponsor** - Event and program sponsor
6. **Staff** - Ministry staff (MINPMEESA) with full access
7. **Media** - Media partner with content access

## Database Schema

- **profiles** - User information and preferences
- **events** - Event listings with bilingual content
- **event_registrations** - User event signups
- **notifications** - System announcements and alerts
- **notification_reads** - Tracking read status
- **resources** - Materials and documents
- **feedback_surveys** - Survey definitions
- **feedback_responses** - User survey submissions
- **messages** - Direct messaging between users
- **regional_stats** - Delegate tracking data

## Security

- Row Level Security (RLS) enabled on all tables
- Role-based access control
- Authenticated user verification
- Secure password requirements
- Data encryption at rest

## Getting Started

1. Install dependencies: `npm install`
2. Configure environment variables in `.env`
3. Run development server: `npm run dev`
4. Build for production: `npm run build`

## Environment Variables

```
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```