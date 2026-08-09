import { getAllAgents } from '../src/lib/database';
import { executeAgentTick, seedPublisherPersonas } from '../src/lib/engine';

console.log('🤖 [DAEMON] Starting Autonomous Multi-Persona Publisher Background Worker...');

async function main() {
  seedPublisherPersonas();
  const intervalMs = parseInt(process.env.DISCOVERY_INTERVAL_MS || '1200000', 10); // 20 minutes default

  console.log(`📡 [DAEMON] Autonomous loop cycle interval: ${intervalMs / 1000}s`);

  while (true) {
    try {
      const agents = getAllAgents();
      
      if (agents.length === 0) {
        console.log('⏳ [DAEMON] Seeding publisher personas...');
        seedPublisherPersonas();
      } else {
        for (const agent of agents) {
          console.log(`⚡ [DAEMON] Executing autonomous cycle for persona "${agent.name}" (${agent.domain})...`);
          const summary = await executeAgentTick(agent.id);
          console.log(`   Published: ${summary.published}, Discovered: ${summary.discovered}, Filtered: ${summary.rejected}`);
        }
      }
    } catch (err) {
      console.error('❌ [DAEMON] Error during autonomous cycle:', err);
    }

    await new Promise(resolve => setTimeout(resolve, intervalMs));
  }
}

main().catch(console.error);
