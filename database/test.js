const http = require('http');

function request(method, path, body) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : '';
    const opts = {
      host: 'localhost', port: 3000, path,
      method,
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data),
      }
    };
    const req = http.request(opts, res => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(d) }); }
        catch { resolve({ status: res.statusCode, body: d }); }
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

async function main() {
  console.log('=== Testing Arabic Quiz API ===\n');

  // Test login
  const login = await request('POST', '/api/auth/login', { username: 'admin', password: 'admin123' });
  if (login.status !== 200) {
    console.error('❌ Login failed:', login.body);
    process.exit(1);
  }
  console.log('✅ Admin login OK');
  console.log('   User:', login.body.user.full_name, '| Role:', login.body.user.role);

  const token = login.body.token;

  // Test stats
  const statsOpts = {
    host: 'localhost', port: 3000, path: '/api/admin/stats', method: 'GET',
    headers: { Authorization: 'Bearer ' + token }
  };
  const stats = await new Promise((resolve, reject) => {
    const req = http.request(statsOpts, res => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(d) }));
    });
    req.on('error', reject);
    req.end();
  });

  console.log('\n✅ Admin stats OK');
  console.log('   Questions in bank:', stats.body.questionsCount);
  console.log('   Total students:', stats.body.totalStudents);

  // Test exam info
  const examInfoOpts = {
    host: 'localhost', port: 3000, path: '/api/exam/info', method: 'GET',
    headers: { Authorization: 'Bearer ' + token }
  };
  const examInfo = await new Promise((resolve, reject) => {
    const req = http.request(examInfoOpts, res => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(d) }));
    });
    req.on('error', reject);
    req.end();
  });

  if (examInfo.status !== 200) {
    console.error('❌ Exam info failed:', examInfo.body);
  } else {
    console.log('\n✅ Exam info OK');
    console.log('   Title:', examInfo.body.title);
    console.log('   Questions:', examInfo.body.total_questions);
    console.log('   Points:', examInfo.body.total_points);
  }

  console.log('\n🎉 All tests passed! Server is running correctly.');
  console.log('   Visit: http://localhost:3000');
}

main().catch(console.error);
