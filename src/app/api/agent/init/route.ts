import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { createAgentRecord, findAgentByNameAndDomain } from '@/lib/database';
import { generateVoiceProfile } from '@/lib/persona';
import { executeAgentTick } from '@/lib/engine';
import type { Agent } from '@/lib/types';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const personaInput = body.persona || {};

    const name = (personaInput.name || 'Ada').trim();
    const domain = (personaInput.domain || 'AI & Security Intelligence').trim();

    // Check if agent already exists
    const existing = findAgentByNameAndDomain(name, domain);
    if (existing) {
      // Run an initial tick if it has no posts
      executeAgentTick(existing.id, true).catch(err =>
        console.warn('Background tick error for existing agent:', err)
      );
      return NextResponse.json({ agentId: existing.id }, { status: 200 });
    }

    // Generate structured voice profile via LLM
    const voiceProfile = await generateVoiceProfile(name, domain);

    const agentId = `agent_${uuidv4().slice(0, 12)}`;
    const now = new Date().toISOString();

    const newAgent: Agent = {
      id: agentId,
      name,
      domain,
      voiceProfile: JSON.stringify(voiceProfile),
      createdAt: now,
      lastTickAt: null
    };

    // Store in database
    createAgentRecord(newAgent);

    // Kick off first tick immediately so feed has fresh intelligence right away
    await executeAgentTick(agentId, true).catch(err =>
      console.warn('Initial tick error:', err)
    );

    return NextResponse.json({ agentId }, { status: 201 });
  } catch (error) {
    console.error('Init error:', error);
    return NextResponse.json(
      { error: 'Failed to initialize agent' },
      { status: 500 }
    );
  }
}
