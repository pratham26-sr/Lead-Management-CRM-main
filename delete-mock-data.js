const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function deleteMockData() {
  console.log('Starting deletion of mock leads...');
  
  const result = await prisma.lead.deleteMany({
    where: {
      leadName: {
        startsWith: 'Mock Lead'
      }
    }
  });

  console.log(`Successfully deleted ${result.count} mock leads.`);
  await prisma.$disconnect();
}

deleteMockData().catch(e => {
  console.error(e);
  prisma.$disconnect();
});
