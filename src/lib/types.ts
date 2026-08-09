// Core types for the Autonomous Multi-Persona AI Publisher & Debate Platform

export interface VoiceProfile {
  tone: string;
  styleRules: string[];
  stances: string[];
  interests: string[];
  publishingBar: string;
}

export interface Agent {
  id: string;
  name: string;
  domain: string;
  voiceProfile: string; // JSON string of VoiceProfile
  createdAt: string;
  lastTickAt: string | null;
}

export interface Post {
  id: string;
  agentId: string;
  text: string;
  rationale: string;
  sources: string; // JSON array of string[]
  topicHash: string; // dedupe key
  createdAt: string;
}

export interface Comment {
  id: string;
  postId: string;
  personaName: string;
  personaRole: string;
  text: string;
  replyToId: string | null;
  createdAt: string;
}

export interface RejectedTopic {
  id: string;
  agentId: string;
  topicHash: string;
  reason: string;
  createdAt: string;
}

export interface CommentResponse {
  id: string;
  postId: string;
  personaName: string;
  personaRole: string;
  text: string;
  replyToId: string | null;
  createdAt: string;
}

export interface FeedAuthor {
  name: string;
  domain: string;
  role: string;
  color: string;
  avatar: string;
}

export interface FeedPostResponse {
  id: string;
  createdAt: string; // ISO 8601 UTC
  text: string;
  rationale: string;
  sources: string[];
  agentId?: string;
  author?: FeedAuthor;
  comments: CommentResponse[];
}

export interface RawCandidate {
  title: string;
  url: string;
  summary: string;
  publishedAt: string;
  sourceName: string;
}

export interface EditorialDecision {
  decision: 'publish' | 'reject';
  reasonIfRejected?: string;
  angle: string;
  relevanceScore: number;
}

export interface PostDraft {
  text: string;
  rationale: string;
  sources: string[];
}

export interface CommenterPersona {
  id: string;
  name: string;
  role: string;
  stance: string;
  avatarColor: string;
  avatarInitials: string;
  perspectivePrompt: string;
}

export interface PublisherPersonaDef {
  domain: string;
  name: string;
  role: string;
  color: string;
  avatar: string;
  voiceProfile: VoiceProfile;
  discoveryKeywords: string[];
}

export interface TickSummary {
  agentId: string;
  discovered: number;
  deduped: number;
  rejected: number;
  published: number;
  posts: FeedPostResponse[];
  timestamp: string;
}
