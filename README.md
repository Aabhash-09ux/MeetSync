# MeetSync

MeetSync is a real-time video meeting application built with React, Node.js, Express, PostgreSQL, Clerk, Socket.IO, and WebRTC. Users can create or join meetings, communicate through video/audio and chat, and collaborate using a shared whiteboard.

## Features

- User registration and sign-in using Clerk
- Create meetings and share meeting IDs
- Join meetings using a meeting ID
- Pre-join lobby with camera and microphone preview
- Peer-to-peer video and audio calls using WebRTC
- Microphone and camera controls
- Screen sharing
- Real-time collaborative whiteboard
- In-meeting chat with messages stored in PostgreSQL
- Meeting history, duration and participant information
- Downloadable chat transcripts
- Free and Premium subscription limits enforced by the backend
- Admin dashboard for authorized email addresses

> **Note:** The Pricing page displays plan information, but Clerk Billing checkout is not yet wired up. WebRTC uses a peer-to-peer mesh architecture. For larger meetings, consider an SFU-based solution such as LiveKit or mediasoup.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, React Router |
| Backend | Node.js, Express |
| Database | PostgreSQL (Neon-compatible) |
| Authentication | Clerk |
| Real-time communication | Socket.IO |
| Audio/video | WebRTC |
| Styling and icons | CSS, Lucide React |

## Project Structure

```text
MeetSync/
├── backend/
│   ├── src/
│   │   ├── controllers/
│   │   ├── db/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── socket/
│   │   └── utils/
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── lib/
│   │   └── pages/
│   ├── .env.example
│   └── package.json
├── DEPLOY_UPDATES.md
└── README.md
```

## Requirements

Install the following before running the project:

- Node.js (LTS version recommended)
- npm
- A PostgreSQL database (for example, a Neon project)
- A Clerk application

## Installation and Local Setup

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/YOUR_REPOSITORY.git
cd MeetSync
```

Replace the repository URL and directory name with your own GitHub repository details.

### 2. Configure the database

1. Create a PostgreSQL project at [Neon](https://neon.tech/).
2. Copy the database connection string from the Neon dashboard.
3. Keep the connection string ready for the backend environment file.

### 3. Configure Clerk authentication

1. Create an application at [Clerk Dashboard](https://dashboard.clerk.com/).
2. Copy the Clerk **Publishable Key** and **Secret Key**.
3. Add the publishable key to the frontend environment file and the secret key to the backend environment file.
4. If using Clerk Billing, configure the `free` and `premium` plans. The premium plan slug should match `CLERK_PREMIUM_PLAN_SLUG`.
5. Optionally configure the Clerk webhook at `/api/users/webhook` and set its signing secret as `CLERK_WEBHOOK_SECRET`.

### 4. Configure and run the backend

Open a terminal in the project root:

```bash
cd backend
```

Create the local environment file:

```bash
cp .env.example .env
```

On Windows PowerShell, use:

```powershell
Copy-Item .env.example .env
```

Edit `backend/.env` and provide the required values:

```env
PORT=5000
CLIENT_URL=http://localhost:5173
DATABASE_URL=YOUR_POSTGRES_CONNECTION_STRING
CLERK_SECRET_KEY=YOUR_CLERK_SECRET_KEY
CLERK_PUBLISHABLE_KEY=YOUR_CLERK_PUBLISHABLE_KEY
CLERK_WEBHOOK_SECRET=YOUR_CLERK_WEBHOOK_SECRET
CLERK_PREMIUM_PLAN_SLUG=premium
ADMIN_EMAILS=your-email@example.com
```

Then install dependencies, create the database tables, and start the backend:

```bash
npm install
npm run migrate
npm run dev
```

The backend runs at `http://localhost:5000`.

### 5. Configure and run the frontend

Open a second terminal from the project root:

```bash
cd frontend
```

Create the frontend environment file:

