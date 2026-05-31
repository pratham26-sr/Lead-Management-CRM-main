import { useState, useEffect } from 'react';
import { Row, Col, Spinner, Table, Form, Button } from 'react-bootstrap';
import { Card, CardHeader, CardTitle } from '../../ui/Card';
import { reportsService } from '../../../services/reports.service';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import toast from 'react-hot-toast';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#64748b'];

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

export function StageReport() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const fetchData = (start?: string, end?: string) => {
    setLoading(true);
    reportsService.getStageReport({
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

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
  };

  if (loading) {
    return <div className="text-center p-5"><Spinner animation="border" /></div>;
  }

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
            onClick={() => exportCSV(data, 'stage-report.csv')}
            disabled={!data.length}
          >
            Export CSV
          </Button>
        </Col>
      </Row>

      <Row className="g-4">
        <Col md={12}>
          <Card>
            <CardHeader>
              <CardTitle>Pipeline Stage Distribution</CardTitle>
            </CardHeader>
            <div className="p-4" style={{ height: '400px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data}
                    dataKey="count"
                    nameKey="stageName"
                    cx="50%"
                    cy="50%"
                    innerRadius={80}
                    outerRadius={120}
                    paddingAngle={5}
                  >
                    {data.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </Col>

        <Col md={12}>
          <Card>
            <CardHeader>
              <CardTitle>Stage Details</CardTitle>
            </CardHeader>
            <div className="p-4">
              <Table responsive hover className="mb-0 align-middle">
                <thead className="bg-light">
                  <tr>
                    <th>Stage Name</th>
                    <th>Leads Count</th>
                    <th>Pipeline Value</th>
                    <th>Average Value</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map(item => (
                    <tr key={item.stageId}>
                      <td className="fw-medium">{item.stageName}</td>
                      <td>{item.count.toLocaleString()}</td>
                      <td className="text-primary fw-medium">{formatCurrency(item.totalBudget)}</td>
                      <td className="text-muted">
                        {item.count > 0 ? formatCurrency(item.totalBudget / item.count) : '$0.00'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          </Card>
        </Col>
      </Row>
    </>
  );
}
