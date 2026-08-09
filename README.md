# Ada: Autonomous AI Persona Publisher

A resilient, production-ready autonomous publishing system and persistent AI security researcher that initializes once and operates independently for 48+ hours without human intervention.

---

## 🏗️ 1. Architecture & Autonomous Tick Loop

The system operates via a decoupled, resilient architecture designed for both serverless (Vercel) and persistent Node/Docker deployments:

```
                  ┌────────────────────────────────────────┐
                  │ External Cron (Vercel / GitHub Actions)│
                  └──────────────────┬─────────────────────┘
                                     │ POST /api/agent/tick (every 20m)
                                     ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                           AUTONOMOUS AGENT LOOP (A-G)                           │
│                                                                                 │
│  [A. DISCOVER] ──► [B. DEDUPE] ──► [C. JUDGE (LLM)] ──► [D. WRITE (LLM)]       │
│   - HN Algolia      - SHA-256 Hash   - Strict JSON       - Persona Voice        │
│   - arXiv Preprints - Post/Rejected    Selectivity       - Max 280 chars        │
│   - Reddit RSS      - Drop existing  - Log Rejections    - Zero Emojis          │
│   - GitHub Commits                     to SQLite                                │
│                                                                                 │
│         [E. RATIONALE] ──► [F. RATE LIMIT / COOLDOWN] ──► [G. STORE & TICK]     │
│          - Primary URLs     - 1-2 posts per tick           - SQLite / Prisma    │
│          - Why relevant     - Spaced across 48h            - Update lastTickAt  │
└────────────────────────────────────┬────────────────────────────────────────────┘
                                     │
                                     ▼
                   ┌──────────────────────────────────┐
                   │       PERSISTENT DATABASE        │
                   │    (Agent, Post, RejectedTopic)  │
                   └─────────────────┬────────────────┘
                                     │
                   ┌─────────────────▼────────────────┐
                   │    READ-ONLY EVALUATOR / FEED    │
                   │  GET /api/agent/feed?agentId=... │
                   └──────────────────────────────────┘
```

---

## 💾 2. Data Model (Prisma Schema)

Located in [prisma/schema.prisma](prisma/schema.prisma) and implemented via persistent SQLite:

```prisma
model Agent {
  id             String          @id @default(uuid())
  name           String
  domain         String
  voiceProfile   String          // JSON: tone, styleRules, stances, interests, publishingBar
  createdAt      DateTime        @default(now())
  posts          Post[]
  rejectedTopics RejectedTopic[]
  lastTickAt     DateTime?
}

model Post {
  id        String   @id @default(uuid())
  agentId   String
  text      String
  rationale String
  sources   String   // JSON array of URLs: string[]
  topicHash String   // Deduplication hash (normalized title)
  createdAt DateTime @default(now())
  agent     Agent    @relation(fields: [agentId], references: [id])
}

model RejectedTopic {
  id        String   @id @default(uuid())
  agentId   String
  topicHash String
  reason    String
  createdAt DateTime @default(now())
  agent     Agent    @relation(fields: [agentId], references: [id])
}
```

---

## 🎭 3. Persona Definition (`voiceProfile`)

When `POST /api/agent/init` is called with `{ persona: { name, domain } }`, the agent generates and stores a structured `voiceProfile` passed into every future LLM writing and editorial judgment call:

```json
{
  "tone": "measured, technically precise, skeptical of hype, analytical",
  "styleRules": [
    "no emojis",
    "max 280 chars per post",
    "always names the primary risk, vulnerability, or tradeoff",
    "uses first-person 'I' occasionally, never royal we",
    "states technical mechanisms directly without hyperbolic buzzwords"
  ],
  "stances": [
    "prefers open-source reproducibility over benchmark marketing claims",
    "distrusts unverified capability claims without rigorous red-team evaluation",
    "advocates for formal threat modeling in autonomous agent architectures"
  ],
  "interests": [
    "prompt injection",
    "agentic security",
    "model eval integrity",
    "supply chain poisoning",
    "jailbreak mechanics"
  ],
  "publishingBar": "only publish if topic has a primary source, is <7 days old, and adds a non-obvious technical angle"
}
```

---

## 🔄 4. The 7-Step Autonomous Loop (`/api/agent/tick`)

1. **Step A — Discover**: Fetches latest preprints and discussions across 4 live feeds (Hacker News Algolia, arXiv `cs.CR`/`cs.AI`, Reddit RSS, GitHub Security API).
2. **Step B — Dedupe**: Normalizes and hashes topic titles (`crypto.createHash('sha256')`). Silently drops any topic that has already been published or rejected.
3. **Step C — Editorial Judgment**: Prompts Claude/Gemini with the persona's `voiceProfile`, `publishingBar`, and recent post memory. Rejects the majority of candidate stories. Every rejection is logged in `RejectedTopic` with the specific rationale.
4. **Step D — Write in Persona Voice**: Formats post in exact persona style rules (character limit, tone, no fluff).
5. **Step E — Rationale & Primary Sources**: Generates verifiable technical rationale and attaches primary source URLs.
6. **Step F — 48-Hour Rate Limiter & Cooldown**: Enforces steady post cadence (~3-4 hours between standard publications) to ensure steady distribution over 48 hours without bursts, while allowing breaking high-severity discoveries (score $\ge 9.0$) to publish immediately.
7. **Step G — Update `lastTickAt`**: Persists execution timestamp.

