export interface LogEvent {
  timestamp?: string;
  agentId?: string;
  event: string;
  data?: Record<string, unknown>;
}

export function log(event: LogEvent): void {
  const logLine = JSON.stringify({
    ...event,
    timestamp: event.timestamp || new Date().toISOString()
  });
  console.log(`[AGENT] ${logLine}`);
}

export function logEvent(agentId: string, event: string, data?: Record<string, unknown>): void {
  log({
    timestamp: new Date().toISOString(),
    agentId,
    event,
    data
  });
}
