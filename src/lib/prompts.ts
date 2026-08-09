import type { VoiceProfile, RawCandidate } from './types';

export function buildEditorialPrompt(candidate: RawCandidate, voice: VoiceProfile): string {
  return `Evaluate candidate "${candidate.title}" against tone: ${voice.tone}`;
}

export function buildWriterPrompt(candidate: RawCandidate, angle: string, voice: VoiceProfile): string {
  return `Write report on "${candidate.title}" with angle: ${angle}`;
}
