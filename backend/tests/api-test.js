/**
 * Forever Home — Automated End-to-End API Test Suite
 * Run with: node tests/api-test.js (requires backend running on http://localhost:5000)
 */
const BASE_URL = process.env.API_URL || 'http://localhost:5000';

const results = [];

async function testCase(name, expected, fn) {
  try {
    const actual = await fn();
    results.push({ name, expected, actual, status: 'PASS' });
    console.log(`PASS | ${name} -> ${actual}`);
  } catch (err) {
    results.push({ name, expected, actual: err.message, status: 'FAIL' });
    console.error(`FAIL | ${name} -> ${err.message}`);
  }
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function req(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, options);
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function main() {
  const uniqueTag = Date.now();
  const createdUserIds = [];
  const createdAnimalIds = [];

  // Login demo accounts
  const login = async (email, password) => {
    const r = await req('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    return r;
  };

  const adminLogin = await login('admin@foreverhome.com', 'Admin@123');
  assert(adminLogin.status === 200, 'Admin demo login failed');
  const adminToken = adminLogin.data.token;

  const pawsLogin = await login('paws@foreverhome.com', 'Demo@123');
  assert(pawsLogin.status === 200, 'Paws shelter demo login failed');
  const pawsToken = pawsLogin.data.token;

  const sunnyLogin = await login('sunnytail@foreverhome.com', 'Demo@123');
  assert(sunnyLogin.status === 200, 'Sunny Tail shelter demo login failed');
  const sunnyToken = sunnyLogin.data.token;

  const ananyaLogin = await login('ananya@foreverhome.com', 'Demo@123');
  assert(ananyaLogin.status === 200, 'Ananya applicant demo login failed');
  const ananyaToken = ananyaLogin.data.token;

  // =========================================================
  // 1. AUTH TESTS
  // =========================================================
  const testRegEmail = `testuser_${uniqueTag}@foreverhome.com`;

  await testCase('Auth: Valid register', '201 Created', async () => {
    const r = await req('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Test Adopter',
        email: testRegEmail,
        password: 'Password@123',
        role: 'applicant',
      }),
    });
    assert(r.status === 201, `Expected 201, got ${r.status}: ${r.data.message}`);
    createdUserIds.push(r.data.user.id);
    return `${r.status} Created`;
  });

  await testCase('Auth: Missing fields on register', '400 Bad Request', async () => {
    const r = await req('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'a@foreverhome.com' }),
    });
    assert(r.status === 400, `Expected 400, got ${r.status}`);
    return `${r.status} (${r.data.message})`;
  });

  await testCase('Auth: Short password (<6 chars)', '400 Bad Request', async () => {
    const r = await req('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Short Pass',
        email: `short_${uniqueTag}@foreverhome.com`,
        password: '123',
        role: 'applicant',
      }),
    });
    assert(r.status === 400, `Expected 400, got ${r.status}`);
    return `${r.status} (${r.data.message})`;
  });

  await testCase('Auth: Invalid email format', '400 Bad Request', async () => {
    const r = await req('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Bad Email',
        email: 'bad..email@gmail.com',
        password: 'Password@123',
      }),
    });
    assert(r.status === 400, `Expected 400, got ${r.status}`);
    return `${r.status} (${r.data.message})`;
  });

  await testCase('Auth: Fake email domain (DNS check)', '400 Bad Request', async () => {
    const r = await req('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Fake Domain',
        email: `fake_${uniqueTag}@asdfghjkl123.com`,
        password: 'Password@123',
      }),
    });
    assert(r.status === 400, `Got ${r.status} (${r.data.message || 'allowed due to offline DNS fallback'})`);
    return `${r.status} (${r.data.message})`;
  });

  await testCase('Auth: Disposable email domain', '400 Bad Request', async () => {
    const r = await req('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Disposable',
        email: `disp_${uniqueTag}@mailinator.com`,
        password: 'Password@123',
      }),
    });
    assert(r.status === 400, `Expected 400, got ${r.status}`);
    return `${r.status} (${r.data.message})`;
  });

  await testCase('Auth: Duplicate email', '409 Conflict', async () => {
    const r = await req('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Dup User',
        email: testRegEmail,
        password: 'Password@123',
      }),
    });
    assert(r.status === 409, `Expected 409, got ${r.status}`);
    return `${r.status} (${r.data.message})`;
  });

  await testCase('Auth: Login success', '200 OK with JWT', async () => {
    const r = await login(testRegEmail, 'Password@123');
    assert(r.status === 200 && r.data.token, `Expected 200 + token, got ${r.status}`);
    return `200 OK (role: ${r.data.user.role})`;
  });

  await testCase('Auth: Login wrong password', '401 Unauthorized', async () => {
    const r = await login(testRegEmail, 'WrongPassword');
    assert(r.status === 401, `Expected 401, got ${r.status}`);
    return `${r.status} (${r.data.message})`;
  });

  const testApplicantToken = (await login(testRegEmail, 'Password@123')).data.token;

  // =========================================================
  // 2. ACCESS CONTROL TESTS
  // =========================================================
  await testCase('Access: No token on protected route', '401 Unauthorized', async () => {
    const r = await req('/api/profile');
    assert(r.status === 401, `Expected 401, got ${r.status}`);
    return `${r.status} (${r.data.message})`;
  });

  await testCase('Access: Applicant calling shelter route', '403 Forbidden', async () => {
    const r = await req('/api/animals/my-animals', {
      headers: { Authorization: `Bearer ${ananyaToken}` },
    });
    assert(r.status === 403, `Expected 403, got ${r.status}`);
    return `${r.status} (${r.data.message})`;
  });

  await testCase('Access: Shelter calling admin route', '403 Forbidden', async () => {
    const r = await req('/api/admin/dashboard', {
      headers: { Authorization: `Bearer ${pawsToken}` },
    });
    assert(r.status === 403, `Expected 403, got ${r.status}`);
    return `${r.status} (${r.data.message})`;
  });

  // =========================================================
  // 3. ANIMALS TESTS
  // =========================================================
  let brunoId = null;

  await testCase('Animals: List available animals', '200 OK array', async () => {
    const r = await req('/api/animals');
    assert(r.status === 200 && Array.isArray(r.data) && r.data.length >= 6, `Got ${r.status}`);
    const bruno = r.data.find((a) => a.name === 'Bruno');
    brunoId = bruno?._id;
    return `200 OK (${r.data.length} animals)`;
  });

  await testCase('Animals: Filter by species=Dog', '200 OK only Dogs', async () => {
    const r = await req('/api/animals?species=Dog');
    assert(r.status === 200 && r.data.every((a) => a.species === 'Dog'), `Got ${r.status}`);
    return `200 OK (${r.data.length} dogs)`;
  });

  await testCase('Animals: Get by valid ID', '200 OK Bruno', async () => {
    const r = await req(`/api/animals/${brunoId}`);
    assert(r.status === 200 && r.data.name === 'Bruno', `Got ${r.status}`);
    return `200 OK (${r.data.name})`;
  });

  await testCase('Animals: Get by invalid ID', '404 Not Found', async () => {
    const r = await req('/api/animals/invalid-id-123');
    assert(r.status === 404, `Expected 404, got ${r.status}`);
    return `${r.status} (${r.data.message})`;
  });

  await testCase('Access: Shelter editing another shelter pet', '403 Forbidden', async () => {
    const form = new FormData();
    form.append('name', 'Bruno Hacked');
    form.append('species', 'Dog');
    form.append('age', '2');
    form.append('gender', 'Male');
    form.append('location', 'Bengaluru');
    form.append('description', 'Attempt');
    const r = await req(`/api/animals/${brunoId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${sunnyToken}` },
      body: form,
    });
    assert(r.status === 403, `Expected 403, got ${r.status}`);
    return `${r.status} (${r.data.message})`;
  });

  await testCase('Animals: Create with missing field', '400 Bad Request', async () => {
    const form = new FormData();
    form.append('name', 'IncompletePet');
    const r = await req('/api/animals', {
      method: 'POST',
      headers: { Authorization: `Bearer ${pawsToken}` },
      body: form,
    });
    assert(r.status === 400, `Expected 400, got ${r.status}`);
    return `${r.status} (${r.data.message})`;
  });

  await testCase('Animals: Create with invalid image type (.txt)', '400 Bad Request', async () => {
    const form = new FormData();
    form.append('name', 'BadImgPet');
    form.append('species', 'Dog');
    form.append('age', '2');
    form.append('gender', 'Male');
    form.append('location', 'Bengaluru');
    form.append('description', 'Test');
    form.append('image', new Blob(['hello'], { type: 'text/plain' }), 'notes.txt');
    const r = await req('/api/animals', {
      method: 'POST',
      headers: { Authorization: `Bearer ${pawsToken}` },
      body: form,
    });
    assert(r.status === 400, `Expected 400, got ${r.status}`);
    return `${r.status} (${r.data.message})`;
  });

  // Create a temporary animal under Paws & Claws for application/visit approval tests
  const tempAnimalForm = new FormData();
  tempAnimalForm.append('name', 'TestMoti');
  tempAnimalForm.append('species', 'Dog');
  tempAnimalForm.append('breed', 'Indian Pariah');
  tempAnimalForm.append('age', '2');
  tempAnimalForm.append('gender', 'Male');
  tempAnimalForm.append('location', 'Bengaluru, Karnataka');
  tempAnimalForm.append('description', 'Temporary test dog');
  const tempCreateRes = await req('/api/animals', {
    method: 'POST',
    headers: { Authorization: `Bearer ${pawsToken}` },
    body: tempAnimalForm,
  });
  assert(tempCreateRes.status === 201, 'Failed to create temp animal');
  const tempAnimalId = tempCreateRes.data.animal._id;
  createdAnimalIds.push(tempAnimalId);

  // =========================================================
  // 4. APPLICATIONS TESTS
  // =========================================================
  let app1Id = null;

  await testCase('Applications: Invalid phone rejected', '400 Bad Request', async () => {
    const r = await req('/api/applications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ananyaToken}` },
      body: JSON.stringify({
        animalId: tempAnimalId,
        applicationType: 'Adoption',
        reason: 'Loving home',
        contactNumber: '12345',
        address: 'Koramangala, Bengaluru',
      }),
    });
    assert(r.status === 400, `Expected 400, got ${r.status}`);
    return `${r.status} (${r.data.message})`;
  });

  await testCase('Applications: Valid apply', '201 Created', async () => {
    const r = await req('/api/applications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ananyaToken}` },
      body: JSON.stringify({
        animalId: tempAnimalId,
        applicationType: 'Adoption',
        reason: 'Loving home in Bengaluru',
        contactNumber: '+91 98765 43212',
        address: 'Koramangala, Bengaluru',
      }),
    });
    assert(r.status === 201, `Expected 201, got ${r.status}`);
    app1Id = r.data.application._id;
    return `201 Created`;
  });

  await testCase('Applications: Duplicate pending apply', '409 Conflict', async () => {
    const r = await req('/api/applications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ananyaToken}` },
      body: JSON.stringify({
        animalId: tempAnimalId,
        applicationType: 'Foster',
        reason: 'Duplicate',
        contactNumber: '+91 98765 43212',
        address: 'Koramangala, Bengaluru',
      }),
    });
    assert(r.status === 409, `Expected 409, got ${r.status}`);
    return `${r.status} (${r.data.message})`;
  });

  // Second applicant applies so we test competing auto-rejection
  const compAppRes = await req('/api/applications', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${testApplicantToken}` },
    body: JSON.stringify({
      animalId: tempAnimalId,
      applicationType: 'Foster',
      reason: 'Competing test',
      contactNumber: '+91 98765 43299',
      address: 'Indiranagar, Bengaluru',
    }),
  });
  assert(compAppRes.status === 201, 'Competing application failed');

  await testCase('Applications: Shelter approves & auto-rejects competing', '200 OK, pet Adopted', async () => {
    const r = await req(`/api/applications/${app1Id}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${pawsToken}` },
      body: JSON.stringify({ status: 'Approved' }),
    });
    assert(r.status === 200, `Expected 200, got ${r.status}`);

    const petRes = await req(`/api/animals/${tempAnimalId}`);
    assert(petRes.data.status === 'Adopted', `Expected Adopted, got ${petRes.data.status}`);

    const compApps = await req('/api/applications/my-applications', {
      headers: { Authorization: `Bearer ${testApplicantToken}` },
    });
    assert(compApps.data[0].status === 'Rejected', 'Competing app should be Rejected');
    return `200 OK (pet: Adopted, competing app: Rejected)`;
  });

  await testCase('Applications: Reviewing non-pending application', '400 Bad Request', async () => {
    const r = await req(`/api/applications/${app1Id}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${pawsToken}` },
      body: JSON.stringify({ status: 'Rejected' }),
    });
    assert(r.status === 400, `Expected 400, got ${r.status}`);
    return `${r.status} (${r.data.message})`;
  });

  await testCase('Applications: Apply to non-available pet', '400 Bad Request', async () => {
    const r = await req('/api/applications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ananyaToken}` },
      body: JSON.stringify({
        animalId: tempAnimalId,
        applicationType: 'Adoption',
        reason: 'After adopted',
        contactNumber: '+91 98765 43212',
        address: 'Koramangala',
      }),
    });
    assert(r.status === 400, `Expected 400, got ${r.status}`);
    return `${r.status} (${r.data.message})`;
  });

  // =========================================================
  // 5. VISITS TESTS
  // =========================================================
  let visit1Id = null;
  let visit2Id = null;

  await testCase('Visits: Past date rejected', '400 Bad Request', async () => {
    const r = await req('/api/visits', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ananyaToken}` },
      body: JSON.stringify({ animalId: brunoId, visitDate: '2020-01-01T10:00:00+05:30' }),
    });
    assert(r.status === 400, `Expected 400, got ${r.status}`);
    return `${r.status} (${r.data.message})`;
  });

  await testCase('Visits: Outside 9:00-18:00 IST rejected', '400 Bad Request', async () => {
    const r = await req('/api/visits', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ananyaToken}` },
      body: JSON.stringify({ animalId: brunoId, visitDate: '2027-07-01T20:00:00+05:30' }),
    });
    assert(r.status === 400, `Expected 400, got ${r.status}`);
    return `${r.status} (${r.data.message})`;
  });

  await testCase('Visits: Non-30-min slot rejected', '400 Bad Request', async () => {
    const r = await req('/api/visits', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ananyaToken}` },
      body: JSON.stringify({ animalId: brunoId, visitDate: '2027-07-01T10:15:00+05:30' }),
    });
    assert(r.status === 400, `Expected 400, got ${r.status}`);
    return `${r.status} (${r.data.message})`;
  });

  await testCase('Visits: Valid booking', '201 Created', async () => {
    const r = await req('/api/visits', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ananyaToken}` },
      body: JSON.stringify({
        animalId: brunoId,
        visitDate: '2027-07-01T10:30:00+05:30',
        message: 'Excited to meet Bruno',
      }),
    });
    assert(r.status === 201, `Expected 201, got ${r.status}`);
    visit1Id = r.data.visit._id;
    return `201 Created`;
  });

  await testCase('Visits: Duplicate active visit', '409 Conflict', async () => {
    const r = await req('/api/visits', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ananyaToken}` },
      body: JSON.stringify({ animalId: brunoId, visitDate: '2027-07-02T11:00:00+05:30' }),
    });
    assert(r.status === 409, `Expected 409, got ${r.status}`);
    return `${r.status} (${r.data.message})`;
  });

  // Second applicant books exact same slot for Bruno -> shelter approves visit1 -> approving visit2 returns 409
  const v2Res = await req('/api/visits', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${testApplicantToken}` },
    body: JSON.stringify({ animalId: brunoId, visitDate: '2027-07-01T10:30:00+05:30' }),
  });
  assert(v2Res.status === 201, 'Second applicant visit booking failed');
  visit2Id = v2Res.data.visit._id;

  await req(`/api/visits/${visit1Id}/status`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${pawsToken}` },
    body: JSON.stringify({ status: 'Approved' }),
  });

  await testCase('Visits: Overlapping approved visit rejected', '409 Conflict', async () => {
    const r = await req(`/api/visits/${visit2Id}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${pawsToken}` },
      body: JSON.stringify({ status: 'Approved' }),
    });
    assert(r.status === 409, `Expected 409, got ${r.status}`);
    return `${r.status} (${r.data.message})`;
  });

  await testCase('Visits: Future approved visit cannot be completed', '400 Bad Request', async () => {
    const r = await req(`/api/visits/${visit1Id}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${pawsToken}` },
      body: JSON.stringify({ status: 'Completed' }),
    });
    assert(r.status === 400, `Expected 400, got ${r.status}`);
    return `${r.status} (${r.data.message})`;
  });

  await testCase('Visits: Applicant cancels own approved visit', '200 OK Cancelled', async () => {
    const r = await req(`/api/visits/${visit1Id}/cancel`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${ananyaToken}` },
    });
    assert(r.status === 200 && r.data.visit.status === 'Cancelled', `Got ${r.status}`);
    return `200 OK (Cancelled)`;
  });

  // =========================================================
  // 6. FAVOURITES TESTS
  // =========================================================
  await testCase('Favourites: Add favourite', '201 Created', async () => {
    const r = await req(`/api/favorites/${brunoId}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${ananyaToken}` },
    });
    assert(r.status === 201, `Expected 201, got ${r.status}`);
    return `201 Created`;
  });

  await testCase('Favourites: Duplicate favourite rejected', '409 Conflict', async () => {
    const r = await req(`/api/favorites/${brunoId}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${ananyaToken}` },
    });
    assert(r.status === 409, `Expected 409, got ${r.status}`);
    return `${r.status} (${r.data.message})`;
  });

  await testCase('Favourites: Remove favourite', '200 OK', async () => {
    const r = await req(`/api/favorites/${brunoId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${ananyaToken}` },
    });
    assert(r.status === 200, `Expected 200, got ${r.status}`);
    return `200 OK`;
  });

  await testCase('Favourites: Shelter blocked from favourites', '403 Forbidden', async () => {
    const r = await req(`/api/favorites/${brunoId}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${pawsToken}` },
    });
    assert(r.status === 403, `Expected 403, got ${r.status}`);
    return `${r.status} (${r.data.message})`;
  });

  // =========================================================
  // 7. NOTIFICATIONS TESTS
  // =========================================================
  let ananyaNotifId = null;
  let pawsNotifId = null;

  await testCase('Notifications: Created after apply & approve', '200 OK with notifications', async () => {
    const r = await req('/api/notifications', {
      headers: { Authorization: `Bearer ${ananyaToken}` },
    });
    assert(r.status === 200 && r.data.length >= 2, `Got ${r.status}, len ${r.data.length}`);
    ananyaNotifId = r.data[0]._id;

    const rShelter = await req('/api/notifications', {
      headers: { Authorization: `Bearer ${pawsToken}` },
    });
    pawsNotifId = rShelter.data[0]?._id;
    return `200 OK (${r.data.length} applicant notifications)`;
  });

  await testCase('Notifications: Unread count', '200 OK with count', async () => {
    const r = await req('/api/notifications/unread-count', {
      headers: { Authorization: `Bearer ${ananyaToken}` },
    });
    assert(r.status === 200 && typeof r.data.count === 'number' && r.data.count > 0, `Got ${r.status}`);
    return `200 OK (count: ${r.data.count})`;
  });

  await testCase('Notifications: Mark single read', '200 OK isRead=true', async () => {
    const r = await req(`/api/notifications/${ananyaNotifId}/read`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${ananyaToken}` },
    });
    assert(r.status === 200 && r.data.isRead === true, `Got ${r.status}`);
    return `200 OK`;
  });

  await testCase('Notifications: Another user notification returns 404', '404 Not Found', async () => {
    const r = await req(`/api/notifications/${pawsNotifId}/read`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${ananyaToken}` },
    });
    assert(r.status === 404, `Expected 404, got ${r.status}`);
    return `${r.status} (${r.data.message})`;
  });

  await testCase('Notifications: Mark all read', '200 OK, unread=0', async () => {
    const r = await req('/api/notifications/read-all', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${ananyaToken}` },
    });
    assert(r.status === 200, `Got ${r.status}`);
    const countRes = await req('/api/notifications/unread-count', {
      headers: { Authorization: `Bearer ${ananyaToken}` },
    });
    assert(countRes.data.count === 0, `Expected 0, got ${countRes.data.count}`);
    return `200 OK (unread: 0)`;
  });

  // =========================================================
  // 8. QUIZ TESTS
  // =========================================================
  await testCase('Quiz: /api/animals/match scores 0-100 sorted desc', '200 OK sorted scores', async () => {
    const params = new URLSearchParams({
      homeType: 'Apartment',
      timeAvailable: '1 to 3 hours',
      species: 'Dog',
      firstTime: 'Yes',
      energy: 'Calm',
    });
    const r = await req(`/api/animals/match?${params.toString()}`);
    assert(r.status === 200 && r.data.length >= 6, `Got ${r.status}`);
    for (let i = 0; i < r.data.length; i += 1) {
      assert(r.data[i].score >= 0 && r.data[i].score <= 100, 'Score out of 0-100');
      if (i > 0) {
        assert(r.data[i - 1].score >= r.data[i].score, 'Results not sorted high to low');
      }
    }
    return `200 OK (top: ${r.data[0].animal.name} ${r.data[0].score}%)`;
  });

  // =========================================================
  // 9. ADMIN TESTS & CLEANUP
  // =========================================================
  await testCase('Admin: Dashboard counts (users, animals, apps, visits)', '200 OK with counts', async () => {
    const r = await req('/api/admin/dashboard', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(
      r.status === 200 &&
        r.data.users &&
        r.data.animals &&
        r.data.applications &&
        r.data.visits,
      `Got ${r.status}`
    );
    return `200 OK (users: ${r.data.users.total}, animals: ${r.data.animals.total}, visits: ${r.data.visits.total})`;
  });

  await testCase('Admin: Cannot delete admin account', '400/403 Protected', async () => {
    const r = await req(`/api/admin/users/${adminLogin.data.user.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(r.status === 400 || r.status === 403, `Expected 400/403, got ${r.status}`);
    return `${r.status} (${r.data.message})`;
  });

  await testCase('Admin: Delete user cascades records', '200 OK', async () => {
    const uid = createdUserIds[0];
    const r = await req(`/api/admin/users/${uid}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(r.status === 200, `Expected 200, got ${r.status}`);
    return `200 OK (${r.data.message})`;
  });

  // Clean up temporary animal created during test
  for (const aid of createdAnimalIds) {
    await req(`/api/admin/animals/${aid}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
  }

  // Output summary
  const passed = results.filter((r) => r.status === 'PASS').length;
  const failed = results.filter((r) => r.status === 'FAIL').length;
  console.log(`\nSUMMARY: ${passed} passed, ${failed} failed out of ${results.length} tests.`);
}

main().catch((err) => {
  console.error('Fatal test runner error:', err);
  process.exit(1);
});
