import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { leadsService, type UploadPreviewResult, type UploadConfirmResult } from '../services/leads.service';

export function LeadBulkUpload() {
  const navigate = useNavigate();
  
  // Wizard steps: 1 = File Upload & Selection, 2 = Preview & Validation, 3 = Complete
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [file, setFile] = useState<File | null>(null);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Results from API
  const [previewResult, setPreviewResult] = useState<UploadPreviewResult | null>(null);
  const [confirmResult, setConfirmResult] = useState<UploadConfirmResult | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
      setError('');
    }
  };

  const handleUploadPreview = async () => {
    if (!file) {
      setError('Please select an Excel file (.xlsx or .xls) to upload.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await leadsService.previewUpload(file);
      setPreviewResult(res);
      setStep(2);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to process and validate Excel file. Ensure it matches the template.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmImport = async () => {
    if (!file) return;

    setLoading(true);
    setError('');

    try {
      const res = await leadsService.confirmUpload(file);
      setConfirmResult(res);
      setStep(3);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to complete lead import.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      const blob = await leadsService.downloadTemplate();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'Lead_Import_Template.xlsx';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      setError('Failed to download template. Please try again.');
    }
  };

  const handleReset = () => {
    setFile(null);
    setPreviewResult(null);
    setConfirmResult(null);
    setError('');
    setStep(1);
  };

  const getStatusBadge = (status: 'valid' | 'duplicate' | 'invalid') => {
    if (status === 'valid') return <Badge variant="success">Valid</Badge>;
    if (status === 'duplicate') return <Badge variant="warning">Duplicate</Badge>;
    return <Badge variant="danger">Invalid</Badge>;
  };

  const getRowClass = (status: 'valid' | 'duplicate' | 'invalid') => {
    if (status === 'valid') return 'table-success bg-success-subtle bg-opacity-25';
    if (status === 'duplicate') return 'table-warning bg-warning-subtle bg-opacity-25';
    return 'table-danger bg-danger-subtle bg-opacity-25';
  };

  return (
    <div className="d-flex flex-column gap-4 pb-5">
      {/* PAGE HEADER */}
      <PageHeader
        title="Lead Bulk Excel Import"
        description="Stateless Excel validation preview and bulk database migration"
        actions={
          <Button
            variant="outline"
            icon={<i className="bi bi-arrow-left me-1"></i>}
            onClick={() => navigate('/leads')}
          >
            Cancel
          </Button>
        }
      />

      {/* STEP PROGRESS WIZARD INDICATOR */}
      <div className="d-flex justify-content-between align-items-center bg-white p-3 rounded shadow-sm">
        <div className="d-flex gap-4 w-100 justify-content-around">
          <div className={`d-flex align-items-center gap-2 ${step >= 1 ? 'text-primary fw-semibold' : 'text-muted-dark'}`}>
            <span className={`badge rounded-circle ${step >= 1 ? 'bg-primary text-white' : 'bg-light text-secondary border'}`} style={{ width: '24px', height: '24px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>1</span>
            Select File
          </div>
          <div className={`d-flex align-items-center gap-2 ${step >= 2 ? 'text-primary fw-semibold' : 'text-muted-dark'}`}>
            <span className={`badge rounded-circle ${step >= 2 ? 'bg-primary text-white' : 'bg-light text-secondary border'}`} style={{ width: '24px', height: '24px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>2</span>
            Preview & Validate
          </div>
          <div className={`d-flex align-items-center gap-2 ${step >= 3 ? 'text-primary fw-semibold' : 'text-muted-dark'}`}>
            <span className={`badge rounded-circle ${step >= 3 ? 'bg-primary text-white' : 'bg-light text-secondary border'}`} style={{ width: '24px', height: '24px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>3</span>
            Import Results
          </div>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger shadow-sm mb-0">
          <i className="bi bi-exclamation-triangle-fill me-2"></i>
          {error}
        </div>
      )}

      {/* STEP 1: SELECT FILE */}
      {step === 1 && (
        <div className="row g-4">
          <div className="col-12 col-md-8">
            <Card>
              <h5 className="fw-semibold text-dark mb-3">Upload Excel File</h5>
              <p className="text-muted small">
                To import leads in bulk, download our structured Excel spreadsheet template, fill in your records, and upload the file below. Duplicate mobile checks and name mappings are performed in real-time.
              </p>
              
              <div className="my-4 border border-dashed rounded-3 p-5 text-center bg-light bg-opacity-25" style={{ borderStyle: 'dashed', borderWidth: '2px' }}>
                <i className="bi bi-file-earmark-excel text-success fs-1 mb-3 d-block"></i>
                <label className="btn btn-outline-secondary px-4 cursor-pointer mb-2">
                  Choose Excel Spreadsheet
                  <input
                    type="file"
                    className="d-none"
                    accept=".xlsx,.xls"
                    onChange={handleFileChange}
                  />
                </label>
                {file ? (
                  <p className="text-success fw-medium mt-2 mb-0">
                    Selected: {file.name} ({Math.round(file.size / 1024)} KB)
                  </p>
                ) : (
                  <p className="text-muted small mb-0">
                    Supports .xlsx or .xls spreadsheet formats up to 10MB
                  </p>
                )}
              </div>

              <div className="d-flex justify-content-end gap-2 mt-3">
                <Button
                  variant="primary"
                  onClick={handleUploadPreview}
                  disabled={!file || loading}
                >
                  {loading ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                      Validating Rows...
                    </>
                  ) : (
                    'Proceed to Validation'
                  )}
                </Button>
              </div>
            </Card>
          </div>

          <div className="col-12 col-md-4">
            <Card className="bg-light bg-opacity-10 border border-secondary-subtle">
              <h6 className="fw-bold text-dark mb-3">Resources & Guidelines</h6>
              
              <button
                onClick={handleDownloadTemplate}
                className="btn btn-success w-100 mb-4 d-inline-flex align-items-center justify-content-center gap-2 fw-semibold shadow-sm"
              >
                <i className="bi bi-download"></i>
                Download Excel Template
              </button>

              <div className="small text-muted-dark d-flex flex-column gap-2">
                <p className="fw-semibold text-dark mb-1">Upload Validation Rules:</p>
                <ul className="ps-3 mb-0">
                  <li><strong>Lead Name:</strong> Required.</li>
                  <li><strong>Mobile Number:</strong> Required. Must contain standard digits only.</li>
                  <li><strong>Campaign:</strong> Must exist exactly in NXT CRM by name (lookup-only, no auto-create).</li>
                  <li><strong>Lead Source & Stage:</strong> Evaluated against configuration. Inactive configurations are rejected.</li>
                  <li><strong>Duplicate Mobile:</strong> Flagged as warning rows (orange), but imported if confirmed.</li>
                </ul>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* STEP 2: PREVIEW AND VALIDATE */}
      {step === 2 && previewResult && (
        <div className="d-flex flex-column gap-4">
          {/* ANALYTICS SUMMARY BOX */}
          <div className="row g-3">
            <div className="col-12 col-sm-6 col-md-3">
              <div className="bg-white p-3 rounded shadow-sm border border-secondary-subtle">
                <span className="text-muted-dark small fw-medium d-block mb-1">Total Spreadsheet Rows</span>
                <span className="fs-3 fw-bold text-dark">{previewResult.totalRows}</span>
              </div>
            </div>
            <div className="col-12 col-sm-6 col-md-3">
              <div className="bg-white p-3 rounded shadow-sm border border-success-subtle bg-success bg-opacity-10">
                <span className="text-success small fw-medium d-block mb-1">Valid Rows (Ready)</span>
                <span className="fs-3 fw-bold text-success">{previewResult.validRows}</span>
              </div>
            </div>
            <div className="col-12 col-sm-6 col-md-3">
              <div className="bg-white p-3 rounded shadow-sm border border-warning-subtle bg-warning bg-opacity-10">
                <span className="text-warning small fw-medium d-block mb-1">Duplicate Rows (Warnings)</span>
                <span className="fs-3 fw-bold text-warning">{previewResult.duplicateRows}</span>
              </div>
            </div>
            <div className="col-12 col-sm-6 col-md-3">
              <div className="bg-white p-3 rounded shadow-sm border border-danger-subtle bg-danger bg-opacity-10">
                <span className="text-danger small fw-medium d-block mb-1">Invalid Rows (Errors)</span>
                <span className="fs-3 fw-bold text-danger">{previewResult.invalidRows}</span>
              </div>
            </div>
          </div>

          {/* PREVIEW TABLE */}
          <Card noPadding>
            <div className="p-3 border-bottom d-flex justify-content-between align-items-center">
              <h6 className="mb-0 fw-semibold text-dark">Spreadsheet Rows Validation Status</h6>
              <span className="small text-muted">Showing all parsed rows from Excel</span>
            </div>
            <div className="table-responsive">
              <table className="table mb-0 align-middle">
                <thead className="table-light">
                  <tr>
                    <th style={{ width: '80px' }} className="ps-3 text-muted-dark fw-semibold small">Row #</th>
                    <th style={{ width: '120px' }} className="text-muted-dark fw-semibold small">Validation</th>
                    <th className="text-muted-dark fw-semibold small">Lead Name</th>
                    <th className="text-muted-dark fw-semibold small">Mobile</th>
                    <th className="text-muted-dark fw-semibold small">Company</th>
                    <th className="text-muted-dark fw-semibold small">Source / Stage</th>
                    <th className="text-muted-dark fw-semibold small">Campaign</th>
                    <th className="pe-3 text-muted-dark fw-semibold small">Validation Log Errors</th>
                  </tr>
                </thead>
                <tbody>
                  {previewResult.rows.map((row) => (
                    <tr key={row.rowNumber} className={getRowClass(row.status)}>
                      <td className="ps-3 fw-semibold text-muted-dark">{row.rowNumber}</td>
                      <td>{getStatusBadge(row.status)}</td>
                      <td className="fw-semibold">{row.data?.leadName || <em className="text-danger">Empty</em>}</td>
                      <td>{row.data?.mobileNumber || <em className="text-danger">Empty</em>}</td>
                      <td>{row.data?.companyName || '—'}</td>
                      <td>
                        <span className="small d-block">Src: {row.data?.leadSource || '—'}</span>
                        <span className="small text-muted d-block">Stg: {row.data?.leadStage || '—'}</span>
                      </td>
                      <td>{row.data?.campaignName || '—'}</td>
                      <td className="pe-3 text-danger small">
                        {row.errors && row.errors.length > 0 ? (
                          <ul className="mb-0 ps-3">
                            {row.errors.map((e, idx) => (
                              <li key={idx}>{e}</li>
                            ))}
                          </ul>
                        ) : (
                          <span className="text-success fw-medium">No validation errors</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-3 border-top d-flex justify-content-between align-items-center">
              <Button variant="outline" onClick={handleReset}>
                Back to Upload
              </Button>
              <Button
                variant="primary"
                onClick={handleConfirmImport}
                disabled={previewResult.validRows === 0 && previewResult.duplicateRows === 0 || loading}
              >
                {loading ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                    Migrating Leads...
                  </>
                ) : (
                  `Confirm & Import (${previewResult.validRows + previewResult.duplicateRows} Rows)`
                )}
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* STEP 3: MIGRATION COMPLETE RESULTS */}
      {step === 3 && confirmResult && (
        <div className="row justify-content-center">
          <div className="col-12 col-md-6">
            <Card className="text-center py-5">
              <i className="bi bi-check-circle-fill text-success fs-1 mb-4 d-block"></i>
              <h4 className="fw-bold text-dark">Data Import Complete</h4>
              <p className="text-muted small px-4 mb-4">
                The Excel validation migration has concluded successfully. Below is the final summary of database changes recorded.
              </p>

              <div className="row g-3 justify-content-center mb-5 px-4">
                <div className="col-4">
                  <div className="p-3 border rounded bg-light bg-opacity-25">
                    <span className="text-success d-block fw-semibold h3 mb-1">{confirmResult.imported}</span>
                    <span className="text-muted small fw-medium">Imported</span>
                  </div>
                </div>
                <div className="col-4">
                  <div className="p-3 border rounded bg-light bg-opacity-25">
                    <span className="text-warning d-block fw-semibold h3 mb-1">{confirmResult.skipped}</span>
                    <span className="text-muted small fw-medium">Skipped</span>
                  </div>
                </div>
                <div className="col-4">
                  <div className="p-3 border rounded bg-light bg-opacity-25">
                    <span className="text-danger d-block fw-semibold h3 mb-1">{confirmResult.failed}</span>
                    <span className="text-muted small fw-medium">Failed</span>
                  </div>
                </div>
              </div>

              <div className="d-flex justify-content-center gap-2">
                <Button variant="outline" onClick={handleReset}>
                  Import Another File
                </Button>
                <Button variant="primary" onClick={() => navigate('/leads')}>
                  Go to Leads Pipeline
                </Button>
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
