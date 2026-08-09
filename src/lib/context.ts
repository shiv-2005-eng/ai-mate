import type { VoiceProfile, FeedPostResponse } from './types';
import { getRecentPostTexts } from './database';

export interface ContextPack {
  recentPosts: string[];
  systemState: string;
}

export function buildContextPack(agentId: string): ContextPack {
  const recentPosts = getRecentPostTexts(agentId, 10);
  return {
    recentPosts,
    systemState: 'Autonomous loop operating nominal'
  };
}
