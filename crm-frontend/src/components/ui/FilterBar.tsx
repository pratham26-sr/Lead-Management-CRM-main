
import { Button } from './Button';
import { Card } from './Card';

export function FilterBar() {
  return (
    <Card className="mb-4 bg-white border shadow-sm" noPadding>
      <div className="p-3">
        <div className="row g-3 align-items-end">
          <div className="col-12 col-md-3 col-lg-2">
            <label className="form-label small text-muted-dark fw-semibold mb-1">Date Range</label>
            <select className="form-select form-select-sm shadow-none border-light-subtle bg-light">
              <option>Today</option>
              <option>Yesterday</option>
              <option>Last 7 Days</option>
              <option>This Month</option>
              <option>Custom Range...</option>
            </select>
          </div>
          
          <div className="col-12 col-md-3 col-lg-2">
            <label className="form-label small text-muted-dark fw-semibold mb-1">Lead Source</label>
            <select className="form-select form-select-sm shadow-none border-light-subtle bg-light">
              <option value="">All Sources</option>
              <option>Website</option>
              <option>Referral</option>
              <option>Cold Call</option>
            </select>
          </div>

          <div className="col-12 col-md-3 col-lg-2">
            <label className="form-label small text-muted-dark fw-semibold mb-1">Lead Status</label>
            <select className="form-select form-select-sm shadow-none border-light-subtle bg-light">
              <option value="">All Statuses</option>
              <option>New Lead</option>
              <option>AI Calling Pending</option>
              <option>Qualified</option>
              <option>Converted</option>
            </select>
          </div>

          <div className="col-12 col-md-3 col-lg-2">
            <label className="form-label small text-muted-dark fw-semibold mb-1">Assigned User</label>
            <select className="form-select form-select-sm shadow-none border-light-subtle bg-light">
              <option value="">All Users</option>
              <option>Unassigned</option>
              <option>Me</option>
            </select>
          </div>

          <div className="col-12 col-md-3 col-lg-2">
            <label className="form-label small text-muted-dark fw-semibold mb-1">AI Call Status</label>
            <select className="form-select form-select-sm shadow-none border-light-subtle bg-light">
              <option value="">All AI Statuses</option>
              <option>Answered</option>
              <option>Not Answered</option>
              <option>Invalid</option>
            </select>
          </div>

          <div className="col-12 col-md-3 col-lg-2">
            <label className="form-label small text-muted-dark fw-semibold mb-1">Qualification</label>
            <select className="form-select form-select-sm shadow-none border-light-subtle bg-light">
              <option value="">All</option>
              <option>Qualified</option>
              <option>Disqualified</option>
            </select>
          </div>

          {/* New row for remaining filters and actions to keep it clean */}
          <div className="col-12 d-flex flex-wrap gap-3 align-items-end mt-3 border-top pt-3">
            <div style={{ width: '200px' }}>
              <label className="form-label small text-muted-dark fw-semibold mb-1">Campaign</label>
              <select className="form-select form-select-sm shadow-none border-light-subtle bg-light">
                <option value="">All Campaigns</option>
                <option>Q3 Outreach</option>
                <option>Inbound Ads</option>
              </select>
            </div>
            
            <div className="ms-auto d-flex gap-2">
              <Button variant="ghost" size="sm" className="text-muted-dark">Clear Filters</Button>
              <Button variant="primary" size="sm">Apply Filters</Button>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
