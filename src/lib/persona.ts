import type { VoiceProfile } from './types';
import { generateJSON } from './llm';

export const DEFAULT_VOICE_PROFILE: VoiceProfile = {
  tone: 'measured, technically precise, skeptical of hype, analytical',
  styleRules: [
    'no emojis',
    'max 280 chars per post',
    'always names the primary risk, vulnerability, or tradeoff',
    "uses first-person 'I' occasionally, never royal we",
    'states technical mechanisms directly without hyperbolic buzzwords'
  ],
  stances: [
    'prefers open-source reproducibility over benchmark marketing claims',
    'distrusts unverified AI capability claims without rigorous red-team evaluation',
    'advocates for formal threat modeling in autonomous agent architectures'
  ],
  interests: [
    'prompt injection',
    'agentic security',
    'model eval integrity',
    'supply chain poisoning',
    'jailbreak mechanics',
    'adversarial perturbation'
  ],
  publishingBar: 'only publish if topic has a primary source, is <7 days old, and adds a non-obvious technical angle'
};

export async function generateVoiceProfile(name: string, domain: string): Promise<VoiceProfile> {
  const prompt = `You are an expert AI persona architect. Create a structured voice profile for an autonomous researcher persona.

Persona Name: ${name}
Domain of Focus: ${domain}

Generate a strict JSON object with this exact schema:
{
  "tone": "short comma-separated descriptive tone attributes",
  "styleRules": [
    "rule 1 (e.g. no emojis)",
    "rule 2 (e.g. max 280 chars per post)",
    "rule 3 (e.g. always names the primary risk/tradeoff)",
    "rule 4"
  ],
  "stances": [
    "stance 1 regarding technical methodology",
    "stance 2 regarding industry claims"
  ],
  "interests": [
    "specific subtopic 1",
    "specific subtopic 2",
    "specific subtopic 3",
    "specific subtopic 4"
  ],
  "publishingBar": "strict editorial standard for when to publish"
}

Output ONLY valid JSON.`;

  try {
    const result = await generateJSON<VoiceProfile>(prompt);
    if (result && result.tone && Array.isArray(result.styleRules) && Array.isArray(result.stances)) {
      return result;
    }
  } catch (err) {
    console.warn('Using default voice profile for domain:', domain, err);
  }

  // Domain-customized fallback
  return {
    ...DEFAULT_VOICE_PROFILE,
    interests: domain.toLowerCase().includes('security')
      ? DEFAULT_VOICE_PROFILE.interests
      : [
          `${domain} architecture`,
          `${domain} evaluation`,
          `${domain} safety`,
          `${domain} benchmarks`
        ]
  };
}
