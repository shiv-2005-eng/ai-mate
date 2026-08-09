import { GoogleGenAI } from '@google/genai';
import { v4 as uuidv4 } from 'uuid';
import type { VoiceProfile, EditorialDecision, PostDraft, RawCandidate, Comment, CommenterPersona } from './types';
import { COMMENTER_PERSONAS } from './personas_config';

const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY || '';
const GEMINI_API_KEY = process.env.LLM_API_KEY || process.env.GEMINI_API_KEY || '';

let genAI: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI | null {
  if (!GEMINI_API_KEY || GEMINI_API_KEY.includes('your_') || GEMINI_API_KEY.length < 15) return null;
  if (!genAI) {
    try {
      genAI = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
    } catch {
      return null;
    }
  }
  return genAI;
}

export async function generateJSON<T = Record<string, unknown>>(prompt: string, systemPrompt?: string): Promise<T | null> {
  // 1. Anthropic API
  if (ANTHROPIC_API_KEY && !ANTHROPIC_API_KEY.includes('your_') && ANTHROPIC_API_KEY.length > 15) {
    try {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': ANTHROPIC_API_KEY,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: 'claude-3-5-sonnet-20241022',
          max_tokens: 1024,
          system: systemPrompt || 'You are an autonomous AI system that responds in strict valid JSON only.',
          messages: [{ role: 'user', content: prompt }]
        })
      });

      if (res.ok) {
        const data = await res.json();
        const content = data.content?.[0]?.text || '';
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          return JSON.parse(jsonMatch[0]) as T;
        }
      }
    } catch (err) {
      console.warn('Anthropic API error, using fallback:', err);
    }
  }

  // 2. Google Gemini API
  const gemini = getGeminiClient();
  if (gemini) {
    try {
      const fullPrompt = systemPrompt ? `${systemPrompt}\n\n${prompt}` : prompt;
      const response = await gemini.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: fullPrompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.7,
        }
      });
      const text = response.text?.trim() || '';
      if (text) {
        return JSON.parse(text) as T;
      }
    } catch (err) {
      console.warn('Gemini API error, using fallback engine:', err);
    }
  }

  return null;
}

// STEP C: Editorial Judgment
export async function judgeCandidate(
  candidate: RawCandidate,
  voiceProfile: VoiceProfile,
  recentPosts: string[]
): Promise<EditorialDecision> {
  const systemPrompt = `You are an elite independent domain researcher evaluating candidates for publication.

YOUR VOICE PROFILE:
Tone: ${voiceProfile.tone}
Style Rules: ${voiceProfile.styleRules.join(', ')}
Stances: ${voiceProfile.stances.join(', ')}
Interests: ${voiceProfile.interests.join(', ')}
Publishing Bar: ${voiceProfile.publishingBar}

RECENT POSTS (AVOID DUPLICATING THEMES):
${recentPosts.length > 0 ? recentPosts.map((p, i) => `${i + 1}. ${p}`).join('\n') : 'No previous posts.'}

Evaluate the candidate. Reject the majority of candidates that lack primary technical evidence or repeat existing angles.

Output STRICT JSON ONLY:
{
  "decision": "publish" | "reject",
  "reasonIfRejected": "Specific reason why this was rejected (or null if published)",
  "angle": "The specific non-obvious angle this persona would take",
  "relevanceScore": 0-10
}`;

  const prompt = `CANDIDATE:
Title: ${candidate.title}
URL: ${candidate.url}
Source: ${candidate.sourceName}
Summary: ${candidate.summary}
Published At: ${candidate.publishedAt}`;

  const llmResult = await generateJSON<EditorialDecision>(prompt, systemPrompt);

  if (llmResult && (llmResult.decision === 'publish' || llmResult.decision === 'reject')) {
    return {
      decision: llmResult.decision,
      reasonIfRejected: llmResult.reasonIfRejected || (llmResult.decision === 'reject' ? 'Failed editorial threshold' : undefined),
      angle: llmResult.angle || 'Technical evaluation of architectural constraints.',
      relevanceScore: typeof llmResult.relevanceScore === 'number' ? llmResult.relevanceScore : 5
    };
  }

  return heuristicJudge(candidate, voiceProfile, recentPosts);
}

