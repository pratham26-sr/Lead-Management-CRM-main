import { useState, useEffect } from 'react';
import { Row, Col, Spinner, Table, Form, Button } from 'react-bootstrap';
import { Card, CardHeader, CardTitle } from '../../ui/Card';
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

export function ConversionReport() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const fetchData = (start?: string, end?: string) => {
    setLoading(true);
    reportsService.getConversionReport({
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

  const getTableRows = () => {
    if (!data) return [];
    const total = data.TOTAL || 0;
    const qualified = data.QUALIFIED || 0;
    const notQualified = data.NOT_QUALIFIED || 0;
    return [
      { status: 'Total Evaluated', count: total, percentage: '100%' },
      { status: 'Qualified', count: qualified, percentage: total > 0 ? `${((qualified / total) * 100).toFixed(1)}%` : '0.0%' },
      { status: 'Not Qualified', count: notQualified, percentage: total > 0 ? `${((notQualified / total) * 100).toFixed(1)}%` : '0.0%' },
    ];
  };

  if (loading) {
    return <div className="text-center p-5"><Spinner animation="border" /></div>;
  }

  const qualified = data?.QUALIFIED || 0;
  const notQualified = data?.NOT_QUALIFIED || 0;
  const total = data?.TOTAL || 0;
  const qualificationRate = total > 0 ? ((qualified / total) * 100).toFixed(1) : '0.0';
  const disqualifyRate = total > 0 ? ((notQualified / total) * 100).toFixed(1) : '0.0';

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
            onClick={() => exportCSV(getTableRows(), 'conversion-report.csv')}
            disabled={!data}
          >
            Export CSV
          </Button>
        </Col>
      </Row>

      <Row className="g-4">
        <Col md={4}>
          <StatCard title="Total Evaluated Leads" value={total.toLocaleString()} icon="funnel" />
        </Col>
        <Col md={4}>
          <StatCard title="Qualified Leads" value={qualified.toLocaleString()} icon="check-circle" trend={`${qualificationRate}% qualification rate`} trendUp={true} />
        </Col>
        <Col md={4}>
          <StatCard title="Not Qualified" value={notQualified.toLocaleString()} icon="x-circle" trend={`${disqualifyRate}% disqualify rate`} trendUp={false} />
        </Col>

        <Col md={12}>
          <Card>
            <CardHeader>
              <CardTitle>Qualification Funnel Breakdown</CardTitle>
            </CardHeader>
            <div className="p-4">
              <Table responsive hover className="mb-0 align-middle">
                <thead className="bg-light">
                  <tr>
                    <th>Status</th>
                    <th>Count</th>
                    <th>Percentage of Total</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="fw-medium text-primary">Total Evaluated</td>
                    <td className="fw-semibold">{total.toLocaleString()}</td>
                    <td>100%</td>
                  </tr>
                  <tr>
                    <td className="fw-medium text-success">Qualified</td>
                    <td className="fw-semibold">{qualified.toLocaleString()}</td>
                    <td>
                      <div className="d-flex align-items-center gap-2">
                        <span>{qualificationRate}%</span>
                        <div className="progress flex-grow-1" style={{ height: '6px' }}>
                          <div className="progress-bar bg-success" style={{ width: `${qualificationRate}%` }} />
                        </div>
                      </div>
                    </td>
                  </tr>
                  <tr>
                    <td className="fw-medium text-danger">Not Qualified</td>
                    <td className="fw-semibold">{notQualified.toLocaleString()}</td>
                    <td>
                      <div className="d-flex align-items-center gap-2">
                        <span>{disqualifyRate}%</span>
                        <div className="progress flex-grow-1" style={{ height: '6px' }}>
                          <div className="progress-bar bg-danger" style={{ width: `${disqualifyRate}%` }} />
                        </div>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </Table>
            </div>
          </Card>
        </Col>
      </Row>
    </>
  );
}
