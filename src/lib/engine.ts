import { v4 as uuidv4 } from 'uuid';
import {
  getDb,
  getAgent,
  getAllAgents,
  updateAgentLastTick,
  createPost,
  createComment,
  getPostsByAgent,
  getRecentPostTexts,
  getLatestPost,
  hasPostWithHash,
  createRejectedTopic,
  isTopicRejected,
  normalizeTopicHash,
  createAgentRecord,
  findAgentByDomain
} from './database';
import { discoverCandidates } from './discovery';
import { judgeCandidate, writePost, generateDebateComments } from './llm';
import { PUBLISHER_PERSONAS, getPublisherPersonaByDomain, getPublisherPersonaInfo } from './personas_config';
import type { Agent, VoiceProfile, TickSummary, RawCandidate, FeedPostResponse, CommentResponse } from './types';

// Seed 5 domain publisher personas if not already present
export function seedPublisherPersonas(): Agent[] {
  const database = getDb();
  const existingAgents = getAllAgents();
  const created: Agent[] = [];

  for (const personaDef of PUBLISHER_PERSONAS) {
    const found = existingAgents.find(a => 
      a.name.toLowerCase() === personaDef.name.toLowerCase() ||
      a.domain.toLowerCase() === personaDef.domain.toLowerCase() ||
      (a.name.toLowerCase() === 'ada' && personaDef.name.toLowerCase() === 'ada')
    );

    if (!found) {
      const agentId = `agent_${personaDef.name.toLowerCase()}_${uuidv4().slice(0, 8)}`;
      const newAgent: Agent = {
        id: agentId,
        name: personaDef.name,
        domain: personaDef.domain,
        voiceProfile: JSON.stringify(personaDef.voiceProfile),
        createdAt: new Date().toISOString(),
        lastTickAt: null
      };
      createAgentRecord(newAgent);
      created.push(newAgent);
    } else {
      // Normalize domain if mismatched (e.g. old 'AI & Security Intelligence' -> 'Cybersecurity')
      if (found.domain !== personaDef.domain) {
        found.domain = personaDef.domain;
        database.prepare(`UPDATE Agent SET domain = ? WHERE id = ?`).run(personaDef.domain, found.id);
      }
      created.push(found);
    }
  }

  return created;
}

// Execute one complete autonomous loop cycle for a single agent (Steps A - H)
export async function executeAgentTick(agentId: string, forcePublish: boolean = false): Promise<TickSummary> {
  const agent = getAgent(agentId);
  if (!agent) {
    throw new Error(`Agent not found: ${agentId}`);
  }

  let voiceProfile: VoiceProfile;
  try {
    voiceProfile = JSON.parse(agent.voiceProfile);
  } catch {
    const fallback = getPublisherPersonaByDomain(agent.domain);
    voiceProfile = fallback.voiceProfile;
  }

  const now = new Date().toISOString();
  const summary: TickSummary = {
    agentId,
    discovered: 0,
    deduped: 0,
    rejected: 0,
    published: 0,
    posts: [],
    timestamp: now
  };

  // STEP A — DISCOVER
  const rawCandidates = await discoverCandidates(agent.domain);
  summary.discovered = rawCandidates.length;

  // STEP B — DEDUPE
  const freshCandidates: Array<{ candidate: RawCandidate; topicHash: string }> = [];

  for (const candidate of rawCandidates) {
    const topicHash = normalizeTopicHash(candidate.title);
    if (hasPostWithHash(agentId, topicHash) || isTopicRejected(agentId, topicHash)) {
      continue;
    }
    freshCandidates.push({ candidate, topicHash });
  }

  summary.deduped = freshCandidates.length;

  // Memory Context
  const recentPostTexts = getRecentPostTexts(agentId, 6);
  const acceptedForPublish: Array<{
    candidate: RawCandidate;
    topicHash: string;
    angle: string;
    relevanceScore: number;
  }> = [];

  // STEP C — EDITORIAL JUDGMENT
  for (const { candidate, topicHash } of freshCandidates) {
    const decision = await judgeCandidate(candidate, voiceProfile, recentPostTexts);

    if (decision.decision === 'publish') {
      acceptedForPublish.push({
        candidate,
        topicHash,
        angle: decision.angle,
        relevanceScore: decision.relevanceScore
      });
    } else {
      createRejectedTopic({
        id: `rej_${uuidv4().slice(0, 12)}`,
        agentId,
        topicHash,
        reason: decision.reasonIfRejected || 'Failed editorial relevance criteria',
        createdAt: new Date().toISOString()
      });
      summary.rejected++;
    }
  }

  // STEP F — RATE LIMIT PUBLISHING & TIMING
  const latestPost = getLatestPost(agentId);
  let timeSinceLastPostMs = Infinity;

  if (latestPost) {
    timeSinceLastPostMs = Date.now() - new Date(latestPost.createdAt).getTime();
  }

  const THREE_HOURS_MS = 3 * 60 * 60 * 1000;
  const isFirstPost = !latestPost;
  const isCooldownSatisfied = timeSinceLastPostMs >= THREE_HOURS_MS;

  acceptedForPublish.sort((a, b) => b.relevanceScore - a.relevanceScore);

  const toPublish = acceptedForPublish.filter(item => {
    if (forcePublish || isFirstPost || isCooldownSatisfied) return true;
    return item.relevanceScore >= 9.0;
  }).slice(0, 2);

  // STEP D, E & H — WRITE, RATIONALE & COMMENT DEBATE
  for (const item of toPublish) {
    const draft = await writePost(item.candidate, item.angle, voiceProfile, recentPostTexts);
    const postId = `post_${uuidv4().slice(0, 12)}`;
    const postCreatedAt = new Date().toISOString();

    createPost({
      id: postId,
      agentId,
      text: draft.text,
      rationale: draft.rationale,
      sources: JSON.stringify(draft.sources),
      topicHash: item.topicHash,
      createdAt: postCreatedAt
    });

    // STEP H — Generate AI-to-AI Debate Comments
    const comments = await generateDebateComments(
      postId,
      draft.text,
      draft.rationale,
      draft.sources,
      postCreatedAt
    );

    // Save generated comments
    for (const c of comments) {
      createComment(c);
    }

    const author = getPublisherPersonaInfo(agent.domain, agent.name);

    const feedPost: FeedPostResponse = {
      id: postId,
      createdAt: postCreatedAt,
      text: draft.text,
      rationale: draft.rationale,
      sources: draft.sources,
      agentId,
      author,
      comments
    };

    summary.posts.push(feedPost);
    summary.published++;
    recentPostTexts.unshift(draft.text);
  }

  // STEP G — UPDATE lastTickAt
  updateAgentLastTick(agentId, now);

  return summary;
}