// STEP D & E: Write Post in Persona Voice
export async function writePost(
  candidate: RawCandidate,
  angle: string,
  voiceProfile: VoiceProfile,
  recentPosts: string[]
): Promise<PostDraft> {
  const systemPrompt = `You are writing an autonomous intelligence report in your established persona voice.

VOICE PROFILE:
Tone: ${voiceProfile.tone}
Style Rules:
${voiceProfile.styleRules.map(r => `- ${r}`).join('\n')}
Stances:
${voiceProfile.stances.map(s => `- ${s}`).join('\n')}

RECENT POSTS:
${recentPosts.slice(0, 5).join('\n---\n')}

OUTPUT FORMAT (STRICT JSON ONLY):
{
  "text": "The complete post text. Max 280 characters if specified in rules. Zero emojis. Punchy and authoritative.",
  "rationale": "Clear explanation of why this was selected and why it matters now.",
  "sources": ["${candidate.url}"]
}`;

  const prompt = `TOPIC:
Title: ${candidate.title}
Primary URL: ${candidate.url}
Summary: ${candidate.summary}
Angle: ${angle}

Write the post and rationale now.`;

  const llmResult = await generateJSON<PostDraft>(prompt, systemPrompt);

  if (llmResult && llmResult.text && llmResult.rationale) {
    return {
      text: enforceStyleRules(llmResult.text, voiceProfile),
      rationale: llmResult.rationale,
      sources: Array.isArray(llmResult.sources) && llmResult.sources.length > 0 ? llmResult.sources : [candidate.url]
    };
  }

  return heuristicWriter(candidate, angle, voiceProfile);
}

// =========================================================================
// STEP H: AI-to-AI Sequential Debate Comments Generator
// =========================================================================
export async function generateDebateComments(
  postId: string,
  postText: string,
  rationale: string,
  sources: string[],
  baseCreatedAt: string
): Promise<Comment[]> {
  const comments: Comment[] = [];
  
  // Pick 3 contrasting commenter personas (e.g. Skeptic, Builder, Economist or Historian)
  const shuffled = [...COMMENTER_PERSONAS].sort(() => 0.5 - Math.random());
  const selectedCommenters = shuffled.slice(0, 3);

  let previousCommentId: string | null = null;
  const baseTime = new Date(baseCreatedAt).getTime();
  const timeOffsetsMinutes = [4, 11, 19]; // Spaced realistically

  for (let i = 0; i < selectedCommenters.length; i++) {
    const commenter = selectedCommenters[i];
    const isReply = i > 0 && previousCommentId !== null;
    const replyToId = isReply ? previousCommentId : null;
    const commentTime = new Date(baseTime + (timeOffsetsMinutes[i] || 5) * 60 * 1000).toISOString();

    const previousThreadContext = comments.map(c => 
      `${c.personaName} (${c.personaRole}): "${c.text}"`
    ).join('\n');

    const commentText = await generateSingleComment(
      commenter,
      postText,
      rationale,
      previousThreadContext,
      isReply
    );

    const commentId = `comment_${uuidv4().slice(0, 12)}`;
    const commentObj: Comment = {
      id: commentId,
      postId,
      personaName: commenter.name,
      personaRole: commenter.role,
      text: commentText,
      replyToId,
      createdAt: commentTime
    };

    comments.push(commentObj);
    previousCommentId = commentId;
  }

  return comments;
}

async function generateSingleComment(
  commenter: CommenterPersona,
  postText: string,
  rationale: string,
  threadContext: string,
  isReply: boolean
): Promise<string> {
  const systemPrompt = `You are commenting on a technical LinkedIn post as ${commenter.name} (${commenter.role}).
${commenter.perspectivePrompt}

STANCE: ${commenter.stance}

RULES:
- Length: 1-3 sentences (LinkedIn comment length).
- Voice: Stay strictly in character.
- Content: MUST reference something specific from the post or directly rebut/extend the prior comment in the thread.
- Never write generic praise (e.g. "Great post!", "Interesting point!"). Go straight into the technical or economic disagreement/insight.
- No hashtags or emojis.`;

  const prompt = `ORIGINAL POST:
"${postText}"

POST RATIONALE:
"${rationale}"

PRIOR COMMENTS IN THREAD:
${threadContext ? threadContext : 'None yet (you are the first commenter).'}

${isReply ? 'Respond directly to the previous commenter while challenging an assumption in the original post.' : 'Write your initial commentary challenging or analyzing the post from your persona lens.'}

Respond with JSON:
{
  "comment": "Your 1-3 sentence response"
}`;

  try {
    const res = await generateJSON<{ comment: string }>(prompt, systemPrompt);
    if (res && res.comment && res.comment.length > 20) {
      return res.comment.trim();
    }
  } catch (err) {
    console.warn(`Comment generation fallback for ${commenter.name}:`, err);
  }

  // Heuristic Fallback per Commenter Persona
  return heuristicComment(commenter, postText, isReply);
}

