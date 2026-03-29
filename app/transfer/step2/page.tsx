"use client";
import "../steps.css"
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { useTransfer } from "../store/store";
import toast from "react-hot-toast";
import { Toaster } from 'react-hot-toast';
import { formatNumber } from "@/app/utils/formatNumber";
import Link from "next/link";

export default function Step2() {
  const router = useRouter();
  const {
    currency,
    recipientAccount,
    recipientName,
    recipientPhoto,
    transferPercent, // 🔥 استخدام النسبة المحفوظة من الـ store
    setAmount
  } = useTransfer();

  // بيانات العملة للعرض
  const [currencyData, setCurrencyData] = useState({
    icon: "/Flag2.svg",
    name: currency
  });

  // لحفظ coin_id الفعلي
  const [coinId, setCoinId] = useState<number | null>(null);

  const [amountLocal, setAmountLocal] = useState("");
  const [displayAmount, setDisplayAmount] = useState(""); // القيمة المعروضة مع الفواصل
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);

  // 🔥 استخدام النسبة المحفوظة من الـ store
  const [transferRate, setTransferRate] = useState<string>(`${transferPercent || 0}%`);

  // دالة لتنسيق الرقم بفواصل كل 3 خانات
  const formatNumberWithCommas = (value: string): string => {
    if (!value) return '';
    
    // إزالة الفواصل الموجودة
    const withoutCommas = value.replace(/,/g, '');
    
    // تقسيم الرقم إلى جزء صحيح وجزء عشري
    const parts = withoutCommas.split('.');
    
    // تنسيق الجزء الصحيح بفواصل كل 3 أرقام
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    
    // إعادة تجميع الرقم مع الجزء العشري إذا وجد
    return parts.join('.');
  };

  // دالة لإزالة الفواصل من الرقم
  const removeCommas = (value: string): string => {
    return value.replace(/,/g, '');
  };

  // دالة للتحقق من صحة الرقم المدخل
  const isValidAmount = (value: string): boolean => {
    if (value === '' || value === '.') return true;
    return /^\d*\.?\d{0,2}$/.test(value);
  };

  // معالجة تغيير المبلغ
  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let rawValue = removeCommas(e.target.value);
    
    // التحقق من أن القيمة تحتوي فقط على أرقام ونقطة عشرية واحدة بحد أقصى منزلتين
    if (isValidAmount(rawValue)) {
      // تخزين القيمة الأصلية (بدون فواصل)
      setAmountLocal(rawValue);
      
      // تنسيق القيمة للعرض بفواصل
      if (rawValue !== '' && rawValue !== '.') {
        const formattedValue = formatNumberWithCommas(rawValue);
        setDisplayAmount(formattedValue);
      } else {
        setDisplayAmount(rawValue);
      }
    }
  };

  // معالجة فقدان التركيز
  const handleBlur = () => {
    if (amountLocal && parseFloat(amountLocal) > 0) {
      const numValue = parseFloat(amountLocal);
      // تنسيق القيمة بمنزلتين عشريتين
      const formattedNum = numValue.toFixed(2);
      setAmountLocal(formattedNum);
      setDisplayAmount(formatNumberWithCommas(formattedNum));
    }
  };

  // معالجة الضغط على المفاتيح
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // منع إدخال أحرف غير مسموح بها
    const allowedKeys = [
      'Backspace', 'Delete', 'Tab', 'Escape', 'Enter',
      'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
      'Home', 'End', 'Control', 'Alt', 'Meta'
    ];
    
    if (allowedKeys.includes(e.key)) {
      return; // السماح بمفاتيح التحكم
    }
    
    // منع إدخال أكثر من نقطة عشرية واحدة
    if (e.key === '.') {
      if (amountLocal.includes('.')) {
        e.preventDefault();
      }
      return;
    }
    
    // السماح فقط بالأرقام
    if (!/^\d$/.test(e.key)) {
      e.preventDefault();
    }
  };

  // معالجة اللصق
  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pastedText = e.clipboardData.getData('text');
    // السماح فقط بالأرقام والنقطة العشرية
    if (/^\d*\.?\d*$/.test(pastedText)) {
      const rawValue = pastedText;
      if (rawValue !== '' && rawValue !== '.') {
        setAmountLocal(rawValue);
        setDisplayAmount(formatNumberWithCommas(rawValue));
      }
    }
  };

  // 🔥 دالة لحساب المبلغ الإجمالي (بإضافة النسبة)
  const calculateAmountWithFees = (amount: string, rate: string): string => {
    try {
      const numericAmount = parseFloat(amount);
      const numericRate = parseFloat(rate.replace('%', ''));

      if (isNaN(numericAmount) || isNaN(numericRate) || numericRate <= 0) {
        return amount;
      }

      // حساب المبلغ الإجمالي (بإضافة النسبة)
      const feeAmount = (numericAmount * numericRate) / 100;
      const totalAmount = numericAmount + feeAmount;

      return totalAmount.toFixed(2);
    } catch (error) {
      console.error("❌ خطأ في حساب المبلغ الإجمالي:", error);
      return amount;
    }
  };

  // 🔥 دالة لحساب قيمة الرسوم فقط
  const calculateFeeAmount = (amount: string, rate: string): string => {
    try {
      const numericAmount = parseFloat(amount);
      const numericRate = parseFloat(rate.replace('%', ''));

      if (isNaN(numericAmount) || isNaN(numericRate) || numericRate <= 0) {
        return "0.00";
      }

      const feeAmount = (numericAmount * numericRate) / 100;
      return feeAmount.toFixed(2);
    } catch (error) {
      console.error("❌ خطأ في حساب قيمة الرسوم:", error);
      return "0.00";
    }
  };

  // تحميل بيانات العملة المختارة
  useEffect(() => {
    const loadCurrencyData = async () => {
      try {
        // جلب قائمة العملات من الكوكيز للعثور على بيانات العملة المحددة
        const cookies = document.cookie.split(';');
        const coinsCookie = cookies.find(cookie =>
          cookie.trim().startsWith('user_coins=')
        );

        if (coinsCookie) {
          const coinsJson = decodeURIComponent(coinsCookie.split('=')[1].trim());
          const parsedCoins = JSON.parse(coinsJson);

          // البحث عن العملة المختارة
          const selectedCoin = parsedCoins.find(coin =>
            coin.coin_code === currency || coin.coin_name === currency
          );

          if (selectedCoin) {
            setCurrencyData({
              icon: selectedCoin.country_flag || "/Flag2.svg",
              name: selectedCoin.coin_name
            });
            setCoinId(selectedCoin.id); // حفظ coin_id للإرسال

            console.log('✅ تم تحميل بيانات العملة:', {
              id: selectedCoin.id,
              code: selectedCoin.coin_code,
              name: selectedCoin.coin_name
            });
          }
        }
      } catch (error) {
        console.error("❌ خطأ في تحميل بيانات العملة:", error);
      }
    };

    if (currency) {
      loadCurrencyData();
    }
  }, [currency]);

  // 🔥 تحديث نسبة التحويل عند تغيير المبلغ
  useEffect(() => {
    if (transferPercent !== undefined && amountLocal && parseFloat(amountLocal) > 0) {
      setTransferRate(`${transferPercent}%`);
    }
  }, [amountLocal, transferPercent]);

  // دالة handleNext
  const handleNext = () => {
    if (!amountLocal || amountLocal.trim() === '') {
      toast.error("يرجى إدخال المبلغ");
      return;
    }

    const numericAmount = parseFloat(amountLocal);

    if (isNaN(numericAmount) || numericAmount <= 0) {
      toast.error("يرجى إدخال مبلغ صحيح أكبر من الصفر");
      return;
    }

    // التحقق من عدد المنازل العشرية
    const decimalPart = amountLocal.split('.')[1];
    if (decimalPart && decimalPart.length > 2) {
      toast.error("يرجى إدخال مبلغ بصيغة صحيحة (حد أقصى منزلتين عشريتين)");
      return;
    }

    // حفظ المبلغ المدخل (المبلغ الذي سيحصل عليه المستلم)
    setAmount(numericAmount);
    setShowConfirm(true);
  };

  // دالة إرسال التحويل
  const handleConfirm = async () => {
    setSubmitLoading(true);

    try {
      // التحقق من وجود جميع البيانات المطلوبة
      if (!coinId) {
        toast.error("لم يتم العثور على معرف العملة");
        throw new Error("❌ لم يتم العثور على معرف العملة");
      }

      if (!amountLocal || parseFloat(amountLocal) <= 0) {
        toast.error("يرجى إدخال مبلغ صحيح");
        throw new Error("❌ يرجى إدخال مبلغ صحيح");
      }

      if (!recipientAccount) {
        toast.error("لم يتم العثور على رقم الحساب");
        throw new Error("❌ لم يتم العثور على رقم الحساب");
      }

      const amountToSend = amountLocal.toString();

      console.log('📤 إرسال طلب التحويل:', {
        coin_id: coinId,
        amount: amountToSend,
        reciever_account: recipientAccount,
        type: "internal",
        note: `المستخدم أدخل ${amountLocal} للمستلم، النسبة ${transferRate}`
      });

      const loadingToast = toast.loading("جاري إرسال التحويل...");

      const response = await fetch("/api/transfer", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          coin_id: coinId,
          amount: amountToSend,
          reciever_account: recipientAccount,
          type: "internal"
        })
      });

      const responseText = await response.text();

      console.log('📨 استجابة التحويل:', {
        status: response.status,
        rawResponse: responseText
      });

      let data;
      try {
        data = JSON.parse(responseText);
      } catch (parseError) {
        console.error('❌ خطأ في تحليل استجابة التحويل:', parseError);
        toast.error("استجابة غير صالحة من الخادم");
        throw new Error("استجابة غير صالحة من الخادم");
      }

      if (!response.ok) {
        let errorMessage = 'فشل إرسال التحويل';
        if (data && data.message) errorMessage = data.message;
        else if (data && data.error) errorMessage = data.error;
        else if (response.status === 401) errorMessage = 'انتهت صلاحية الجلسة. يرجى تسجيل الدخول مرة أخرى';
        else if (response.status === 400) errorMessage = data.message || 'بيانات غير صحيحة';
        else if (response.status === 403) errorMessage = 'غير مصرح لك بإجراء هذه العملية';
        else if (response.status === 404) errorMessage = 'الخدمة غير متاحة حالياً';
        else if (response.status === 500) errorMessage = 'حدث خطأ في الخادم. يرجى المحاولة لاحقاً';

        toast.error(errorMessage);
        throw new Error(errorMessage);
      }

      if (data.success) {
        toast.dismiss(loadingToast);

        const totalAmount = calculateAmountWithFees(amountLocal, transferRate);
        const feeAmount = calculateFeeAmount(amountLocal, transferRate);

        toast.success(
          `تم تحويل المبلغ بنجاح! 
           المبلغ المستلم: ${amountLocal}
           قيمة الرسوم: ${feeAmount}
           المبلغ الإجمالي: ${totalAmount}
           ${data.transactionId ? `رقم المرجع: ${data.transactionId}` : ''}`,
          {
            duration: 2000,
            // style: { whiteSpace: 'pre-line' }
          }
        );

        setTimeout(() => {
          router.push("/transfer/success");
        }, 2500);

      } else {
        toast.error(data.message || 'فشل إرسال التحويل');
        throw new Error(data.message || 'فشل إرسال التحويل');
      }
    } catch (error: any) {
      console.error("❌ خطأ في إرسال التحويل:", error);
      setShowConfirm(false);
    } finally {
      setSubmitLoading(false);
    }
  };

  // إذا لم توجد بيانات كافية، عد لـ Step1
  useEffect(() => {
    if (!currency || !recipientAccount) {
      toast.error("بيانات غير مكتملة، يرجى البدء من جديد");
      router.push("/transfer/step1");
    }
  }, [currency, recipientAccount, router]);

  if (!currency || !recipientAccount) {
    return (
      <div className="box-of-app">
        <div className="step1" style={{ padding: 20, textAlign: "center" }}>
          <p>جاري التوجيه إلى صفحة اختيار العملة...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="box-of-app">
      <Toaster
        position="top-center"
        reverseOrder={false}
        toastOptions={{
          duration: 4000,
          style: {
            background: '#363636',
            color: '#fff',
            textAlign: 'right',
            fontFamily: 'inherit',
          },
        }}
      />
      <div className="step1" style={{ padding: 20 }}>
        {/* عرض معلومات المستلم من Step1 */}
        <div className="DataConferm">
          <img
            className="main-img"
            src={recipientPhoto}
            alt={recipientName}
            style={{ width: "250px", height: "250px", borderRadius: "30%" }}
            width="250px"
            height="250px"
            onError={(e) => {
              const target = e.currentTarget;
              target.src = "/default-avatar.png";
            }}
          />

          <div className="rowinfo">
            <span>{recipientName || "غير معروف"}</span>
            <span>اسم الحساب</span>
          </div>

          <div className="rowinfo">
            <span>{recipientAccount}</span>
            <span>رقم الحساب</span>
          </div>

          {/* عرض بيانات العملة */}
          <div className="rowinfocoin">
            <span>
              <img
                src={currencyData.icon}
                alt={currencyData.name}
                style={{ width: 30, height: 30, borderRadius: "50%" }}
                onError={(e) => {
                  const target = e.currentTarget;
                  target.src = "/Flag2.svg";
                }}
              />
            </span>
            <span>{currencyData.name}</span>
          </div>

          {/* 🔥 عرض نسبة التحويل */}
          {transferPercent > 0 && (
            <div className="rowinfo" style={{ marginTop: 10, color: "#007bff" }}>
            </div>
          )}
        </div>

        <h1>أدخل المبلغ الذي سيحصل عليه المستلم</h1>

        <div className="queshens">
          <input
            type="text"
            inputMode="numeric"
            value={displayAmount}
            onChange={handleAmountChange}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            style={{ padding: 8, textAlign: 'center' }}
            placeholder="0.00"
            min="0"
            disabled={loading}
            lang="ar"
            // dir="ltr"
            
          />
        </div>

        {/* 🔥 عرض ملخص سريع إذا كان هناك نسبة تحويل */}
        {amountLocal && parseFloat(amountLocal) > 0 && (
          <div style={{
            marginTop: 10,
            padding: 10,
            background: '#f8f9fa',
            borderRadius: 8,
            borderRight: '3px solid #007bff',
            textAlign: 'right'
          }}>
            <div style={{ fontSize: 14, color: '#666' }} dir="rtl">
              سيحصل المستلم على: <strong>{formatNumber(amountLocal)} {currencyData.name}</strong>
            </div>
            {transferPercent > 0 && (
              <>
                <div style={{ fontSize: 13, color: '#28a745', marginTop: 5 }}>
                  قيمة الرسوم ({transferPercent}%): {formatNumber(calculateFeeAmount(amountLocal, transferRate))} {currencyData.name}
                </div>
                <div style={{ fontSize: 13, color: '#dc3545', marginTop: 5 }}>
                  المبلغ الإجمالي المخصوم: {formatNumber(calculateAmountWithFees(amountLocal, transferRate))} {currencyData.name}
                </div>
              </>
            )}
          </div>
        )}

        <button
          onClick={handleNext}
          disabled={loading || !amountLocal}
          style={{
            padding: "10px 20px",
            opacity: (loading || !amountLocal) ? 0.7 : 1,
            cursor: (loading || !amountLocal) ? "not-allowed" : "pointer",
            width: "100%",
            marginTop: "20px"
          }}
          className="GeneralBoutonClass"
        >
          {loading ? "جاري التحميل..." : "متابعة"}
        </button>

        <button
          className="GeneralBoutonClass"
          style={{
            cursor: "pointer",
            width: "80%"
          }}
        >
          <Link href="/Home">العودة للرئيسية</Link>
        </button>

        {/* 🔥 POPUP التأكيد مع التعديلات الجديدة */}
        {showConfirm && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(0,0,0,0.5)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 1000,
            }}
            onClick={() => !submitLoading && setShowConfirm(false)}
          >
            <div
              style={{
                background: "white",
                padding: 20,
                borderRadius: 10,
                width: 400,
                textAlign: "center",
                direction: "rtl"
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <h3 style={{ color: "#333", marginBottom: 15 }}>تأكيد عملية التحويل</h3>

              <div style={{
                background: "#f8f9fa",
                padding: 15,
                borderRadius: 8,
                marginBottom: 15,
                textAlign: "right"
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                  <span style={{ color: "#666" }}>المستلم:</span>
                  <span style={{ fontWeight: "bold" }}>{recipientName}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                  <span style={{ color: "#666" }}>رقم الحساب:</span>
                  <span style={{ fontWeight: "bold" }}>{recipientAccount}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                  <span style={{ color: "#666" }}>العملة:</span>
                  <span style={{ fontWeight: "bold" }}>{currencyData.name}</span>
                </div>

                {/* المبلغ الذي سيحصل عليه المستلم */}
                <div style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginBottom: 8,
                  padding: "10px 0",
                  borderBottom: "1px solid #eee"
                }}>
                  <span style={{ color: "#666", fontSize: "16px" }}>المبلغ للمستلم:</span>
                  <span style={{
                    fontWeight: "bold",
                    color: "#28a745",
                    fontSize: "20px"
                  }}>
                    {formatNumberWithCommas(amountLocal)} {currencyData.name}
                  </span>
                </div>

                {/* نسبة التحويل */}
                <div style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginTop: 10,
                  marginBottom: 8
                }}>
                  <span style={{ color: "#666" }}>نسبة التحويل:</span>
                  <span style={{
                    fontWeight: "bold",
                    color: "#007bff",
                    fontSize: "16px"
                  }}>
                    {transferRate}
                  </span>
                </div>

                {/* قيمة الرسوم */}
                {transferPercent > 0 && parseFloat(amountLocal) > 0 && (
                  <div style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginBottom: 8
                  }}>
                    <span style={{ color: "#666" }}>قيمة الرسوم الاجمالية:</span>
                    <span style={{
                      fontWeight: "bold",
                      color: "#dc3545",
                      fontSize: "16px"
                    }}>
                      {formatNumberWithCommas(calculateFeeAmount(amountLocal, transferRate))} {currencyData.name}
                    </span>
                  </div>
                )}

                {/* المبلغ الإجمالي المخصوم من المرسل */}
                {transferPercent > 0 && parseFloat(amountLocal) > 0 && (
                  <div style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginTop: 10,
                    paddingTop: 10,
                    borderTop: "2px solid #ddd"
                  }}>
                    <span style={{ color: "#666", fontSize: "16px" }}>المبلغ الإجمالي المخصوم:</span>
                    <span style={{
                      fontWeight: "bold",
                      color: "#333",
                      fontSize: "18px"
                    }}>
                      {formatNumberWithCommas(calculateAmountWithFees(amountLocal, transferRate))} {currencyData.name}
                    </span>
                  </div>
                )}
              </div>

              <p style={{ color: "#666", marginBottom: 20, fontSize: "14px" }}>
                {transferPercent > 0 ?
                  `سيتم خصم المبلغ الإجمالي ${formatNumberWithCommas(calculateAmountWithFees(amountLocal, transferRate))} ${currencyData.name} من رصيدك` :
                  `سيتم خصم ${formatNumberWithCommas(amountLocal)} ${currencyData.name} من رصيدك`
                }
              </p>

              <div style={{ display: "flex", gap: 10 }}>
                <button
                  onClick={handleConfirm}
                  disabled={submitLoading}
                  style={{
                    flex: 1,
                    padding: "12px 0",
                    backgroundColor: "#28a745",
                    color: "white",
                    border: "none",
                    borderRadius: 5,
                    fontSize: "16px",
                    cursor: submitLoading ? "not-allowed" : "pointer",
                    opacity: submitLoading ? 0.7 : 1
                  }}
                >
                  {submitLoading ? (
                    <span style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <span style={{ marginLeft: 5 }}>⏳</span>
                      جاري الإرسال...
                    </span>
                  ) : "تأكيد الإرسال"}
                </button>

                <button
                  onClick={() => !submitLoading && setShowConfirm(false)}
                  disabled={submitLoading}
                  style={{
                    flex: 1,
                    padding: "12px 0",
                    backgroundColor: submitLoading ? "#6c757d" : "#dc3545",
                    color: "white",
                    border: "none",
                    borderRadius: 5,
                    fontSize: "16px",
                    cursor: submitLoading ? "not-allowed" : "pointer",
                    opacity: submitLoading ? 0.7 : 1
                  }}
                >
                  {submitLoading ? "جاري الإرسال..." : "إلغاء"}
                </button>
              </div>

              <p style={{
                fontSize: "12px",
                color: "#999",
                marginTop: 15,
                textAlign: "center"
              }}>
                ⚠️ بعد التأكيد لا يمكن التراجع عن العملية
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}