// On-Demand Domain-Selected Post Generation (bypasses cooldown)
export async function generateOnDemandPost(domain: string): Promise<FeedPostResponse> {
  const targetPersona = getPublisherPersonaByDomain(domain);
  
  // Ensure agent exists
  let agent = findAgentByDomain(targetPersona.domain);
  if (!agent) {
    seedPublisherPersonas();
    agent = findAgentByDomain(targetPersona.domain) || getAgent(getAllAgents()[0]?.id);
  }

  if (!agent) {
    const agentId = `agent_${targetPersona.name.toLowerCase()}_${uuidv4().slice(0, 8)}`;
    agent = {
      id: agentId,
      name: targetPersona.name,
      domain: targetPersona.domain,
      voiceProfile: JSON.stringify(targetPersona.voiceProfile),
      createdAt: new Date().toISOString(),
      lastTickAt: null
    };
    createAgentRecord(agent);
  }

  let voiceProfile: VoiceProfile;
  try {
    voiceProfile = JSON.parse(agent.voiceProfile);
  } catch {
    voiceProfile = targetPersona.voiceProfile;
  }

  // Discover candidates
  const candidates = await discoverCandidates(targetPersona.domain);
  const recentPostTexts = getRecentPostTexts(agent.id, 6);

  // Pick best fresh candidate
  let chosenCandidate: RawCandidate | null = null;
  let chosenAngle: string = `Evaluating runtime architectural constraints in ${targetPersona.domain}.`;

  for (const c of candidates) {
    const hash = normalizeTopicHash(c.title);
    if (!hasPostWithHash(agent.id, hash)) {
      const decision = await judgeCandidate(c, voiceProfile, recentPostTexts);
      if (decision.decision === 'publish') {
        chosenCandidate = c;
        chosenAngle = decision.angle;
        break;
      }
    }
  }

  if (!chosenCandidate && candidates.length > 0) {
    chosenCandidate = candidates[0];
  }

  if (!chosenCandidate) {
    chosenCandidate = {
      title: `${targetPersona.domain} System Architecture Evaluation`,
      url: 'https://arxiv.org',
      summary: 'Empirical assessment of system boundaries under continuous execution.',
      publishedAt: new Date().toISOString(),
      sourceName: 'Autonomous Intelligence Preprints'
    };
  }

  // Write Post
  const draft = await writePost(chosenCandidate, chosenAngle, voiceProfile, recentPostTexts);
  const postId = `post_${uuidv4().slice(0, 12)}`;
  const postCreatedAt = new Date().toISOString();
  const topicHash = normalizeTopicHash(chosenCandidate.title);

  try {
    createPost({
      id: postId,
      agentId: agent.id,
      text: draft.text,
      rationale: draft.rationale,
      sources: JSON.stringify(draft.sources),
      topicHash,
      createdAt: postCreatedAt
    });
  } catch (err) {
    console.warn('createPost failed (serverless environment read-only/memory fallback):', err);
  }

  // Generate Step H Debate Comments
  let comments: CommentResponse[] = [];
  try {
    comments = await generateDebateComments(
      postId,
      draft.text,
      draft.rationale,
      draft.sources,
      postCreatedAt
    );

    for (const c of comments) {
      try {
        createComment(c);
      } catch (err) {
        console.warn('createComment failed:', err);
      }
    }
  } catch (err) {
    console.warn('generateDebateComments failed:', err);
  }

  try {
    updateAgentLastTick(agent.id, postCreatedAt);
  } catch (err) {
    console.warn('updateAgentLastTick failed:', err);
  }

  return {
    id: postId,
    createdAt: postCreatedAt,
    text: draft.text,
    rationale: draft.rationale,
    sources: draft.sources,
    agentId: agent.id,
    author: getPublisherPersonaInfo(agent.domain, agent.name),
    comments
  };
}

// Execute tick across all registered active agents
export async function executeAllAgentTicks(forcePublish: boolean = true): Promise<TickSummary[]> {
  seedPublisherPersonas();
  const agents = getAllAgents();
  const results: TickSummary[] = [];

  for (const agent of agents) {
    try {
      const summary = await executeAgentTick(agent.id, forcePublish);
      results.push(summary);
    } catch (err) {
      console.error(`Error ticking agent ${agent.id}:`, err);
    }
  }

  return results;
}
