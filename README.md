# Plate

Cross-platform fitness and social mobile app built with Expo and React Native. Plate lets users discover exercises, build personalized workout routines, and share their training journey with a fitness community through posts, likes, comments, and user profiles.

<p align="center">
  <img src="./docs/images/photo1.jpeg" alt="Plate app screenshot 1" width="240" />
  &nbsp;&nbsp;
  <img src="./docs/images/photo2.jpeg" alt="Plate app screenshot 2" width="240" />
</p>

## Key Features

- **Authentication**: Email/password sign-up and login, Google OAuth, and persistent sessions via Supabase Auth.
- **Exercise Catalog & Filters**: Browse exercises powered by the MuscleLib API, filter by muscle group, difficulty level, and force type, and inspect detailed instructions and images.
- **Saved Exercises & Routines**: Bookmark favorite exercises and organize them into custom workout routines.
- **Social Feed**: Create posts with text, cloud-hosted photos, and attached routines; like posts, comment on posts, delete your own posts/comments, and follow other users.
- **User Profiles**: View your own profile and other users' profiles from the feed, edit profile details and profile picture, and browse each user's posts and follower/following counts.

## Tech Stack

- **[Expo](https://expo.dev/)** & **[React Native](https://reactnative.dev/)**
- **[TypeScript](https://www.typescriptlang.org/)**
- **[Expo Router](https://docs.expo.dev/router/introduction/)**
- **[Supabase](https://supabase.com/)** (Auth, PostgreSQL with RLS & Cloud Storage)
- **[MuscleLib API](https://github.com/MuscleLib)** (Exercise catalog)

## Exercises API

Exercise data, filters, and media are powered by **[MuscleLib](https://github.com/MuscleLib)** ([API Docs](https://musclelib-docs.vercel.app/en/docs)).

## Database Schema

Plate uses PostgreSQL on Supabase with Row Level Security (RLS) enabled across all tables, plus Supabase Storage (`photos` bucket) for profile avatars and post images.

![Plate Database Schema](./docs/images/schema-db.svg)

For full table columns, constraints, and RLS policies, see [docs/schema-db.md](./docs/schema-db.md).

## Getting Started

1. **Clone the repository**

   ```bash
   git clone https://github.com/marioswc/plate.git
   cd plate
   ```

2. **Install dependencies**

   ```bash
   pnpm install
   ```

   _(Or with npm: `npm install`)_

3. **Start the development server**

   ```bash
   pnpm start
   ```

   _(Or with npm: `npx expo start`)_

   From the terminal, you can open the app in the **iOS Simulator**, **Android Emulator**, **Expo Go**, or a **Development Build**.
