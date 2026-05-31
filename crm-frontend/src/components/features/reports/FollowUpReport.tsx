import { useState, useEffect } from 'react';
import { Row, Col, Spinner, Form, Button } from 'react-bootstrap';
import { Card, CardHeader, CardTitle } from '../../ui/Card';
import { StatCard } from '../../ui/StatCard';
import { reportsService } from '../../../services/reports.service';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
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

export function FollowUpReport() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const fetchData = (start?: string, end?: string) => {
    setLoading(true);
    reportsService.getFollowUpReport({
      startDate: start || undefined,
      endDate: end || undefined,
    })
      .then(res => setData(res.data))
      .catch(() => toast.error('Failed to load report'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleApplyFilter = () => {
    fetchData(startDate, endDate);
  };

  const getChartData = () => {
    if (!data) return [];
    return [
      { name: 'Pending', count: data.PENDING, fill: '#f59e0b' },
      { name: 'Completed', count: data.COMPLETED, fill: '#10b981' },
      { name: 'Missed', count: data.MISSED, fill: '#ef4444' },
      { name: 'Overdue', count: data.OVERDUE, fill: '#dc2626' },
    ];
  };

  if (loading) {
    return <div className="text-center p-5"><Spinner animation="border" /></div>;
  }

  const chartData = getChartData();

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
            onClick={() => exportCSV(chartData, 'followup-report.csv')}
            disabled={!data}
          >
            Export CSV
          </Button>
        </Col>
      </Row>

      <Row className="g-4">
        <Col md={3}>
          <StatCard title="Pending" value={data.PENDING?.toLocaleString()} icon="hourglass" />
        </Col>
        <Col md={3}>
          <StatCard title="Completed" value={data.COMPLETED?.toLocaleString()} icon="check-circle" />
        </Col>
        <Col md={3}>
          <StatCard title="Missed" value={data.MISSED?.toLocaleString()} icon="x-circle" />
        </Col>
        <Col md={3}>
          <StatCard title="Overdue" value={data.OVERDUE?.toLocaleString()} icon="exclamation-triangle" />
        </Col>

        <Col md={12}>
          <Card>
            <CardHeader>
              <CardTitle>Follow-Up Status Distribution</CardTitle>
            </CardHeader>
            <div className="p-4" style={{ height: '350px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip cursor={{ fill: 'transparent' }} />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </Col>
      </Row>
    </>
  );
}
