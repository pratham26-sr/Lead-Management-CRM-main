import { useState } from 'react';
import { Container, Tabs, Tab } from 'react-bootstrap';
import { PageHeader } from '../components/ui/PageHeader';
import { DashboardKPIs } from '../components/features/reports/DashboardKPIs';
import { CampaignReport } from '../components/features/reports/CampaignReport';
import { SourceReport } from '../components/features/reports/SourceReport';
import { StageReport } from '../components/features/reports/StageReport';
import { FollowUpReport } from '../components/features/reports/FollowUpReport';
import { UserPerformanceReport } from '../components/features/reports/UserPerformanceReport';
import { ConversionReport } from '../components/features/reports/ConversionReport';
import { ActivityReport } from '../components/features/reports/ActivityReport';
import { UploadBatchReport } from '../components/features/reports/UploadBatchReport';
import { DuplicateLeadReport } from '../components/features/reports/DuplicateLeadReport';

export function Reports() {
  const [key, setKey] = useState('overview');

  return (
    <div className="reports-page pb-5">
      <PageHeader 
        title="Reports & Analytics" 
        subtitle="Insights across your entire lead lifecycle" 
      />
      
      <Container fluid className="px-4">
        <Tabs
          id="reports-tabs"
          activeKey={key}
          onSelect={(k) => setKey(k || 'overview')}
          className="mb-4 custom-tabs"
        >
          <Tab eventKey="overview" title="Overview">
            <DashboardKPIs />
          </Tab>
          <Tab eventKey="campaigns" title="Campaigns">
            <CampaignReport />
          </Tab>
          <Tab eventKey="sources" title="Lead Sources">
            <SourceReport />
          </Tab>
          <Tab eventKey="stages" title="Pipeline Stages">
            <StageReport />
          </Tab>
          <Tab eventKey="conversions" title="Conversions">
            <ConversionReport />
          </Tab>
          <Tab eventKey="follow-ups" title="Follow-Ups">
            <FollowUpReport />
          </Tab>
          <Tab eventKey="users" title="Performance">
            <UserPerformanceReport />
          </Tab>
          <Tab eventKey="daily-activity" title="Daily Activity">
            <ActivityReport />
          </Tab>
          <Tab eventKey="uploads" title="Upload History">
            <UploadBatchReport />
          </Tab>
          <Tab eventKey="duplicates" title="Duplicates">
            <DuplicateLeadReport />
          </Tab>
        </Tabs>
      </Container>
    </div>
  );
}
