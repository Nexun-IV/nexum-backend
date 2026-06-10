# SwiftRemit — Backend API

REST API and on-chain event indexer for SwiftRemit, built with Express, TypeScript, Prisma, and ethers.js.

## Responsibilities

- Serves transfer, agent, and user data to the frontend
- Listens to `SwiftRemit` contract events and syncs state into PostgreSQL in real time
- Provides fee quote proxying and paginated transfer listings

## Tech Stack

| Layer | Library |
|---|---|
| Framework | Express 4 |
| Language | TypeScript 5 |
| ORM | Prisma 5 (PostgreSQL) |
| Chain listener | ethers.js v6 |
| Validation | Zod |
| Security | Helmet, cors, express-rate-limit |

## Setup

```bash
npm install
```

Copy the root `.env.example` to `.env` and fill in `DATABASE_URL`, `CONTRACT_ADDRESS`, and `RPC_URL`.

```bash
# Generate Prisma client
npm run db:generate

# Run migrations
npm run db:migrate

# Start dev server (hot reload)
npm run dev
```

The API starts on `http://localhost:4000` by default.

## API Reference

### Transfers

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/transfers` | List transfers (optional `?status=PENDING`) |
| `GET` | `/api/transfers/:id` | Get transfer by UUID or on-chain ID |
| `GET` | `/api/transfers/by-sender/:address` | Transfers by sender wallet address |
| `GET` | `/api/transfers/quote?amount=` | Fee quote for a given gross amount (micro-USDC) |

### Agents

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/agents` | List all active agents |
| `GET` | `/api/agents/:address` | Agent detail with recent transfers |
| `GET` | `/api/agents/:address/transfers` | All transfers assigned to an agent |
| `GET` | `/api/agents/on-chain/active` | Active agents read directly from the contract |

### Users

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/users` | Upsert user by wallet address (called on wallet connect) |
| `GET` | `/api/users/:address` | User profile with recent transfers |

### Health

```
GET /health  →  { "status": "ok" }
```

## Environment Variables

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `PORT` | Server port (default: `4000`) |
| `FRONTEND_URL` | Allowed CORS origin |
| `CONTRACT_ADDRESS` | Deployed `SwiftRemit` contract address |
| `RPC_URL` | JSON-RPC endpoint the event listener connects to |

## Project Structure

```
src/
├── app.ts                  Express app setup
├── index.ts                Entry point + event listener bootstrap
├── lib/
│   ├── contract.ts         ethers.js contract helpers
│   └── prisma.ts           Prisma client singleton
├── middleware/
│   ├── errorHandler.ts     Centralised error handler
│   └── validate.ts         Zod request validation
├── routes/
│   ├── transfers.ts
│   ├── agents.ts
│   └── users.ts
└── services/
    └── contractListener.ts On-chain event → DB sync
```
