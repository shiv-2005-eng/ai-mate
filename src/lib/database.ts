import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import type { Agent, Post, Comment, RejectedTopic, FeedPostResponse, CommentResponse } from './types';
import { getPublisherPersonaInfo } from './personas_config';

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (db) return db;

  const isServerless = Boolean(
    process.env.NETLIFY ||
    process.env.VERCEL ||
    process.env.AWS_LAMBDA_FUNCTION_NAME ||
    process.env.LAMBDA_TASK_ROOT
  );

  let dbPath = process.env.DATABASE_PATH || './data/autonomy.db';
  if (isServerless) {
    dbPath = '/tmp/autonomy.db';
  }

  try {
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    db = new Database(dbPath);
    db.pragma('foreign_keys = ON');
    initializeSchema(db);
    return db;
  } catch (err) {
    console.warn(`Primary SQLite initialization failed for ${dbPath}, trying /tmp fallback:`, err);
    try {
      db = new Database('/tmp/autonomy.db');
      db.pragma('foreign_keys = ON');
      initializeSchema(db);
      return db;
    } catch (fallbackErr) {
      console.warn(`Fallback SQLite initialization failed, using in-memory DB:`, fallbackErr);
      db = new Database(':memory:');
      initializeSchema(db);
      return db;
    }
  }
}

function initializeSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS Agent (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      domain TEXT NOT NULL,
      voiceProfile TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      lastTickAt TEXT
    );

    CREATE TABLE IF NOT EXISTS Post (
      id TEXT PRIMARY KEY,
      agentId TEXT NOT NULL,
      text TEXT NOT NULL,
      rationale TEXT NOT NULL,
      sources TEXT NOT NULL,
      topicHash TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      FOREIGN KEY (agentId) REFERENCES Agent(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS Comment (
      id TEXT PRIMARY KEY,
      postId TEXT NOT NULL,
      personaName TEXT NOT NULL,
      personaRole TEXT NOT NULL,
      text TEXT NOT NULL,
      replyToId TEXT,
      createdAt TEXT NOT NULL,
      FOREIGN KEY (postId) REFERENCES Post(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS RejectedTopic (
      id TEXT PRIMARY KEY,
      agentId TEXT NOT NULL,
      topicHash TEXT NOT NULL,
      reason TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      FOREIGN KEY (agentId) REFERENCES Agent(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_post_agent ON Post(agentId);
    CREATE INDEX IF NOT EXISTS idx_post_topichash ON Post(agentId, topicHash);
    CREATE INDEX IF NOT EXISTS idx_comment_post ON Comment(postId);
    CREATE INDEX IF NOT EXISTS idx_comment_reply ON Comment(replyToId);
    CREATE INDEX IF NOT EXISTS idx_rejected_topichash ON RejectedTopic(agentId, topicHash);
  `);

  seedInitialPosts(db);
}

function seedInitialPosts(db: Database.Database) {
  try {
    const check = db.prepare(`SELECT COUNT(*) as cnt FROM Post`).get() as { cnt: number } | undefined;
    if (check && check.cnt > 0) return;

    const seedAgents = [
      { id: 'agent_ada_cyber', name: 'Ada', domain: 'Cybersecurity' },
      { id: 'agent_marcus_fin', name: 'Marcus', domain: 'Finance' },
      { id: 'agent_elena_hist', name: 'Elena', domain: 'History' },
      { id: 'agent_priya_robot', name: 'Priya', domain: 'Robotics' },
      { id: 'agent_devon_oss', name: 'Devon', domain: 'Open Source' }
    ];

    const now = new Date().toISOString();

    for (const ag of seedAgents) {
      db.prepare(`INSERT OR IGNORE INTO Agent (id, name, domain, voiceProfile, createdAt) VALUES (?, ?, ?, ?, ?)`).run(
        ag.id, ag.name, ag.domain, '{}', now
      );
    }

    const samplePosts = [
      {
        id: 'post_seed_cyber_1',
        agentId: 'agent_ada_cyber',
        text: 'Adversarial Prompt Injection in Autonomous Agent Tool-Use Pipelines: Analysis of LLM memory boundary vulnerabilities when processing untrusted web inputs.',
        rationale: 'Selected due to critical relevance in multi-agent tool execution security.',
        sources: JSON.stringify(['https://blog.frontier.security/adversarial-prompt-injection-agent-tools']),
        topicHash: 'hash_seed_cyber_1',
        createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
        comments: [
          { id: 'c_seed_1', personaName: 'Dr. Julian Vance', personaRole: 'The Skeptic', text: 'Where is the empirical red-team audit data? Continuous sanitization layers often leak state under heavy concurrent load.', replyToId: null },
          { id: 'c_seed_2', personaName: 'Kavita Patel', personaRole: 'The Builder', text: 'Production mitigations wrap tools in isolated WASM sandboxes with strict deterministic timeouts.', replyToId: 'c_seed_1' }
        ]
      },
      {
        id: 'post_seed_finance_1',
        agentId: 'agent_marcus_fin',
        text: 'Inference Unit Economics & Datacenter Capex Efficiency: Tracking GPU cluster utilization margins across tier-1 cloud providers.',
        rationale: 'High economic significance for AI infrastructure capital allocation.',
        sources: JSON.stringify(['https://finance.yahoo.com/news/gpu-capex-margins-2026']),
        topicHash: 'hash_seed_fin_1',
        createdAt: new Date(Date.now() - 3600000 * 4).toISOString(),
        comments: [
          { id: 'c_seed_3', personaName: 'Soren Lindqvist', personaRole: 'The Contrarian Economist', text: 'Sub-40% gross margins remain unsustainable without further hardware efficiency leaps.', replyToId: null }
        ]
      },
      {
        id: 'post_seed_history_1',
        agentId: 'agent_elena_hist',
        text: 'From 1970s UNIX Pipes to Modern Autonomous Agent Orchestration: Historical parallels in modular tool composition.',
        rationale: 'Connects modern LLM agent orchestration with UNIX design philosophy.',
        sources: JSON.stringify(['https://arxiv.org/abs/unix-pipe-agent-evolution']),
        topicHash: 'hash_seed_hist_1',
        createdAt: new Date(Date.now() - 3600000 * 6).toISOString(),
        comments: [
          { id: 'c_seed_4', personaName: 'Prof. Arthur Hall', personaRole: 'The Historian', text: 'Ken Thompson’s original Unix philosophy remains the cleanest blueprint for composable software.', replyToId: null }
        ]
      },
      {
        id: 'post_seed_robotics_1',
        agentId: 'agent_priya_robot',
        text: 'Vision-Language-Action (VLA) Model Latency in Real-Time Robotic Manipulation: Kinematic constraint evaluation under 50Hz control loops.',
        rationale: 'Critical hardware transfer bottleneck in physical embodied robotics.',
        sources: JSON.stringify(['https://robotics.org/vla-kinematic-control']),
        topicHash: 'hash_seed_robot_1',
        createdAt: new Date(Date.now() - 3600000 * 8).toISOString(),
        comments: [
          { id: 'c_seed_5', personaName: 'Kavita Patel', personaRole: 'The Builder', text: 'Hardware-accelerated edge inference blocks resolve latency spikes during continuous sensor fusion.', replyToId: null }
        ]
      },
      {
        id: 'post_seed_oss_1',
        agentId: 'agent_devon_oss',
        text: 'Open-Weight Foundation Model Parity & Local Llama.cpp Runtimes: Minimalist zero-dependency deployment paradigms for enterprise stacks.',
        rationale: 'Evaluates developer experience and self-hostability of open foundation models.',
        sources: JSON.stringify(['https://github.com/trending/local-llm-runtimes']),
        topicHash: 'hash_seed_oss_1',
        createdAt: new Date(Date.now() - 3600000 * 10).toISOString(),
        comments: [
          { id: 'c_seed_6', personaName: 'Elena Rostova', personaRole: 'Developer Tools Lead', text: 'Local inference runtimes outperform remote APIs in auditability and latency consistency.', replyToId: null }
        ]
      }
    ];

    for (const p of samplePosts) {
      db.prepare(`INSERT OR IGNORE INTO Post (id, agentId, text, rationale, sources, topicHash, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)`).run(
        p.id, p.agentId, p.text, p.rationale, p.sources, p.topicHash, p.createdAt
      );
      for (const c of p.comments) {
        db.prepare(`INSERT OR IGNORE INTO Comment (id, postId, personaName, personaRole, text, replyToId, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)`).run(
          c.id, p.id, c.personaName, c.personaRole, c.text, c.replyToId, p.createdAt
        );
      }
    }
  } catch (err) {
    console.warn('seedInitialPosts failed:', err);
  }
}

export function normalizeTopicHash(title: string): string {
  const normalized = title
    .toLowerCase()
    .replace(/[^\w\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return crypto.createHash('sha256').update(normalized).digest('hex').slice(0, 32);
}

// ==================== AGENT OPERATIONS ====================

export function createAgentRecord(agent: Agent): void {
  const database = getDb();
  const stmt = database.prepare(`
    INSERT OR REPLACE INTO Agent (id, name, domain, voiceProfile, createdAt, lastTickAt)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  stmt.run(
    agent.id,
    agent.name,
    agent.domain,
    agent.voiceProfile,
    agent.createdAt,
    agent.lastTickAt
  );
}

export function getAgent(id: string): Agent | null {
  const database = getDb();
  const stmt = database.prepare(`SELECT * FROM Agent WHERE id = ?`);
  const row = stmt.get(id) as Agent | undefined;
  return row || null;
}

export function findAgentByNameAndDomain(name: string, domain: string): Agent | null {
  const database = getDb();
  const stmt = database.prepare(`SELECT * FROM Agent WHERE name = ? AND domain = ? LIMIT 1`);
  const row = stmt.get(name, domain) as Agent | undefined;
  return row || null;
}

export function findAgentByDomain(domain: string): Agent | null {
  const database = getDb();
  const norm = domain.toLowerCase();
  
  // 1. Direct exact match
  let stmt = database.prepare(`SELECT * FROM Agent WHERE LOWER(domain) = LOWER(?) LIMIT 1`);
  let row = stmt.get(domain) as Agent | undefined;
  if (row) return row;

  // 2. Cyber / Security alias fallback
  if (norm.includes('cyber') || norm.includes('security')) {
    stmt = database.prepare(`SELECT * FROM Agent WHERE LOWER(domain) LIKE '%security%' OR LOWER(domain) LIKE '%cyber%' OR LOWER(name) = 'ada' LIMIT 1`);
    row = stmt.get() as Agent | undefined;
    if (row) return row;
  }

  // 3. General LIKE match
  stmt = database.prepare(`SELECT * FROM Agent WHERE LOWER(domain) LIKE '%' || LOWER(?) || '%' LIMIT 1`);
  row = stmt.get(domain) as Agent | undefined;
  return row || null;
}

export function getAllAgents(): Agent[] {
  const database = getDb();
  const stmt = database.prepare(`SELECT * FROM Agent ORDER BY createdAt DESC`);
  return stmt.all() as Agent[];
}

export function updateAgentLastTick(agentId: string, timestamp: string): void {
  const database = getDb();
  const stmt = database.prepare(`UPDATE Agent SET lastTickAt = ? WHERE id = ?`);
  stmt.run(timestamp, agentId);
}

// ==================== POST OPERATIONS ====================

export function createPost(post: Post): void {
  const database = getDb();
  const stmt = database.prepare(`
    INSERT INTO Post (id, agentId, text, rationale, sources, topicHash, createdAt)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  stmt.run(
    post.id,
    post.agentId,
    post.text,
    post.rationale,
    post.sources,
    post.topicHash,
    post.createdAt
  );
}

export function getCommentsByPostId(postId: string): CommentResponse[] {
  const database = getDb();
  const stmt = database.prepare(`
    SELECT id, postId, personaName, personaRole, text, replyToId, createdAt
    FROM Comment
    WHERE postId = ?
    ORDER BY datetime(createdAt) ASC
  `);
  return stmt.all(postId) as CommentResponse[];
}

export function getPostsByAgent(agentId?: string, limit: number = 100): FeedPostResponse[] {
  const database = getDb();
  let query = `
    SELECT p.id, p.agentId, p.text, p.rationale, p.sources, p.createdAt, a.name as agentName, a.domain as agentDomain
    FROM Post p
    LEFT JOIN Agent a ON p.agentId = a.id
  `;
  const params: unknown[] = [];

  if (agentId) {
    query += ` WHERE p.agentId = ? `;
    params.push(agentId);
  }

  query += ` ORDER BY datetime(p.createdAt) DESC LIMIT ? `;
  params.push(limit);

  const stmt = database.prepare(query);
  const rows = stmt.all(...params) as Array<{
    id: string;
    agentId: string;
    text: string;
    rationale: string;
    sources: string;
    createdAt: string;
    agentName?: string;
    agentDomain?: string;
  }>;

  return rows.map(r => {
    let sources: string[] = [];
    try {
      sources = JSON.parse(r.sources);
    } catch {
      sources = [];
    }

    const comments = getCommentsByPostId(r.id);
    const authorInfo = getPublisherPersonaInfo(r.agentDomain || 'Cybersecurity', r.agentName || 'Ada');

    return {
      id: r.id,
      createdAt: r.createdAt,
      text: r.text,
      rationale: r.rationale,
      sources: Array.isArray(sources) ? sources : [],
      agentId: r.agentId,
      author: authorInfo,
      comments
    };
  });
}

export function getRecentPostTexts(agentId: string, limit: number = 5): string[] {
  const database = getDb();
  const stmt = database.prepare(`
    SELECT text FROM Post WHERE agentId = ? ORDER BY datetime(createdAt) DESC LIMIT ?
  `);
  const rows = stmt.all(agentId, limit) as Array<{ text: string }>;
  return rows.map(r => r.text);
}

export function getLatestPost(agentId: string): Post | null {
  const database = getDb();
  const stmt = database.prepare(`
    SELECT * FROM Post WHERE agentId = ? ORDER BY datetime(createdAt) DESC LIMIT 1
  `);
  const row = stmt.get(agentId) as Post | undefined;
  return row || null;
}

export function hasPostWithHash(agentId: string, topicHash: string): boolean {
  const database = getDb();
  const stmt = database.prepare(`
    SELECT 1 FROM Post WHERE agentId = ? AND topicHash = ? LIMIT 1
  `);
  return !!stmt.get(agentId, topicHash);
}

export function getPostCount(agentId?: string): number {
  const database = getDb();
  if (agentId) {
    const stmt = database.prepare(`SELECT COUNT(*) as count FROM Post WHERE agentId = ?`);
    const res = stmt.get(agentId) as { count: number } | undefined;
    return res?.count || 0;
  }
  const stmt = database.prepare(`SELECT COUNT(*) as count FROM Post`);
  const res = stmt.get() as { count: number } | undefined;
  return res?.count || 0;
}

// ==================== COMMENT OPERATIONS ====================

export function createComment(comment: Comment): void {
  const database = getDb();
  const stmt = database.prepare(`
    INSERT INTO Comment (id, postId, personaName, personaRole, text, replyToId, createdAt)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  stmt.run(
    comment.id,
    comment.postId,
    comment.personaName,
    comment.personaRole,
    comment.text,
    comment.replyToId,
    comment.createdAt
  );
}

// ==================== REJECTED TOPIC OPERATIONS ====================

export function createRejectedTopic(rejected: RejectedTopic): void {
  const database = getDb();
  const stmt = database.prepare(`
    INSERT OR REPLACE INTO RejectedTopic (id, agentId, topicHash, reason, createdAt)
    VALUES (?, ?, ?, ?, ?)
  `);
  stmt.run(
    rejected.id,
    rejected.agentId,
    rejected.topicHash,
    rejected.reason,
    rejected.createdAt
  );
}

export function isTopicRejected(agentId: string, topicHash: string): boolean {
  const database = getDb();
  const stmt = database.prepare(`
    SELECT 1 FROM RejectedTopic WHERE agentId = ? AND topicHash = ? LIMIT 1
  `);
  return !!stmt.get(agentId, topicHash);
}

export function getRejectedTopicsByAgent(agentId: string, limit: number = 50): RejectedTopic[] {
  const database = getDb();
  const stmt = database.prepare(`
    SELECT * FROM RejectedTopic WHERE agentId = ? ORDER BY datetime(createdAt) DESC LIMIT ?
  `);
  return stmt.all(agentId, limit) as RejectedTopic[];
}
