import { NextRequest, NextResponse } from 'next/server';
import { getAgent, getPostCount, getAllAgents, getRejectedTopicsByAgent } from '@/lib/database';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    let agentId = searchParams.get('agentId');

    if (!agentId) {
      const agents = getAllAgents();
      if (agents.length > 0) {
        agentId = agents[0].id;
      }
    }

    if (!agentId) {
      return NextResponse.json({ error: 'No active agent found' }, { status: 404 });
    }

    const agent = getAgent(agentId);
    if (!agent) {
      return NextResponse.json({ error: 'Agent not found' }, { status: 404 });
    }

    const postCount = getPostCount(agentId);
    const rejectedTopics = getRejectedTopicsByAgent(agentId, 50);

    return NextResponse.json({
      agent: {
        id: agent.id,
        name: agent.name,
        domain: agent.domain,
        voiceProfile: JSON.parse(agent.voiceProfile || '{}'),
        createdAt: agent.createdAt,
        lastTickAt: agent.lastTickAt,
        loopActive: true
      },
      stats: {
        totalPosts: postCount,
        rejectedTopicsCount: rejectedTopics.length
      }
    });
  } catch (error) {
    console.error('Status API error:', error);
    return NextResponse.json({ error: 'Failed to get status' }, { status: 500 });
  }
}
