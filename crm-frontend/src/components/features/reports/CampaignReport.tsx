import { useState, useEffect } from 'react';
import { Row, Col, Spinner, Table, Badge, Form, Button } from 'react-bootstrap';
import { Card, CardHeader, CardTitle } from '../../ui/Card';
import { reportsService } from '../../../services/reports.service';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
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

export function CampaignReport() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const fetchData = (start?: string, end?: string) => {
    setLoading(true);
    reportsService.getCampaignReport({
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
            onClick={() => exportCSV(data, 'campaign-report.csv')}
            disabled={!data.length}
          >
            Export CSV
          </Button>
        </Col>
      </Row>

      {loading ? (
        <div className="text-center p-5"><Spinner animation="border" /></div>
      ) : (
        <Row className="g-4">
          <Col md={12}>
            <Card>
              <CardHeader>
                <CardTitle>Campaign Pipeline Value</CardTitle>
              </CardHeader>
              <div className="p-4" style={{ height: '400px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="campaignName" />
                    <YAxis tickFormatter={(value: any) => `$${Number(value).toLocaleString()}`} />
                    <Tooltip
                      formatter={(value: any) => formatCurrency(value)}
                      cursor={{ fill: 'transparent' }}
                    />
                    <Legend />
                    <Bar dataKey="totalPipelineValue" name="Pipeline Value" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </Col>

          <Col md={12}>
            <Card>
              <CardHeader>
                <CardTitle>Campaign Details</CardTitle>
              </CardHeader>
              <div className="p-4">
                <Table responsive hover className="mb-0 align-middle">
                  <thead className="bg-light">
                    <tr>
                      <th>Campaign Name</th>
                      <th>Status</th>
                      <th>Total Leads</th>
                      <th>Total Pipeline Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.map(item => (
                      <tr key={item.campaignId}>
                        <td className="fw-medium">{item.campaignName}</td>
                        <td>
                          <Badge bg={item.status === 'ACTIVE' ? 'success' : 'secondary'}>
                            {item.status}
                          </Badge>
                        </td>
                        <td>{item.totalLeads.toLocaleString()}</td>
                        <td className="fw-semibold text-success">{formatCurrency(item.totalPipelineValue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            </Card>
          </Col>
        </Row>
      )}
    </>
  );
}
