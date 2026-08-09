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
