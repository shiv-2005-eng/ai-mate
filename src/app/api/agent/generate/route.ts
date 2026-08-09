import { NextRequest, NextResponse } from 'next/server';
import { generateOnDemandPost } from '@/lib/engine';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const domain = body.domain || 'Cybersecurity';

    const post = await generateOnDemandPost(domain);

    return NextResponse.json({
      success: true,
      message: `Generated on-demand post for domain: ${domain}`,
      post
    }, { status: 201 });
  } catch (error) {
    console.error('POST /api/agent/generate error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Generation failed' },
      { status: 500 }
    );
  }
}
