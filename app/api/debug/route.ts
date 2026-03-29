// app/api/debug/route.ts
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');
    
    if (action === 'test-notifications') {
      return await testNotificationsAPI(request);
    }
    
    if (action === 'check-cookies') {
      return await checkCookies(request);
    }
    
    if (action === 'test-mark-read') {
      const id = searchParams.get('id') || '471';
      return await testMarkAsRead(request, id);
    }
    
    // الرد الافتراضي
    return NextResponse.json({
      message: 'Debug API is working',
      available_actions: [
        '/api/debug?action=test-notifications',
        '/api/debug?action=check-cookies',
        '/api/debug?action=test-mark-read&id=471'
      ]
    });
    
  } catch (error: any) {
    return NextResponse.json({
      error: error.message,
      stack: error.stack
    }, { status: 500 });
  }
}

async function testNotificationsAPI(request: NextRequest) {
  const authToken = request.cookies.get('BFbf')?.value;
  
  if (!authToken) {
    return NextResponse.json({
      error: 'No auth token found in cookies',
      cookies: Array.from(request.cookies.getAll()).map(c => c.name)
    }, { status: 401 });
  }
  
  try {
    const response = await fetch('https://app.basfast.com/api/notifications?limit=1', {
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'Accept': 'application/json',
      },
    });
    
    const data = await response.json().catch(() => ({}));
    
    return NextResponse.json({
      external_api_status: response.status,
      external_api_ok: response.ok,
      token_exists: !!authToken,
      token_length: authToken.length,
      sample_data: data.data ? data.data.slice(0, 2) : data,
      full_response_keys: Object.keys(data)
    });
    
  } catch (error: any) {
    return NextResponse.json({
      error: error.message,
      token_exists: !!authToken
    }, { status: 500 });
  }
}

async function checkCookies(request: NextRequest) {
  const cookies = request.cookies.getAll();
  
  return NextResponse.json({
    total_cookies: cookies.length,
    cookies: cookies.map(cookie => ({
      name: cookie.name,
      value_length: cookie.value.length,
      value_preview: cookie.name === 'BFbf' 
        ? `${cookie.value.substring(0, 30)}...` 
        : cookie.value.substring(0, 50)
    })),
    has_auth_cookie: cookies.some(c => c.name === 'BFbf')
  });
}

async function testMarkAsRead(request: NextRequest, id: string) {
  const authToken = request.cookies.get('BFbf')?.value;
  
  if (!authToken) {
    return NextResponse.json({ error: 'No auth token' }, { status: 401 });
  }
  
  const testPaths = [
    `https://app.basfast.com/api/notifications/read/${id}`,
    `https://app.basfast.com/api/notifications/${id}/read`,
    `https://app.basfast.com/api/notifications/${id}`
  ];
  
  const results = [];
  
  for (const path of testPaths) {
    try {
      const response = await fetch(path, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Accept-Language' : 'ar'
        },
        body: JSON.stringify({})
      });
      
      results.push({
        path,
        status: response.status,
        statusText: response.statusText,
        ok: response.ok
      });
      
    } catch (error: any) {
      results.push({
        path,
        error: error.message,
        ok: false
      });
    }
  }
  
  return NextResponse.json({
    notification_id: id,
    token_exists: !!authToken,
    test_results: results,
    recommendation: results.find(r => r.ok) 
      ? `Use path: ${results.find(r => r.ok)!.path}`
      : 'All paths failed'
  });
}