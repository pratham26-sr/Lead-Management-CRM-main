import { useState, useEffect } from 'react';
import { Row, Col, Spinner, Table, Badge, Pagination, Form, Button } from 'react-bootstrap';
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

export function UserPerformanceReport() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const itemsPerPage = 10;

  const fetchData = (start?: string, end?: string) => {
    setLoading(true);
    reportsService.getUserPerformanceReport({
      startDate: start || undefined,
      endDate: end || undefined,
    })
      .then(res => {
        const sorted = res.data.sort((a: any, b: any) => b.leadsAssigned - a.leadsAssigned);
        setData(sorted);
        setCurrentPage(1);
      })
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

  const top10Data = data.slice(0, 10);
  const totalPages = Math.ceil(data.length / itemsPerPage);
  const paginatedData = data.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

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
            onClick={() => exportCSV(data, 'user-performance-report.csv')}
            disabled={!data.length}
          >
            Export CSV
          </Button>
        </Col>
      </Row>

      <Row className="g-4">
        {data.length > 0 && (
          <Col md={12}>
            <Card>
              <CardHeader>
                <CardTitle>Top 10 Performers (By Leads Assigned)</CardTitle>
              </CardHeader>
              <div className="p-4" style={{ height: '400px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={top10Data} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="userName" />
                    <YAxis />
                    <Tooltip cursor={{ fill: 'transparent' }} />
                    <Legend />
                    <Bar dataKey="leadsAssigned" name="Leads Assigned" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="followUpsCompleted" name="Follow-Ups Completed" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </Col>
        )}

        <Col md={12}>
          <Card>
            <CardHeader>
              <CardTitle>User Performance Ranking</CardTitle>
            </CardHeader>
            <div className="p-4">
              <Table responsive hover className="mb-0 align-middle">
                <thead className="bg-light">
                  <tr>
                    <th>Rank</th>
                    <th>User Name</th>
                    <th>Role</th>
                    <th>Leads Assigned</th>
                    <th>Follow-Ups Completed</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedData.map((item, idx) => (
                    <tr key={item.userId}>
                      <td className="text-muted fw-semibold">#{(currentPage - 1) * itemsPerPage + idx + 1}</td>
                      <td className="fw-medium">{item.userName}</td>
                      <td>
                        <Badge bg={item.role === 'SUPER_ADMIN' ? 'danger' : item.role === 'ADMIN' ? 'warning' : 'info'}>
                          {item.role.replace('_', ' ')}
                        </Badge>
                      </td>
                      <td className="fw-semibold">{item.leadsAssigned.toLocaleString()}</td>
                      <td>{item.followUpsCompleted.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>

              {totalPages > 1 && (
                <div className="d-flex justify-content-end mt-4">
                  <Pagination>
                    <Pagination.Prev
                      disabled={currentPage === 1}
                      onClick={() => setCurrentPage(p => p - 1)}
                    />
                    <Pagination.Item active>{currentPage}</Pagination.Item>
                    <Pagination.Next
                      disabled={currentPage === totalPages}
                      onClick={() => setCurrentPage(p => p + 1)}
                    />
                  </Pagination>
                </div>
              )}
            </div>
          </Card>
        </Col>
      </Row>
    </>
  );
}
