import { PrismaClient, Role, QualificationStatus, AICallStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // ─── Super Admin ───────────────────────────────────────────────────────────
  const superAdminEmail = 'superadmin@crm.com';
  const existingSuperAdmin = await prisma.user.findUnique({
    where: { email: superAdminEmail },
  });

  if (!existingSuperAdmin) {
    const passwordHash = await bcrypt.hash('SuperAdmin@123', 12);
    const superAdmin = await prisma.user.create({
      data: {
        email: superAdminEmail,
        passwordHash,
        firstName: 'Super',
        lastName: 'Admin',
        role: Role.SUPER_ADMIN,
        isActive: true,
        isEmailVerified: true,
      },
    });
    console.log(`✅ Super Admin created: ${superAdmin.email}`);
  } else {
    console.log(`⏭  Super Admin already exists: ${superAdminEmail}`);
  }

  // ─── Demo Admin ────────────────────────────────────────────────────────────
  const adminEmail = 'admin@crm.com';
  const existingAdmin = await prisma.user.findUnique({
    where: { email: adminEmail },
  });

  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash('Admin@123', 12);
    const admin = await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash,
        firstName: 'Demo',
        lastName: 'Admin',
        role: Role.ADMIN,
        isActive: true,
        isEmailVerified: true,
      },
    });
    console.log(`✅ Admin created: ${admin.email}`);
  } else {
    console.log(`⏭  Admin already exists: ${adminEmail}`);
  }

  // ─── Demo Sales User ────────────────────────────────────────────────────────
  const salesEmail = 'sales@crm.com';
  const existingSales = await prisma.user.findUnique({
    where: { email: salesEmail },
  });

  if (!existingSales) {
    const passwordHash = await bcrypt.hash('Sales@123', 12);
    const salesUser = await prisma.user.create({
      data: {
        email: salesEmail,
        passwordHash,
        firstName: 'Demo',
        lastName: 'Sales',
        role: Role.SALES_USER,
        isActive: true,
        isEmailVerified: true,
      },
    });
    console.log(`✅ Sales User created: ${salesUser.email}`);
  } else {
    console.log(`⏭  Sales User already exists: ${salesEmail}`);
  }

  // ─── Lead Sources ──────────────────────────────────────────────────────────
  console.log('🌱 Seeding Lead Sources...');
  const sourcesData = [
    { name: 'Organic Search', description: 'Leads from search engine results' },
    { name: 'Referral', description: 'Leads referred by existing clients' },
    { name: 'Website', description: 'Inbound leads through the contact form' },
  ];

  const sourcesMap: Record<string, string> = {};
  for (const src of sourcesData) {
    const record = await prisma.leadSource.upsert({
      where: { name: src.name },
      update: {},
      create: src,
    });
    sourcesMap[src.name] = record.id;
  }
  console.log('✅ Lead Sources seeded');

  // ─── Lead Stages ───────────────────────────────────────────────────────────
  console.log('🌱 Seeding Lead Stages...');
  const stagesData = [
    'New',
    'AI Calling Pending',
    'AI Called',
    'Qualified',
    'Assigned to Sales',
    'Follow-up Scheduled',
    'Proposal Shared',
    'Negotiation',
    'Converted',
    'Lost',
    'Not Interested',
    'Future Follow-up',
  ];

  const stagesMap: Record<string, string> = {};
  for (const stageName of stagesData) {
    const record = await prisma.leadStage.upsert({
      where: { name: stageName },
      update: {},
      create: { name: stageName },
    });
    stagesMap[stageName] = record.id;
  }
  console.log('✅ Lead Stages seeded');

  // ─── Demo Leads ────────────────────────────────────────────────────────────
  const superAdmin = await prisma.user.findUnique({ where: { email: superAdminEmail } });

  if (superAdmin) {
    const leadCount = await prisma.lead.count();
    if (leadCount === 0) {
      await prisma.lead.create({
        data: {
          leadName: 'John Smith',
          companyName: 'Acme Corporation',
          mobileNumber: '+15550100',
          email: 'john.smith@acme.com',
          city: 'New York',
          country: 'USA',
          budget: 150000,
          createdById: superAdmin.id,
          leadSourceId: sourcesMap['Referral'],
          leadStageId: stagesMap['Qualified'],
          qualificationStatus: QualificationStatus.QUALIFIED,
          aiCallStatus: AICallStatus.COMPLETED,
          priority: 'HIGH',
          remarks: 'Large enterprise looking for CRM solution for 500+ users.',
        },
      });

      await prisma.lead.create({
        data: {
          leadName: 'Sarah Johnson',
          companyName: 'TechStart Inc',
          mobileNumber: '+15550200',
          email: 'sarah@techstart.io',
          city: 'San Francisco',
          country: 'USA',
          budget: 12000,
          createdById: superAdmin.id,
          leadSourceId: sourcesMap['Website'],
          leadStageId: stagesMap['New'],
          qualificationStatus: null,
          aiCallStatus: null,
          priority: 'MEDIUM',
          remarks: 'Growing startup, 50 users, looking for lead management tool.',
        },
      });

      await prisma.lead.create({
        data: {
          leadName: 'Mike Chen',
          companyName: 'GlobalRetail Ltd',
          mobileNumber: '+15550300',
          email: 'mchen@globalretail.com',
          city: 'Toronto',
          country: 'Canada',
          budget: 45000,
          createdById: superAdmin.id,
          leadSourceId: sourcesMap['Organic Search'],
          leadStageId: stagesMap['AI Calling Pending'],
          qualificationStatus: null,
          aiCallStatus: AICallStatus.PENDING,
          priority: 'LOW',
          remarks: 'Retail chain interested in AI-powered analytics.',
        },
      });

      console.log('✅ Demo leads created');
    } else {
      console.log(`⏭  Leads already exist (${leadCount} records)`);
    }
  }

  console.log('🎉 Seed completed successfully!');
}

main()
  .catch((error) => {
    console.error('❌ Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
