import { useState, useEffect } from 'react';
import { Row, Col, Spinner, Form, Button } from 'react-bootstrap';
import { StatCard } from '../../ui/StatCard';
import { reportsService } from '../../../services/reports.service';
import toast from 'react-hot-toast';

function exportCSV(data: any[], filename: string) {
  if (!data || !data.length) return;
  const headers = Object.keys(data[0]).join(',');
  const rows = data.map(r => Object.values(r).map(v => JSON.stringify(v ?? '')).join(','));
  const blob = new Blob([[headers, ...rows].join('\n')], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
}

export function DashboardKPIs() {
  const [kpis, setKpis] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const fetchData = (start?: string, end?: string) => {
    setLoading(true);
    reportsService.getDashboardKPIs({
      startDate: start || undefined,
      endDate: end || undefined,
    })
      .then(res => setKpis(res.data))
      .catch(() => toast.error('Failed to load report'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleApplyFilter = () => {
    fetchData(startDate, endDate);
  };

  const getKpiRows = () => {
    if (!kpis) return [];
    return [{ ...kpis }];
  };

  return (
    <>
      <Row className="mb-3 align-items-end g-2">
        <Col xs="auto">
          <Form.Label className="mb-1 small fw-semibold">Start Date</Form.Label>
          <Form.Control
            type="date"
            size="sm"
            value={startDate}
            onChange={e => setStartDate(e.target.value)}
          />
        </Col>
        <Col xs="auto">
          <Form.Label className="mb-1 small fw-semibold">End Date</Form.Label>
          <Form.Control
            type="date"
            size="sm"
            value={endDate}
            onChange={e => setEndDate(e.target.value)}
          />
        </Col>
        <Col xs="auto">
          <Button size="sm" variant="primary" onClick={handleApplyFilter}>
            Apply Filter
          </Button>
        </Col>
        <Col xs="auto">
          <Button
            size="sm"
            variant="outline-secondary"
            onClick={() => exportCSV(getKpiRows(), 'dashboard-kpis.csv')}
            disabled={!kpis}
          >
            Export CSV
          </Button>
        </Col>
      </Row>

      {loading ? (
        <div className="d-flex justify-content-center p-5">
          <Spinner animation="border" variant="primary" />
        </div>
      ) : !kpis ? null : (
        <Row className="g-4">
          <Col md={6} lg={3}>
            <StatCard
              title="Total Leads"
              value={kpis.totalLeads?.toLocaleString() || '0'}
              icon="people"
              trend="+12% from last month"
              trendUp={true}
            />
          </Col>
          {kpis.activeCampaigns !== undefined && (
            <Col md={6} lg={3}>
              <StatCard
                title="Active Campaigns"
                value={kpis.activeCampaigns.toLocaleString()}
                icon="megaphone"
              />
            </Col>
          )}
          {kpis.totalUsers !== undefined && (
            <Col md={6} lg={3}>
              <StatCard
                title="Total Users"
                value={kpis.totalUsers.toLocaleString()}
                icon="person-badge"
              />
            </Col>
          )}
          {kpis.leadSourcesCount !== undefined && (
            <Col md={6} lg={3}>
              <StatCard
                title="Lead Sources"
                value={kpis.leadSourcesCount.toLocaleString()}
                icon="funnel"
              />
            </Col>
          )}
          {kpis.followUpsDueToday !== undefined && (
            <Col md={6} lg={3}>
              <StatCard
                title="Follow-Ups Due Today"
                value={kpis.followUpsDueToday.toLocaleString()}
                icon="calendar-check"
                trend="Needs attention"
                trendUp={false}
              />
            </Col>
          )}
          {kpis.upcomingFollowUps !== undefined && (
            <Col md={6} lg={3}>
              <StatCard
                title="Upcoming Follow-Ups"
                value={kpis.upcomingFollowUps.toLocaleString()}
                icon="clock"
              />
            </Col>
          )}
        </Row>
      )}
    </>
  );
}
