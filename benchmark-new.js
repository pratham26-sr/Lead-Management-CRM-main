async function benchmark() {
  try {
    console.log('Authenticating...');
    const loginRes = await fetch('http://localhost:3000/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'superadmin@crm.com',
        password: 'SuperAdmin@123'
      })
    });
    
    if (!loginRes.ok) throw new Error(`Login failed: ${loginRes.status}`);
    const loginData = await loginRes.json();
    const token = loginData.data.accessToken;

    console.log('Benchmarking /reports/dashboard-kpis (New Implementation)...');
    
    // Warmup
    await fetch('http://localhost:3000/api/v1/reports/dashboard-kpis', {
      headers: { Authorization: `Bearer ${token}` }
    });

    const start = process.hrtime();
    let requests = 0;
    const NUM_REQUESTS = 20;

    for (let i = 0; i < NUM_REQUESTS; i++) {
      const res = await fetch('http://localhost:3000/api/v1/reports/dashboard-kpis', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error(`Stats failed: ${res.status}`);
      await res.json();
      requests++;
    }

    const end = process.hrtime(start);
    const durationMs = (end[0] * 1000) + (end[1] / 1000000);
    const avgMs = durationMs / NUM_REQUESTS;

    console.log(`\n--- AFTER OPTIMIZATION ---`);
    console.log(`Endpoint: /api/v1/reports/dashboard-kpis`);
    console.log(`Total Requests: ${NUM_REQUESTS}`);
    console.log(`Total Time: ${durationMs.toFixed(2)}ms`);
    console.log(`Average Response Time: ${avgMs.toFixed(2)}ms`);

  } catch (err) {
    console.error('Benchmark failed:', err);
  }
}

benchmark();
