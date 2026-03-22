/**
 * GigFlash Seed Script — creates test data for development.
 * Run with: node src/db/seed.js
 *
 * Creates 3 test users, 5 open jobs, and 3 bids on job #1.
 */

require('dotenv').config();

const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

const JOB_EXPIRY_MINUTES = 90;

/**
 * Creates a Supabase auth user and matching profile row.
 * @param {object} params - User params
 * @returns {Promise<string>} Created user ID
 */
const createUser = async ({ email, password, fullName, role, skillTags, collegeName }) => {
  const { data: authData, error: authError } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });

  if (authError) {
    // User may already exist — attempt to find them
    if (authError.message.includes('already been registered') || authError.message.includes('already exists')) {
      const { data: existingUsers } = await supabase.auth.admin.listUsers();
      const existing = existingUsers?.users?.find((u) => u.email === email);
      if (existing) {
        console.log(`  ⚠️  User ${email} already exists (${existing.id})`);
        return existing.id;
      }
    }
    throw new Error(`Failed to create auth user ${email}: ${authError.message}`);
  }

  const userId = authData.user.id;

  const { error: profileError } = await supabase.from('users').upsert({
    id: userId,
    full_name: fullName,
    email,
    role,
    skill_tags: skillTags || [],
    college_name: collegeName || null,
  });

  if (profileError) {
    console.error(`  ⚠️  Profile insert error for ${email}:`, profileError.message);
  }

  return userId;
};

/**
 * Creates a job with a 90-minute expiry.
 * @param {object} params - Job params
 * @returns {Promise<string>} Created job ID
 */
const createJob = async ({ posterId, title, description, skillTags, budgetMin, budgetMax }) => {
  const expiresAt = new Date(Date.now() + JOB_EXPIRY_MINUTES * 60 * 1000);

  const { data, error } = await supabase
    .from('jobs')
    .insert({
      poster_id: posterId,
      title,
      description,
      skill_tags: skillTags,
      budget_min: budgetMin,
      budget_max: budgetMax,
      expires_at: expiresAt.toISOString(),
    })
    .select('id')
    .single();

  if (error) throw new Error(`Failed to create job "${title}": ${error.message}`);
  return data.id;
};

/**
 * Creates a bid on a job.
 * @param {object} params - Bid params
 * @returns {Promise<string>} Created bid ID
 */
const createBid = async ({ jobId, bidderId, amount, deliveryMinutes, message }) => {
  const { data, error } = await supabase
    .from('bids')
    .insert({
      job_id: jobId,
      bidder_id: bidderId,
      amount,
      delivery_minutes: deliveryMinutes,
      message,
    })
    .select('id')
    .single();

  if (error) throw new Error(`Failed to create bid: ${error.message}`);
  return data.id;
};

