import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const requestBody = await request.json(); // تغيير الاسم لتجنب التكرار
    const { token, title, message, icon, url } = requestBody; // استخدم message بدلاً من body

    if (!token) {
      return NextResponse.json(
        { success: false, error: 'FCM token is required' },
        { status: 400 }
      );
    }

    // إعداد payload لسطح المكتب
    const payload = {
      to: token,
      notification: {
        title: title || 'إشعار جديد',
        body: message || 'لديك إشعار جديد', // استخدم message هنا
        icon: icon || '/icon-192x192.png',
        click_action: url || '/'
      },
      data: {
        title: title || 'إشعار جديد',
        body: message || 'لديك إشعار جديد',
        icon: icon || '/icon-192x192.png',
        url: url || '/',
        requireInteraction: 'true',
        priority: 'high'
      },
      webpush: {
        headers: {
          Urgency: 'high'
        },
        notification: {
          requireInteraction: true,
          badge: '/icon-192x192.png',
          icon: icon || '/icon-192x192.png',
          actions: [
            {
              action: 'open',
              title: 'فتح التطبيق'
            }
          ]
        },
        fcm_options: {
          link: url || '/'
        }
      },
      android: {
        priority: 'high'
      },
      apns: {
        headers: {
          'apns-priority': '10'
        }
      }
    };

    console.log('📤 Sending desktop notification:', payload.notification?.title);

    // إرسال إلى FCM
    const response = await fetch('https://fcm.googleapis.com/fcm/send', {
      method: 'POST',
      headers: {
        'Authorization': `key=AIzaSyDqBVb6U54ok1gP9oR0hfkZWhygsbC28rg`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const result = await response.json();
    console.log('📨 FCM Response:', result);

    if (result.success === 1 || result.message_id) {
      return NextResponse.json({
        success: true,
        message: 'تم إرسال إشعار سطح المكتب',
        messageId: result.message_id,
        results: result.results
      });
    } else {
      return NextResponse.json({
        success: false,
        error: result.error || 'فشل في إرسال الإشعار',
        details: result
      }, { status: 500 });
    }

  } catch (error: any) {
    console.error('Error sending desktop notification:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}