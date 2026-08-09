import { NextRequest, NextResponse } from 'next/server';
import { getRejectedTopicsByAgent, getAllAgents } from '@/lib/database';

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
      return NextResponse.json({ rejected: [] }, { status: 200 });
    }

    const rejected = getRejectedTopicsByAgent(agentId, 100);
    return NextResponse.json({ agentId, rejectedCount: rejected.length, rejected }, { status: 200 });
  } catch (error) {
    console.error('Rejected topics fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve rejected topics' },
      { status: 500 }
    );
  }
}