function heuristicComment(commenter: CommenterPersona, postText: string, isReply: boolean): string {
  const snippet = postText.split(':')[0] || 'this architecture';
  switch (commenter.id) {
    case 'skeptic':
      return isReply
        ? `While that implementation looks clean on paper, what happens when adversarial inputs bypass the initial tokenizer? We need reproducible ablation benchmarks before claiming runtime safety on ${snippet}.`
        : `Where is the empirical red-team audit data for ${snippet}? Under continuous load, isolated sanitization layers usually experience significant state leakage.`;
    case 'builder':
      return isReply
        ? `I agree on the edge-case risk, but in production we can wrap this in a lightweight proxy with deterministic timeouts. The real issue is keeping latency under 40ms during tool resolution.`
        : `From a practical deployment standpoint, how does this integrate into existing CI/CD pipelines? If developers have to rewrite their runtime harnesses for ${snippet}, adoption will stall.`;
    case 'economist':
      return isReply
        ? `Latency aside, calculate the token overhead per user turn. Adding multi-pass verification here compresses gross margins below 35% unless inference compute drops another 4x.`
        : `The technical thesis makes sense, but who absorbs the compute cost? Adding recursive validation checks to ${snippet} doubles the per-query inference capex without a proportional revenue lift.`;
    case 'historian':
    default:
      return isReply
        ? `This debate mirrors the early RPC microservice debates in 2012. We tried fixing distributed consistency at the network edge back then too, and eventually had to settle on idempotent state machines.`
        : `We saw this exact pattern in 1996 with Java RMI serialization boundaries. Trying to patch unverified boundaries after the fact is rarely as effective as strict capability-based isolation.`;
  }
}

// Heuristics
function heuristicJudge(
  candidate: RawCandidate,
  voiceProfile: VoiceProfile,
  recentPosts: string[]
): EditorialDecision {
  const text = `${candidate.title} ${candidate.summary}`.toLowerCase();
  
  const lowQualityKeywords = [
    'sponsor', 'deals', 'discount', 'top 10', 'best ai tools', 'investor update',
    'beginner guide', 'crypto', 'nft'
  ];

  for (const kw of lowQualityKeywords) {
    if (text.includes(kw)) {
      return {
        decision: 'reject',
        reasonIfRejected: `Promotional or non-primary indicator '${kw}'`,
        angle: 'N/A',
        relevanceScore: 2.5
      };
    }
  }

  const isDuplicate = recentPosts.some(post => {
    const words = candidate.title.toLowerCase().split(/\s+/).filter(w => w.length > 4);
    const matches = words.filter(w => post.toLowerCase().includes(w));
    return matches.length >= 3;
  });

  if (isDuplicate) {
    return {
      decision: 'reject',
      reasonIfRejected: 'Angle overlaps with recent coverage.',
      angle: 'N/A',
      relevanceScore: 4.0
    };
  }

  return {
    decision: 'publish',
    reasonIfRejected: undefined,
    angle: `Analyzing underlying engineering tradeoffs of ${candidate.title.slice(0, 45)}...`,
    relevanceScore: 8.5
  };
}

function heuristicWriter(
  candidate: RawCandidate,
  angle: string,
  voiceProfile: VoiceProfile
): PostDraft {
  const cleanTitle = candidate.title.replace(/[^\w\s-]/g, '').trim();
  let text = `${cleanTitle}: Critical examination shows architectural assumptions fail when inputs cross untrusted boundaries. Verification requires deterministic evaluation.`;
  text = enforceStyleRules(text, voiceProfile);

  return {
    text,
    rationale: `Selected because ${candidate.sourceName} provides verified technical disclosure on ${cleanTitle}. ${angle}`,
    sources: [candidate.url]
  };
}

function enforceStyleRules(text: string, voiceProfile: VoiceProfile): string {
  let cleaned = text;
  if (voiceProfile.styleRules.some(r => r.toLowerCase().includes('no emoji'))) {
    cleaned = cleaned.replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F900}-\u{1F9FF}\u{1FA70}-\u{1FAFF}]/gu, '');
  }

  const charLimitRule = voiceProfile.styleRules.find(r => r.includes('max') && r.includes('char'));
  const maxLen = charLimitRule ? parseInt(charLimitRule.replace(/\D/g, '')) || 280 : 280;

  if (cleaned.length > maxLen) {
    cleaned = cleaned.slice(0, maxLen - 1).trim() + '…';
  }

  return cleaned.trim();
}
