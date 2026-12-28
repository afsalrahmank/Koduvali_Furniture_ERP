/**
 * Test suite for authentication API endpoints
 * Run with: npm test auth.test.ts
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || '';

/**
 * Test login endpoint to verify refresh token is returned
 */
async function testLoginEndpoint() {
  console.log('\n=== Testing Login Endpoint ===\n');
  
  try {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'accept': '*/*',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        username: 'test@example.com', // Replace with actual test credentials
        password: 'testpassword',
        storeCode: 'TC_STtestcode',
      }),
    });

    console.log('Status:', response.status);
    console.log('Status Text:', response.statusText);

    if (!response.ok) {
      const errorData = await response.json();
      console.error('❌ Login failed:', errorData);
      return;
    }

    const data = await response.json();
    console.log('\n✅ Login Response:');
    console.log(JSON.stringify(data, null, 2));

    // Check for required fields
    console.log('\n=== Field Validation ===');
    console.log('accessToken present:', !!data.accessToken);
    console.log('sessionId present:', !!data.sessionId);
    console.log('user present:', !!data.user);
    console.log('store present:', !!data.store);
    console.log('refreshToken present:', !!data.refreshToken);

    if (data.refreshToken) {
      console.log('\n✅ SUCCESS: Refresh token is returned by the API');
      return data;
    } else {
      console.log('\n⚠️  WARNING: Refresh token is NOT returned by the API');
      console.log('Available fields:', Object.keys(data));
      return data;
    }
  } catch (error) {
    console.error('\n❌ Error testing login endpoint:', error);
  }
}

/**
 * Test refresh endpoint with a refresh token
 */
async function testRefreshEndpoint(refreshToken: string) {
  console.log('\n=== Testing Refresh Endpoint ===\n');
  
  try {
    const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: {
        'accept': '*/*',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        refreshToken: refreshToken,
      }),
    });

    console.log('Status:', response.status);
    console.log('Status Text:', response.statusText);

    if (!response.ok) {
      const errorData = await response.json();
      console.error('❌ Refresh failed:', errorData);
      return;
    }

    const data = await response.json();
    console.log('\n✅ Refresh Response:');
    console.log(JSON.stringify(data, null, 2));

    // Check for new access token
    console.log('\n=== Field Validation ===');
    console.log('accessToken present:', !!data.accessToken);

    if (data.accessToken) {
      console.log('\n✅ SUCCESS: New access token received');
      return data;
    } else {
      console.log('\n❌ ERROR: No access token in refresh response');
      return data;
    }
  } catch (error) {
    console.error('\n❌ Error testing refresh endpoint:', error);
  }
}

/**
 * Main test runner
 */
async function runTests() {
  console.log('========================================');
  console.log('  Authentication API Test Suite');
  console.log('========================================');
  
  // Test login
  const loginData = await testLoginEndpoint();
  
  // If login succeeded and returned refresh token, test refresh
  if (loginData && loginData.refreshToken) {
    await testRefreshEndpoint(loginData.refreshToken);
  } else if (loginData && loginData.accessToken) {
    console.log('\n⚠️  Skipping refresh endpoint test - no refresh token available');
    console.log('Note: You may need to update your test credentials or check API documentation');
  }

  console.log('\n========================================');
  console.log('  Test Suite Complete');
  console.log('========================================\n');
}

// Run tests
runTests();

export { testLoginEndpoint, testRefreshEndpoint };
