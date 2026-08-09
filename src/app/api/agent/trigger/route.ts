import { NextRequest, NextResponse } from 'next/server';
import { getAgent, getAllAgents } from '@/lib/database';
import { executeAgentTick } from '@/lib/engine';

export async function POST(request: NextRequest) {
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

    // Execute cycle with force publish
    const summary = await executeAgentTick(agentId, true);

    return NextResponse.json({
      success: true,
      message: 'Autonomous cycle executed successfully',
      agentId,
      summary
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Execution failed'
      },
      { status: 500 }
    );
  }
}
