import { useState, useEffect } from 'react';
import { Row, Col, Spinner, Table, Button, Accordion } from 'react-bootstrap';
import { Card, CardHeader, CardTitle } from '../../ui/Card';
import { reportsService } from '../../../services/reports.service';
import toast from 'react-hot-toast';

function exportCSV(data: any[], filename: string) {
  if (!data || !data.length) return;
  
  const headers = ['Email', 'Lead ID', 'Lead Name', 'Mobile Number', 'Stage', 'Qualification Status', 'Created At'];
  
  const rows: string[] = [];
  data.forEach(group => {
    group.leads.forEach((lead: any) => {
      const row = [
        group.email,
        lead.id,
        lead.leadName,
        lead.mobileNumber,
        lead.stage,
        lead.qualificationStatus,
        new Date(lead.createdAt).toLocaleDateString()
      ].map(v => JSON.stringify(v ?? '')).join(',');
      rows.push(row);
    });
  });

  const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
}

export function DuplicateLeadReport() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = () => {
    setLoading(true);
    reportsService.getDuplicateLeadReport()
      .then(res => setData(res.data))
      .catch(() => toast.error('Failed to load report'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchData();
  }, []);

  const totalDuplicates = data.reduce((acc, group) => acc + group.count, 0);

  return (
    <>
      <Row className="mb-3 align-items-end g-2">
        <Col xs="auto" className="me-auto">
          <h5 className="mb-0 text-muted">
            Found {data.length} email groups ({totalDuplicates} total leads)
          </h5>
        </Col>
        <Col xs="auto">
          <Button
            size="sm"
            variant="outline-secondary"
            onClick={() => exportCSV(data, 'duplicate-lead-report.csv')}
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
                <CardTitle>Duplicate Leads</CardTitle>
              </CardHeader>
              <div className="p-4">
                {data.length === 0 ? (
                  <p className="text-center text-muted mb-0">No duplicate leads found.</p>
                ) : (
                  <Accordion>
                    {data.map((group, index) => (
                      <Accordion.Item eventKey={index.toString()} key={group.email}>
                        <Accordion.Header>
                          <strong>{group.email}</strong> 
                          <span className="badge bg-warning text-dark ms-2">{group.count} leads</span>
                        </Accordion.Header>
                        <Accordion.Body className="p-0">
                          <Table responsive hover className="mb-0 align-middle">
                            <thead className="bg-light">
                              <tr>
                                <th>Lead Name</th>
                                <th>Mobile Number</th>
                                <th>Stage</th>
                                <th>Status</th>
                                <th>Created At</th>
                              </tr>
                            </thead>
                            <tbody>
                              {group.leads.map((lead: any) => (
                                <tr key={lead.id}>
                                  <td className="fw-medium">{lead.leadName}</td>
                                  <td>{lead.mobileNumber}</td>
                                  <td>{lead.stage}</td>
                                  <td>{lead.qualificationStatus || 'N/A'}</td>
                                  <td>{new Date(lead.createdAt).toLocaleDateString()}</td>
                                </tr>
                              ))}
                            </tbody>
                          </Table>
                        </Accordion.Body>
                      </Accordion.Item>
                    ))}
                  </Accordion>
                )}
              </div>
            </Card>
          </Col>
        </Row>
      )}
    </>
  );
}
