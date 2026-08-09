import { NextRequest, NextResponse } from 'next/server';
import { executeAgentTick, executeAllAgentTicks } from '@/lib/engine';
import { getAgent } from '@/lib/database';

export async function POST(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const agentId = searchParams.get('agentId');

    // Cron Secret Protection (Optional for local development / required if CRON_SECRET is configured)
    const authHeader = request.headers.get('authorization') || '';
    const cronSecretHeader = request.headers.get('x-cron-secret') || '';
    const expectedSecret = process.env.CRON_SECRET;

    if (expectedSecret && expectedSecret.length > 0) {
      const isAuthorized =
        cronSecretHeader === expectedSecret ||
        authHeader === `Bearer ${expectedSecret}`;

      if (!isAuthorized) {
        return NextResponse.json({ error: 'Unauthorized cron request' }, { status: 401 });
      }
    }

    if (agentId) {
      const agent = getAgent(agentId);
      if (!agent) {
        return NextResponse.json({ error: `Agent not found: ${agentId}` }, { status: 404 });
      }
      const summary = await executeAgentTick(agentId);
      return NextResponse.json({ success: true, tick: summary }, { status: 200 });
    }

    // Tick all registered active agents
    const summaries = await executeAllAgentTicks();
    return NextResponse.json({ success: true, ticks: summaries }, { status: 200 });
  } catch (error) {
    console.error('Tick execution error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Autonomous tick failed'
      },
      { status: 500 }
    );
  }
}

// Support GET for manual browser testing or simple cron monitors
export async function GET(request: NextRequest) {
  return POST(request);
}
