# Design Capacity Tool — Peloton

A real-time designer bandwidth tracker that connects to Asana to show who's free, when they're free, and what's shipping.

## Features

- **Dashboard** — live metrics: available designers, avg bandwidth used, freeing-up-soon count, 8-week forecast chart
- **Designers** — table + card grid view with bandwidth bars, active project list, and next-available date per designer
- **Projects** — sorted project list with status, due dates, assigned designers, and progress bars
- **Availability** — grouped by Available Now / Freeing Up / Fully Booked + Gantt-style 8-week timeline
- **Asana sync** — pulls tasks from configured project GIDs, reads allocation %, role, status, priority, and due dates from custom fields
- **Mock data** — works out-of-the-box without Asana credentials (8 sample designers, 8 sample projects)

## Quick Start

```bash
npm install
cp .env.local.example .env.local
# Fill in your ASANA_ACCESS_TOKEN + ASANA_WORKSPACE_GID + ASANA_PROJECT_GIDS
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Asana Setup

### 1. Get a Personal Access Token
Go to [app.asana.com/0/my-apps](https://app.asana.com/0/my-apps) and create a new token.

### 2. Find your Workspace GID
It is the number in the Asana URL: `https://app.asana.com/0/<WORKSPACE_GID>/home`

### 3. Find your Project GIDs
Each project GID is the number in its URL: `https://app.asana.com/0/<PROJECT_GID>/list`

### 4. Add Custom Fields to Asana Tasks
For full bandwidth tracking, add these custom fields to your tasks:

| Field | Type | Purpose |
|-------|------|---------|
| `Allocation (%)` | Number (0-100) | Designer's time commitment to this project |
| `Designer Role` | Text | e.g. "Lead Designer", "Contributor" |
| `Status` | Enum | in_progress / not_started / blocked / on_hold / complete |
| `Priority` | Enum | High / Medium / Low |
| `% Complete` | Number | Project progress (0-100) |
| `Team` | Text | e.g. "Consumer", "CFX", "Ecomm" |

If a field is absent, the tool uses sensible defaults (50% allocation, "in_progress" status, etc.).

## Environment Variables

```env
ASANA_ACCESS_TOKEN=     # Required for live data
ASANA_WORKSPACE_GID=    # Required for live data
ASANA_PROJECT_GIDS=     # Required: comma-separated project GIDs
NEXT_PUBLIC_BASE_URL=   # Optional: defaults to http://localhost:3000
```

## Tech Stack

- **Next.js 14** (App Router, Server Components)
- **TypeScript** fully typed domain models
- **Tailwind CSS** utility-first styling
- **Recharts** bandwidth forecast bar chart
- **date-fns** date calculations
- **Lucide React** icons

## Data Model

```
Designer
  currentCapacity (0-100%)
  nextAvailableDate (ISO date)
  projects[]
    allocation (%)
    projectStatus
    startDate / endDate
    role

Project
  status
  dueDate
  percentComplete
  designers[]
```

## Deployment

Deploy to Vercel:

```bash
vercel --prod
```

Set your environment variables in the Vercel dashboard.