```bash
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Edit `frontend/.env`:

```env
VITE_CLERK_PUBLISHABLE_KEY=YOUR_CLERK_PUBLISHABLE_KEY
VITE_API_URL=http://localhost:5000
VITE_SOCKET_URL=http://localhost:5000
```

Install dependencies and start Vite:

```bash
npm install
npm run dev
```

Open the local URL printed by Vite, normally `http://localhost:5173`.

## Environment Variables

### Backend

| Variable | Purpose |
|---|---|
| `PORT` | Backend server port; defaults to `5000` |
| `CLIENT_URL` | Frontend origin allowed by CORS and Socket.IO |
| `DATABASE_URL` | PostgreSQL connection string |
| `CLERK_SECRET_KEY` | Clerk server-side secret key |
| `CLERK_PUBLISHABLE_KEY` | Clerk publishable key |
| `CLERK_WEBHOOK_SECRET` | Clerk webhook signing secret |
| `CLERK_PREMIUM_PLAN_SLUG` | Clerk Premium plan slug; defaults to `premium` |
| `ADMIN_EMAILS` | Comma-separated email addresses allowed to access `/admin` |

### Frontend

| Variable | Purpose |
|---|---|
| `VITE_CLERK_PUBLISHABLE_KEY` | Clerk publishable key |
| `VITE_API_URL` | Backend API base URL |
| `VITE_SOCKET_URL` | Socket.IO server URL |
| `VITE_TURN_URL` | Optional TURN server URL for WebRTC |
| `VITE_TURN_USERNAME` | Optional TURN username |
| `VITE_TURN_CREDENTIAL` | Optional TURN credential |

Do not commit `.env` files or expose secret keys. Use `.env.example` as a template and add real values only to your local environment or hosting provider's environment-variable settings.

## Available Commands

### Backend (`backend/`)

| Command | Description |
|---|---|
| `npm install` | Install backend dependencies |
| `npm run dev` | Run the backend with nodemon |
| `npm start` | Start the backend |
| `npm run migrate` | Create/update database tables using the migration script |

### Frontend (`frontend/`)

| Command | Description |
|---|---|
| `npm install` | Install frontend dependencies |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Build the production frontend |
| `npm run preview` | Preview the production build locally |

## Admin Access

To enable the admin dashboard, set `ADMIN_EMAILS` in `backend/.env` to one or more comma-separated email addresses:

```env
ADMIN_EMAILS=admin@example.com,another@example.com
```

A signed-in user whose email matches this list can access `/admin`. Leave the variable empty to disable admin access.

## WebRTC and TURN Server

MeetSync uses WebRTC for peer-to-peer media connections and Socket.IO for signaling. The project can use free STUN servers, but some networks require a TURN server to establish reliable connections.

To configure an optional TURN service, set `VITE_TURN_URL`, `VITE_TURN_USERNAME`, and `VITE_TURN_CREDENTIAL` in the frontend environment. The repository's `DEPLOY_UPDATES.md` contains additional TURN and deployment notes.

## Deployment

The repository includes deployment configuration files for Railway (`backend/railway.json`) and Vercel (`frontend/vercel.json`). Configure the required environment variables on each hosting platform and point the frontend to the deployed backend URL.

For the project's existing deployment/update walkthrough, see [DEPLOY_UPDATES.md](./DEPLOY_UPDATES.md).

## Troubleshooting

- **Database connection error:** Check `DATABASE_URL`, network access, and the Neon connection string.
- **Clerk authentication does not work:** Confirm the publishable and secret keys are from the same Clerk application and that the frontend key is set correctly.
- **Frontend cannot reach the backend:** Check `VITE_API_URL`, `VITE_SOCKET_URL`, and backend `CLIENT_URL`.
- **Video call does not connect:** Test with both participants on different networks and configure a TURN server if necessary.
- **Changes do not appear after deployment:** Check the deployment logs and hard-refresh the browser.

## License

No license file is currently included in this repository. Add a `LICENSE` file if you intend to publish the project under a specific open-source license.
