import { NextRequest, NextResponse } from 'next/server';
import { getAgent, getAllAgents } from '@/lib/database';
import { executeAgentTick, executeAllAgentTicks } from '@/lib/engine';

export async function POST(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const agentId = searchParams.get('agentId');

    if (agentId) {
      const summary = await executeAgentTick(agentId, true);
      return NextResponse.json({
        success: true,
        message: `Executed cycle for agent ${agentId}`,
        agentId,
        summary
      });
    }

    // Run cycle across ALL domain publisher agents (Cybersecurity, Finance, History, Robotics, Open Source)
    const summaries = await executeAllAgentTicks();

    return NextResponse.json({
      success: true,
      message: 'Autonomous cycle executed across all domain publisher agents',
      summaries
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
