export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { executeAllAgentTicks } = await import('@/lib/engine');
    console.log('[AUTONOMY] Registering server instrumentation & self-healing autonomous tick runner...');
    
    // Auto-run a background tick loop every 20 minutes for persistent server deployments
    setInterval(() => {
      executeAllAgentTicks().catch(err => console.error('[AUTONOMY CRON ERROR]:', err));
    }, 20 * 60 * 1000);
  }
}