const seed = async () => {
  console.log('🌱 Seeding GigFlash development data...\n');

  // ───── Users ─────
  console.log('👤 Creating users...');

  const buyerId = await createUser({
    email: 'buyer@gigflash.dev',
    password: 'Test@1234',
    fullName: 'Alex Buyer',
    role: 'buyer',
    skillTags: [],
    collegeName: 'IIT Delhi',
  });
  console.log(`  ✅ buyer@gigflash.dev  → ${buyerId}`);

  const sellerId = await createUser({
    email: 'seller@gigflash.dev',
    password: 'Test@1234',
    fullName: 'Sam Seller',
    role: 'seller',
    skillTags: ['coding', 'excel', 'presentation'],
    collegeName: 'IIT Bombay',
  });
  console.log(`  ✅ seller@gigflash.dev → ${sellerId}`);

  const bothId = await createUser({
    email: 'both@gigflash.dev',
    password: 'Test@1234',
    fullName: 'Jordan Flex',
    role: 'both',
    skillTags: ['logo-design', 'web-design', 'ui-ux-design'],
    collegeName: 'BITS Pilani',
  });
  console.log(`  ✅ both@gigflash.dev   → ${bothId}`);

  // ───── Jobs ─────
  console.log('\n📋 Creating jobs...');

  const job1 = await createJob({
    posterId: buyerId,
    title: 'Fix a React bug in my portfolio site',
    description: 'My React portfolio has a broken navigation bar on mobile — it overflows and the hamburger menu does not toggle. Need someone to fix the CSS and responsive layout. Should take about 45 minutes. Code is on GitHub.',
    skillTags: ['coding'],
    budgetMin: 200,
    budgetMax: 500,
  });
  console.log(`  ✅ Job 1 (React bug)       → ${job1}`);

  const job2 = await createJob({
    posterId: buyerId,
    title: 'Design a logo for my food startup',
    description: 'I\'m launching a cloud kitchen called "NomNom Box" and need a modern, playful logo. Should include a box icon with food elements. Provide SVG and PNG versions. Brand colors are orange and cream.',
    skillTags: ['logo-design'],
    budgetMin: 300,
    budgetMax: 800,
  });
  console.log(`  ✅ Job 2 (Logo design)     → ${job2}`);

  const job3 = await createJob({
    posterId: buyerId,
    title: 'Make a 10-slide investor pitch deck',
    description: 'Need a clean, professional pitch deck for a fintech startup. 10 slides covering: problem, solution, market size, traction, team, revenue model, ask. I will provide the content — you handle design and layout.',
    skillTags: ['presentation'],
    budgetMin: 150,
    budgetMax: 400,
  });
  console.log(`  ✅ Job 3 (Pitch deck)      → ${job3}`);

  const job4 = await createJob({
    posterId: buyerId,
    title: 'Clean up my Excel sales data',
    description: 'I have a messy Excel file with 2000 rows of sales records. Need: remove duplicates, fix formatting, create a pivot table summary, and add conditional formatting for top 10% performers. File will be shared.',
    skillTags: ['excel'],
    budgetMin: 100,
    budgetMax: 250,
  });
  console.log(`  ✅ Job 4 (Excel cleanup)   → ${job4}`);

  const job5 = await createJob({
    posterId: buyerId,
    title: 'Edit my 500-word college essay',
    description: 'I have a personal statement for MBA applications (~500 words). Need grammar/spelling fixes, improved sentence flow, and suggestions for stronger opening and closing paragraphs. Topic is leadership in tech.',
    skillTags: ['essay-writing'],
    budgetMin: 100,
    budgetMax: 200,
  });
  console.log(`  ✅ Job 5 (Essay editing)   → ${job5}`);

  // ───── Bids ─────
  console.log('\n💰 Creating bids on Job #1...');

  const bid1 = await createBid({
    jobId: job1,
    bidderId: sellerId,
    amount: 300,
    deliveryMinutes: 45,
    message: 'I\'m a React specialist with 3 years of experience. I can fix responsive issues quickly — checked similar bugs before.',
  });
  console.log(`  ✅ Bid 1 (seller, ₹300, 45min)  → ${bid1}`);

  const bid2 = await createBid({
    jobId: job1,
    bidderId: bothId,
    amount: 250,
    deliveryMinutes: 60,
    message: 'Frontend dev here. I can debug and fix CSS overflow issues. Will also add a smooth hamburger animation.',
  });
  console.log(`  ✅ Bid 2 (both, ₹250, 60min)    → ${bid2}`);

  // ───── Summary ─────
  console.log('\n═══════════════════════════════════════════');
  console.log('🌱 Seed complete!\n');
  console.log('LOGIN CREDENTIALS:');
  console.log('  📧 buyer@gigflash.dev  / Test@1234  (buyer)');
  console.log('  📧 seller@gigflash.dev / Test@1234  (seller)');
  console.log('  📧 both@gigflash.dev   / Test@1234  (both)');
  console.log('\nJOB IDS:');
  console.log(`  1. React bug:    ${job1}`);
  console.log(`  2. Logo design:  ${job2}`);
  console.log(`  3. Pitch deck:   ${job3}`);
  console.log(`  4. Excel cleanup: ${job4}`);
  console.log(`  5. Essay editing: ${job5}`);
  console.log('\nBID IDS:');
  console.log(`  1. seller → Job1: ${bid1}`);
  console.log(`  2. both   → Job1: ${bid2}`);
  console.log('═══════════════════════════════════════════');

  process.exit(0);
};

seed().catch((err) => {
  console.error('\n❌ Seed failed:', err.message);
  process.exit(1);
});
