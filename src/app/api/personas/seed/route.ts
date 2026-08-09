import { NextResponse } from 'next/server';
import { seedPublisherPersonas } from '@/lib/engine';

export async function POST() {
  try {
    const agents = seedPublisherPersonas();
    return NextResponse.json({
      success: true,
      message: `Seeded ${agents.length} publisher personas successfully`,
      agents: agents.map(a => ({ id: a.id, name: a.name, domain: a.domain }))
    }, { status: 201 });
  } catch (error) {
    console.error('POST /api/personas/seed error:', error);
    return NextResponse.json({ error: 'Failed to seed publisher personas' }, { status: 500 });
  }
}
