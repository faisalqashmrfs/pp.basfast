// utils/notifications-api.ts - النسخة المصححة
export async function fetchAPI(endpoint: string, options: RequestInit = {}) {
  const defaultOptions: RequestInit = {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  };


  try {
    const response = await fetch(`/api${endpoint}`, {
      ...defaultOptions,
      ...options,
    });



    const responseText = await response.text();
    let data: any;

    try {
      data = responseText ? JSON.parse(responseText) : {};
    } catch (e) {
      console.error('❌ خطأ في تحليل JSON:', responseText.substring(0, 200));
      data = { message: responseText || 'خطأ في تحليل الاستجابة' };
    }

    if (!response.ok) {
      // تحسين رسالة الخطأ
      const errorMessage = data.message || data.error || `خطأ ${response.status} في الطلب`;
      console.error('❌ خطأ في الاستجابة:', errorMessage);
      throw new Error(errorMessage);
    }

    return data;

  } catch (error: any) {
    console.error('💥 خطأ في fetchAPI:', {
      endpoint,
      error: error.message,
      stack: error.stack
    });
    throw error;
  }
}

export const notificationsAPI = {
  getAll: (page = 1, limit = 20, filters: Record<string, string> = {}) => {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      ...filters
    });
    return fetchAPI(`/notifications?${params.toString()}`);
  },

  getOne: (id: string | number) => {

    return fetchAPI(`/notifications/${id}`);
  },

  // دالة واحدة مع معالجة أخطاء أفضل
  markAsRead: async (id: string | number) => {

    
    // تحقق من صحة الـ ID
    if (!id || (typeof id === 'number' && isNaN(id))) {
      throw new Error(`معرف غير صالح: ${id}`);
    }
    
    const idString = id.toString();
    
    // جرب أولاً مع body فارغ
    try {

      return await fetchAPI(`/notifications/${idString}`, { 
        method: 'PATCH',
        body: JSON.stringify({})
      });
    } catch (error: any) {
      
      // إذا فشلت، جرب مع body {read: true}
      return await fetchAPI(`/notifications/${idString}`, { 
        method: 'PATCH',
        body: JSON.stringify({ read: true })
      });
    }
  },

  markAllAsRead: () => 
    fetchAPI('/notifications/bulk', {
      method: 'POST',
      body: JSON.stringify({ action: 'mark_all_as_read' })
    }),

  getUnreadCount: () => fetchAPI('/notifications/unread-count'),

  delete: (id: string | number) => {
    const idString = id.toString();
    return fetchAPI(`/notifications/${idString}`, { method: 'DELETE' });
  },

  deleteAll: () => 
    fetchAPI('/notifications/bulk', {
      method: 'POST',
      body: JSON.stringify({ action: 'delete_all' })
    }),
};