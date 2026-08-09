import { NextRequest, NextResponse } from 'next/server';
import { getPostsByAgent } from '@/lib/database';
import { seedPublisherPersonas } from '@/lib/engine';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const agentId = searchParams.get('agentId') || undefined;

    // Ensure personas exist
    seedPublisherPersonas();

    // Read-only query: fetch persisted posts with comments & author details
    const posts = getPostsByAgent(agentId, 100);

    return NextResponse.json({ posts }, { status: 200 });
  } catch (error) {
    console.error('Feed API error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve feed' },
      { status: 500 }
    );
  }
}
