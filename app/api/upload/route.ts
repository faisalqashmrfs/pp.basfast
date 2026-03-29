// app/api/upload/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { writeFile } from 'fs/promises';
import { join } from 'path';
import { v4 as uuidv4 } from 'uuid';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    
    if (!file) {
      return NextResponse.json(
        { status: false, message: 'لم يتم تقديم ملف' },
        { status: 400 }
      );
    }

    // التحقق من نوع الملف
    const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { 
          status: false, 
          message: 'نوع الملف غير مسموح به. المسموح: JPG, PNG, JPEG, PDF' 
        },
        { status: 400 }
      );
    }

    // التحقق من حجم الملف (5MB كحد أقصى)
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      return NextResponse.json(
        { 
          status: false, 
          message: 'حجم الملف كبير جداً. الحد الأقصى 5 ميجابايت' 
        },
        { status: 400 }
      );
    }

    // إنشاء اسم فريد للملف
    const fileExtension = file.name.split('.').pop();
    const fileName = `${uuidv4()}.${fileExtension}`;
    
    // في بيئة الإنتاج، سيتم رفع الملف إلى خدمة تخزين مثل AWS S3
    // ولكن للتنمية المحلية، سنخزن في مجلد public/uploads
    
    // تحويل الملف إلى buffer
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    
    // مسار حفظ الملف
    const uploadDir = join(process.cwd(), 'public', 'uploads');
    
    // التأكد من وجود المجلد
    const fs = await import('fs');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    
    const filePath = join(uploadDir, fileName);
    
    // حفظ الملف
    await writeFile(filePath, buffer);
    
    // إنشاء URL للملف
    const fileUrl = `/uploads/${fileName}`;
    
    return NextResponse.json({
      status: true,
      message: 'تم رفع الملف بنجاح',
      data: {
        file_name: fileName,
        original_name: file.name,
        file_size: file.size,
        file_type: file.type,
        url: fileUrl,
        file_id: uuidv4(),
        uploaded_at: new Date().toISOString(),
      }
    });

  } catch (error) {
    console.error('Error uploading file:', error);
    return NextResponse.json(
      { status: false, message: 'حدث خطأ أثناء رفع الملف' },
      { status: 500 }
    );
  }
}

// API لمسح الملفات
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const fileName = searchParams.get('file');
    
    if (!fileName) {
      return NextResponse.json(
        { status: false, message: 'اسم الملف مطلوب' },
        { status: 400 }
      );
    }
    
    const filePath = join(process.cwd(), 'public', 'uploads', fileName);
    
    // التحقق من وجود الملف
    const fs = await import('fs');
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    
    return NextResponse.json({
      status: true,
      message: 'تم حذف الملف بنجاح'
    });
    
  } catch (error) {
    console.error('Error deleting file:', error);
    return NextResponse.json(
      { status: false, message: 'حدث خطأ أثناء حذف الملف' },
      { status: 500 }
    );
  }
}

export const dynamic = 'force-dynamic'; // للـAPIs الديناميكية التي تستقبل ملفات
export const runtime = 'nodejs'; // لـAPIs التي تحتاج Node.js APIs