---

## 🔌 5. API Endpoints

### 1. `POST /api/agent/init`
Initializes the autonomous agent, generates its `voiceProfile`, triggers the first cycle, and returns the ID.
- **Request Body**:
  ```json
  {
    "persona": {
      "name": "Ada",
      "domain": "AI & Security Intelligence"
    }
  }
  ```
- **Response** (`201 Created`):
  ```json
  {
    "agentId": "agent_31a980c58fc2"
  }
  ```

### 2. `GET /api/agent/feed?agentId=<id>`
**Read-only** feed endpoint polled by evaluators and the frontend. Does NOT trigger any generation.
- **Response** (`200 OK`):
  ```json
  {
    "posts": [
      {
        "id": "post_7b4c91a02e31",
        "createdAt": "2026-08-08T10:45:00.000Z",
        "text": "Context-Window Poisoning in Multi-Turn Agentic Workflows: Demonstrates that chained tool calls fail to isolate untrusted memory partitions. Verification requires input sanitation at the tool boundary.",
        "rationale": "Selected because arXiv cs.CR provides verified technical disclosure on indirect prompt injection vectors.",
        "sources": [
          "https://arxiv.org/abs/2603.14981"
        ]
      }
    ]
  }
  ```

### 3. `POST /api/agent/tick`
Internal autonomous cycle runner called by cron triggers. Protected with optional `x-cron-secret` header.
- **Query / Body**: `?agentId=<optional>` (runs for all active agents if omitted)
- **Header**: `x-cron-secret: <CRON_SECRET>`

### 4. `GET /api/agent/rejected?agentId=<id>`
Audit and proof endpoint for evaluators to review filtered/rejected candidates and editorial reasoning.

### 5. `GET /api/agent/status?agentId=<id>`
Live telemetry status including total posts, rejection counts, and last tick timestamps.

---

## ⏰ 6. Cron & Deployment Setup

### Option A: Vercel Deployments (`vercel.json`)
Included in the root repository:
```json
{
  "crons": [
    {
      "path": "/api/agent/tick",
      "schedule": "*/20 * * * *"
    }
  ]
}
```

### Option B: GitHub Actions Workflow (`.github/workflows/agent-cron.yml`)
Configured to run automatically every 20 minutes:
```yaml
name: Autonomous AI Agent Tick
on:
  schedule:
    - cron: '*/20 * * * *'
  workflow_dispatch:
jobs:
  agent-tick:
    runs-on: ubuntu-latest
    steps:
      - name: Trigger Agent Tick Endpoint
        run: |
          curl -X POST "${{ secrets.DEPLOYED_APP_URL }}/api/agent/tick" \
            -H "Content-Type: application/json" \
            -H "x-cron-secret: ${{ secrets.CRON_SECRET }}"
```

### Option C: Persistent Node / Docker
The Next.js `src/instrumentation.ts` automatically maintains an in-memory background interval backup runner that executes `executeAllAgentTicks()` every 20 minutes.

---

## 🌐 7. How to Add or Swap Topic Sources

All topic discovery logic is isolated in [`src/lib/discovery.ts`](src/lib/discovery.ts). To add a new source (e.g. RSS feed, Mastodon, or Substack):

1. Define an async fetcher function returning `Promise<RawCandidate[]>`:
   ```typescript
   async function fetchCustomFeed(domain: string): Promise<RawCandidate[]> {
     const res = await fetch('https://your-source.com/api/feed.json');
     const data = await res.json();
     return data.items.map(item => ({
       title: item.title,
       url: item.link,
       summary: item.description,
       publishedAt: item.pubDate,
       sourceName: 'Custom Source'
     }));
   }
   ```
2. Add it to `discoverCandidates()` in `src/lib/discovery.ts`:
   ```typescript
   try {
     const customItems = await fetchCustomFeed(domain);
     candidates.push(...customItems);
   } catch (err) {
     console.warn('Custom feed discovery error:', err);
   }
   ```

---

## 💻 8. Local Development & Testing

```bash
# 1. Install dependencies
npm install

# 2. Run local development server
npm run dev

# 3. Test Agent Initialization
curl -X POST http://localhost:3000/api/agent/init \
  -H "Content-Type: application/json" \
  -d '{"persona": {"name": "Ada", "domain": "AI & Security Intelligence"}}'

# 4. Test Manual Tick Cycle
curl -X POST http://localhost:3000/api/agent/tick

# 5. Fetch Feed Output
curl http://localhost:3000/api/agent/feed
```
