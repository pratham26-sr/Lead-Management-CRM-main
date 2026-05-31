const autocannon = require('autocannon');

async function runBenchmark() {
  console.log('Authenticating...');
  const loginRes = await fetch('http://localhost:3000/api/v1/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'superadmin@crm.com', password: 'SuperAdmin@123' })
  });
  
  if (!loginRes.ok) throw new Error('Login failed');
  const loginData = await loginRes.json();
  const token = loginData.data.accessToken;

  const endpoints = [
    '/api/v1/reports/dashboard-kpis',
    '/api/v1/reports/campaigns',
    '/api/v1/reports/sources',
    '/api/v1/reports/stages',
    '/api/v1/reports/follow-ups',
    '/api/v1/reports/users',
    '/api/v1/reports/conversions'
  ];

  console.log('Starting Autocannon Load Test (50 concurrent connections, 10 seconds per endpoint)...\n');

  for (const endpoint of endpoints) {
    console.log(`Benchmarking ${endpoint}...`);
    
    await new Promise((resolve, reject) => {
      const instance = autocannon({
        url: `http://localhost:3000${endpoint}`,
        connections: 50,
        duration: 10,
        headers: {
          'Authorization': `Bearer ${token}`
        }
      }, (err, result) => {
        if (err) return reject(err);
        
        console.log(`--- Results for ${endpoint} ---`);
        console.log(`Total Requests: ${result.requests.total}`);
        console.log(`Average Latency: ${result.latency.average}ms`);
        console.log(`P97.5 Latency: ${result.latency.p97_5}ms`);
        console.log(`Req/Sec: ${result.requests.average}`);
        console.log(`Errors: ${result.errors}`);
        console.log('--------------------------------\n');
        resolve();
      });

      autocannon.track(instance);
    });
  }
}

// Since native fetch is available in Node 18+, we use global.fetch
runBenchmark().catch(console.error);
