import { NextResponse } from 'next/server';
import { PUBLISHER_PERSONAS } from '@/lib/personas_config';
import { seedPublisherPersonas } from '@/lib/engine';

export async function GET() {
  try {
    // Ensure personas are seeded
    seedPublisherPersonas();

    const personas = PUBLISHER_PERSONAS.map(p => ({
      domain: p.domain,
      personaName: p.name,
      role: p.role,
      color: p.color,
      avatar: p.avatar,
      tone: p.voiceProfile.tone
    }));

    return NextResponse.json({ personas }, { status: 200 });
  } catch (error) {
    console.error('GET /api/personas error:', error);
    return NextResponse.json({ error: 'Failed to retrieve personas' }, { status: 500 });
  }
}
