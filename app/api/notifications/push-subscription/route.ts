// app/api/notifications/push-subscription/route.ts
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { subscription } = body;

    if (!subscription) {
      return NextResponse.json(
        { success: false, error: 'Subscription is required' },
        { status: 400 }
      );
    }

    console.log('📝 Received push subscription:', subscription.endpoint);
    
    // هنا تقوم بحفظ الاشتراك في قاعدة البيانات
    // مثال:
    // await prisma.user.update({
    //   where: { id: userId },
    //   data: { 
    //     pushSubscription: JSON.stringify(subscription),
    //     pushEnabled: true 
    //   }
    // });

    return NextResponse.json({
      success: true,
      message: 'Push subscription saved successfully',
      endpoint: subscription.endpoint
    });

  } catch (error) {
    console.error('Error saving push subscription:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to save subscription' },
      { status: 500 }
    );
  }
}