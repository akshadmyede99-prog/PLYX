# PLYX - Sports Networking Platform

PLYX is a modern, full-stack web application designed to connect sports enthusiasts. Whether you want to host a casual game of football at the local park or find a competitive tennis match, PLYX helps you find, join, and manage local sports events seamlessly.

## 🚀 Features

*   **Secure Authentication**: JWT-based auth with HttpOnly secure cookies. Includes Google OAuth support.
*   **Dynamic Dashboard**: View upcoming matches, active requests, and explore sports in your area.
*   **Match Hosting & Joining**: Create new matches, set skill requirements, and manage incoming join requests as an organizer.
*   **Real-time Chat**: Dedicated chat rooms for every match powered by Socket.IO.
*   **Ratings & Reviews**: Post-match skill and sportsmanship rating system to ensure community quality.
*   **Live Notifications**: Get instant updates when your join requests are accepted or when someone comments in your match.
*   **Player Profiles**: Public profiles showcasing average ratings, past matches, and reviews.

## 🛠 Tech Stack

**Frontend**
*   React 19 + Vite
*   TailwindCSS 4
*   React Router DOM
*   Axios
*   Socket.IO Client
*   Lucide React (Icons)

**Backend**
*   Node.js + Express 5
*   Prisma ORM
*   PostgreSQL (Neon)
*   Socket.IO
*   JWT & Bcrypt
*   Helmet, Morgan, Express-Rate-Limit

## 🗄 Architecture & Database Schema

The backend uses a structured modular monolith pattern (`src/modules/*`).
Prisma handles the PostgreSQL database schema:
*   `User`: Core authentication credentials and role.
*   `Profile`: Public user data, avatars, and bios.
*   `Sport`: Available sports (Tennis, Football, Basketball, Cricket, etc.).
*   `Match`: Event details, location, status, and organizer.
*   `Participation`: Join requests mapping users to matches (PENDING, ACCEPTED).
*   `Message`: Chat messages linked to a specific match.
*   `Notification`: System notifications for users.
*   `Rating`: Post-match reviews.

## 🔌 API Endpoints

*   `POST /api/auth/register` - Create an account
*   `POST /api/auth/login` - Authenticate & receive HttpOnly cookie
*   `GET /api/profiles/:id` - Fetch user profile and stats
*   `POST /api/matches` - Host a new match
*   `POST /api/matches/:id/join` - Request to join a match
*   `PUT /api/matches/:id/requests/:userId` - Accept/Reject players
*   `POST /api/ratings` - Submit a review for a player

## 💻 Local Setup

1.  **Clone the repository**:
    ```bash
    git clone https://github.com/your-username/plyx.git
    cd plyx
    ```

2.  **Backend Setup**:
    ```bash
    cd backend
    npm install
    # Copy .env.example to .env and fill in DATABASE_URL and JWT_SECRET
    npx prisma generate
    npx prisma db push
    node prisma/seed.js
    npm run dev
    ```

3.  **Frontend Setup**:
    ```bash
    cd ../frontend
    npm install
    npm run dev
    ```

4.  **Access the App**:
    Open `http://localhost:5173` in your browser.

## ☁️ Deployment Instructions

### Backend (Render / Railway)
The backend is configured for automated deployment via `render.yaml`.
1.  Connect your GitHub repository to Render.
2.  Select the `backend` directory.
3.  Set the environment variables:
    *   `NODE_ENV=production`
    *   `DATABASE_URL` (Your Neon PostgreSQL connection string)
    *   `JWT_SECRET` (A strong random string)
    *   `CLIENT_URL` (Your frontend Vercel URL)
4.  Deploy!

### Frontend (Vercel)
The frontend includes a `vercel.json` for React Router support.
1.  Connect your GitHub repository to Vercel.
2.  Select the `frontend` directory as the Root Directory.
3.  Set the environment variable:
    *   `VITE_API_URL` (Your deployed Render backend URL, e.g., `https://plyx-api.onrender.com/api`)
4.  Deploy!

## 🔒 Environment Variables

**Backend (`backend/.env`)**
```env
DATABASE_URL="postgresql://user:pass@ep-rest-of-url.neon.tech/plyx?sslmode=require"
JWT_SECRET="your-super-secret-key"
CLIENT_URL="https://plyx.vercel.app"
NODE_ENV="production"
PORT=5000
```

**Frontend (`frontend/.env`)**
```env
VITE_API_URL="https://plyx-api.onrender.com/api"
VITE_GOOGLE_CLIENT_ID="your-google-client-id"
```

## 🔮 Future Improvements

*   **Google Maps Integration**: Replace manual coordinate input with an interactive map picker for match locations.
*   **Push Notifications**: Implement Web Push API for offline mobile notifications.
*   **Match Discovery**: Advanced filtering by distance, skill level, and date ranges.
*   **Tournaments**: Support for brackets and team registrations.
