import { useState, useEffect } from 'react';
import { Row, Col, Spinner, Table, Form, Button } from 'react-bootstrap';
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

export function SourceReport() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const fetchData = (start?: string, end?: string) => {
    setLoading(true);
    reportsService.getSourceReport({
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
            onClick={() => exportCSV(data, 'source-report.csv')}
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
              <CardTitle>Lead Sources Performance</CardTitle>
            </CardHeader>
            <div className="p-4" style={{ height: '400px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="sourceName" />
                  <YAxis />
                  <Tooltip cursor={{ fill: 'transparent' }} />
                  <Legend />
                  <Bar dataKey="totalLeads" name="Total Leads" fill="#6366f1" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="qualifiedLeads" name="Qualified Leads" fill="#22c55e" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </Col>

        <Col md={12}>
          <Card>
            <CardHeader>
              <CardTitle>Source Data Table</CardTitle>
            </CardHeader>
            <div className="p-4">
              <Table responsive hover className="mb-0 align-middle">
                <thead className="bg-light">
                  <tr>
                    <th>Source Name</th>
                    <th>Total Leads</th>
                    <th>Qualified Leads</th>
                    <th>Qualification Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map(item => {
                    const rate = item.totalLeads > 0
                      ? ((item.qualifiedLeads / item.totalLeads) * 100).toFixed(1)
                      : 0;
                    return (
                      <tr key={item.sourceId}>
                        <td className="fw-medium">{item.sourceName}</td>
                        <td>{item.totalLeads.toLocaleString()}</td>
                        <td>{item.qualifiedLeads.toLocaleString()}</td>
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            <span>{rate}%</span>
                            <div className="progress flex-grow-1" style={{ height: '6px' }}>
                              <div
                                className="progress-bar bg-success"
                                style={{ width: `${rate}%` }}
                              />
                            </div>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {data.length === 0 && (
                    <tr>
                      <td colSpan={4} className="text-center py-4 text-muted">
                        No data available
                      </td>
                    </tr>
                  )}
                </tbody>
              </Table>
            </div>
          </Card>
        </Col>
      </Row>
    </>
  );
}
