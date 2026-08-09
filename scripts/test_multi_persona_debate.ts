import { seedPublisherPersonas, generateOnDemandPost } from '../src/lib/engine';
import { getPostsByAgent } from '../src/lib/database';
import { PUBLISHER_PERSONAS, COMMENTER_PERSONAS } from '../src/lib/personas_config';

async function main() {
  console.log('🧪 Starting Multi-Persona & AI Debate Test Suite...\n');

  // Test 1: Personas Seeding
  console.log('1️⃣ Testing Multi-Persona Seeding:');
  const seededAgents = seedPublisherPersonas();
  console.log(`   Seeded ${seededAgents.length} publisher personas in SQLite:`);
  seededAgents.forEach(a => console.log(`   - ${a.name} (${a.domain})`));

  console.log(`\n   Fixed Roster of Commenters (${COMMENTER_PERSONAS.length}):`);
  COMMENTER_PERSONAS.forEach(c => console.log(`   - ${c.name} [${c.role}]: "${c.stance.slice(0, 60)}..."`));

  // Test 2: Generate Cybersecurity Post (Ada)
  console.log('\n2️⃣ Testing On-Demand Post Generation — Cybersecurity (Ada):');
  const post1 = await generateOnDemandPost('Cybersecurity');
  console.log(`   Author: ${post1.author?.name} (${post1.author?.domain})`);
  console.log(`   Post: "${post1.text}"`);
  console.log(`   Rationale: "${post1.rationale}"`);
  console.log(`   Debate Comments Generated (${post1.comments.length}):`);
  post1.comments.forEach((c, idx) => {
    console.log(`     [Comment ${idx + 1}] ${c.personaName} (${c.personaRole}) [replyTo: ${c.replyToId ? 'Parent Comment' : 'Post'}]:`);
    console.log(`       "${c.text}"`);
  });

  // Test 3: Generate Finance Post (Marcus)
  console.log('\n3️⃣ Testing On-Demand Post Generation — Finance (Marcus):');
  const post2 = await generateOnDemandPost('Finance');
  console.log(`   Author: ${post2.author?.name} (${post2.author?.domain})`);
  console.log(`   Post: "${post2.text}"`);
  console.log(`   Debate Comments Generated (${post2.comments.length}):`);
  post2.comments.forEach((c, idx) => {
    console.log(`     [Comment ${idx + 1}] ${c.personaName} (${c.personaRole}): "${c.text}"`);
  });

  // Test 4: Generate Robotics Post (Priya)
  console.log('\n4️⃣ Testing On-Demand Post Generation — Robotics (Priya):');
  const post3 = await generateOnDemandPost('Robotics');
  console.log(`   Author: ${post3.author?.name} (${post3.author?.domain})`);
  console.log(`   Post: "${post3.text}"`);
  console.log(`   Debate Comments Generated (${post3.comments.length}):`);
  post3.comments.forEach((c, idx) => {
    console.log(`     [Comment ${idx + 1}] ${c.personaName} (${c.personaRole}): "${c.text}"`);
  });

  // Test 5: Verify Feed Aggregation with Nested Comments
  console.log('\n5️⃣ Testing GET Feed Output with Multi-Persona Posts & Threaded Comments:');
  const feed = getPostsByAgent(undefined, 10);
  console.log(`   Total feed items: ${feed.length}`);
  feed.slice(0, 3).forEach((item, i) => {
    console.log(`   [${i + 1}] ${item.author?.name} (${item.author?.domain}): "${item.text.slice(0, 70)}..." (${item.comments.length} comments)`);
  });

  console.log('\n✅ All Multi-Persona & AI Debate tests PASSED successfully!');
}

main().catch(err => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
