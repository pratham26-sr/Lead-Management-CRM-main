const xlsx = require('xlsx');
const fs = require('fs');

const headers = [
  'Lead Name', 'Mobile Number', 'Company Name', 'Lead Source', 'Lead Stage',
  'Campaign Name', 'Alternate Mobile Number', 'Email', 'City', 'State',
  'Country', 'Business Type', 'Requirement Type', 'Current Process', 'Budget',
  'Timeline', 'Expected Close Date', 'Remarks', 'Description', 'Priority'
];

function generateLeads(count) {
  const rows = [];
  for (let i = 1; i <= count; i++) {
    rows.push({
      'Lead Name': `Test Lead ${count}-${i}`,
      'Mobile Number': `9000000${count}${i.toString().padStart(2, '0')}`,
      'Company Name': `Test Company ${i}`,
      'Lead Source': i % 2 === 0 ? 'Google Ads' : 'Referral',
      'Lead Stage': 'New Lead',
      'Campaign Name': 'Q1 Marketing',
      'Alternate Mobile Number': '',
      'Email': `test${count}_${i}@example.com`,
      'City': 'New York',
      'State': 'NY',
      'Country': 'USA',
      'Business Type': 'B2B',
      'Requirement Type': 'Software',
      'Current Process': '',
      'Budget': 5000 + (i * 100),
      'Timeline': '1 Month',
      'Expected Close Date': '2026-12-31',
      'Remarks': `Sample remark for lead ${i}`,
      'Description': '',
      'Priority': i % 3 === 0 ? 'HIGH' : 'MEDIUM'
    });
  }
  return rows;
}

const leads10 = generateLeads(10);
const leads20 = generateLeads(20);

const wb10 = xlsx.utils.book_new();
const ws10 = xlsx.utils.json_to_sheet(leads10, { header: headers });
xlsx.utils.book_append_sheet(wb10, ws10, 'Leads');
xlsx.writeFile(wb10, 'sample_leads_10.xlsx');

const wb20 = xlsx.utils.book_new();
const ws20 = xlsx.utils.json_to_sheet(leads20, { header: headers });
xlsx.utils.book_append_sheet(wb20, ws20, 'Leads');
xlsx.writeFile(wb20, 'sample_leads_20.xlsx');

console.log('Successfully generated sample_leads_10.xlsx and sample_leads_20.xlsx');
