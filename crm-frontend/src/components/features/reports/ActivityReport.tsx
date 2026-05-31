import { useState, useEffect } from 'react';
import { Row, Col, Spinner, Table, Form, Button } from 'react-bootstrap';
import { Card, CardHeader, CardTitle } from '../../ui/Card';
import { reportsService } from '../../../services/reports.service';
import toast from 'react-hot-toast';

function exportCSV(data: any[], filename: string) {
  if (!data || !data.length) return;
  
  // Since byType is dynamic, we need to flatten the objects
  const flatData = data.map(item => ({
    date: item.date,
    total: item.total,
    ...item.byType
  }));

  // Collect all unique keys for headers
  const keys = new Set<string>();
  flatData.forEach(item => Object.keys(item).forEach(k => keys.add(k)));
  const headers = Array.from(keys);

  const rows = flatData.map(r => 
    headers.map(h => JSON.stringify((r as any)[h] ?? 0)).join(',')
  );

  const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
}

export function ActivityReport() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const fetchData = (start?: string, end?: string) => {
    setLoading(true);
    reportsService.getDailyActivityReport({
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

  // Extract all unique activity types for columns
  const activityTypes = Array.from(
    new Set(data.flatMap(item => Object.keys(item.byType || {})))
  ).sort();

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
            onClick={() => exportCSV(data, 'daily-activity-report.csv')}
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
                <CardTitle>Daily Activity Report</CardTitle>
              </CardHeader>
              <div className="p-4">
                <Table responsive hover className="mb-0 align-middle">
                  <thead className="bg-light">
                    <tr>
                      <th>Date</th>
                      <th>Total Activities</th>
                      {activityTypes.map(type => (
                        <th key={type}>{type}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.length === 0 ? (
                      <tr>
                        <td colSpan={activityTypes.length + 2} className="text-center text-muted">No activities found</td>
                      </tr>
                    ) : (
                      data.map(item => (
                        <tr key={item.date}>
                          <td className="fw-medium">{item.date}</td>
                          <td className="fw-semibold">{item.total}</td>
                          {activityTypes.map(type => (
                            <td key={type}>{item.byType?.[type] || 0}</td>
                          ))}
                        </tr>
                      ))
                    )}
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
