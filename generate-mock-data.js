const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { v4: uuidv4 } = require('uuid');

async function generateMockData() {
  const args = process.argv.slice(2);
  const targetLeads = parseInt(args[0]) || 10000;
  
  console.log(`Starting mock data generation for ${targetLeads} leads...`);

  // 1. Ensure we have basic dependencies
  let superadmin = await prisma.user.findFirst({ where: { role: 'SUPER_ADMIN' } });
  if (!superadmin) throw new Error("No superadmin found");

  // Get active stages and sources
  const stages = await prisma.leadStage.findMany();
  const sources = await prisma.leadSource.findMany();
  const campaigns = await prisma.campaign.findMany();

  if (!stages.length || !sources.length) {
    throw new Error("Ensure LeadStages and LeadSources exist before generating mock data.");
  }

  const chunkSize = 5000;
  let created = 0;

  console.log(`Inserting leads in chunks of ${chunkSize}...`);
  
  while (created < targetLeads) {
    const chunk = [];
    const loopCount = Math.min(chunkSize, targetLeads - created);
    
    for (let i = 0; i < loopCount; i++) {
      const stage = stages[Math.floor(Math.random() * stages.length)];
      const source = sources[Math.floor(Math.random() * sources.length)];
      const campaign = campaigns.length ? campaigns[Math.floor(Math.random() * campaigns.length)] : null;
      
      const isQualified = Math.random() > 0.5;
      
      chunk.push({
        id: uuidv4(),
        leadName: `Mock Lead ${created + i}`,
        mobileNumber: `+1${Math.floor(Math.random() * 9000000000) + 1000000000}`,
        budget: Math.floor(Math.random() * 50000) + 1000,
        leadStageId: stage.id,
        leadSourceId: source.id,
        campaignId: campaign ? campaign.id : null,
        createdById: superadmin.id,
        assignedToId: superadmin.id,
        qualificationStatus: isQualified ? 'QUALIFIED' : 'NOT_QUALIFIED',
      });
    }

    await prisma.lead.createMany({ data: chunk, skipDuplicates: true });
    created += chunk.length;
    console.log(`Created ${created} / ${targetLeads} leads...`);
  }

  console.log('Finished generating mock data!');
  await prisma.$disconnect();
}

generateMockData().catch(e => {
  console.error(e);
  prisma.$disconnect();
});
