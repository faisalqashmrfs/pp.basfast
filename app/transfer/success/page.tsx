"use client";
import "../steps.css"
import Link from "next/link";
import { useTransfer } from "../store/store";
import { useState, useEffect } from "react";
import toast from "react-hot-toast";

export default function SuccessPage() {
  const { currency, recipientAccount, recipientName, recipientPhoto, amount } = useTransfer();
  
  const [transactionData, setTransactionData] = useState({
    date: new Date().toLocaleDateString('ar-SY'),
    referenceNumber: "",
    currencyIcon: "/Flag2.svg",
    currencyName: currency
  });

  // تحميل بيانات العملة وبيانات المعاملة
  useEffect(() => {
    const loadData = async () => {
      try {
        // 1. تحميل بيانات العملة من الكوكيز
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
            setTransactionData(prev => ({
              ...prev,
              currencyIcon: selectedCoin.country_flag || "/Flag2.svg",
              currencyName: selectedCoin.coin_name || currency
            }));
          }
        }

        // 2. محاولة الحصول على رقم المرجع من localStorage أو sessionStorage
        const storedTransactionId = localStorage.getItem('lastTransactionId') || 
                                   sessionStorage.getItem('lastTransactionId');
        
        if (storedTransactionId) {
          setTransactionData(prev => ({
            ...prev,
            referenceNumber: `#${storedTransactionId}`
          }));
        } else {
          // إذا لم يكن هناك رقم مرجعي مخزن، إنشاء واحد عشوائي
          const randomRef = `#${Date.now().toString().slice(-10)}`;
          setTransactionData(prev => ({
            ...prev,
            referenceNumber: randomRef
          }));
        }

        // 3. التحقق من وجود بيانات كافية
        if (!currency || !recipientAccount) {
          toast.error("بيانات غير مكتملة");
          return;
        }

        console.log('✅ بيانات صفحة النجاح:', {
          currency,
          recipientAccount,
          recipientName,
          amount,
          transactionData
        });

      } catch (error) {
        console.error("❌ خطأ في تحميل بيانات صفحة النجاح:", error);
        toast.error("حدث خطأ في تحميل البيانات");
      }
    };

    loadData();
  }, [currency, recipientAccount, recipientName, amount]);

  // إذا لم توجد بيانات كافية، عرض رسالة
  if (!currency || !recipientAccount) {
    return (
      <div className="box-of-app">
        <div className="step1" style={{ padding: 20, textAlign: "center" }}>
          <img
            className="main-img"
            src="/warning.png"
            alt="تحذير"
            style={{ width: 100, height: 100, margin: "0 auto 20px" }}
          />
          <h3 style={{ color: "#666", marginBottom: 15 }}>بيانات غير مكتملة</h3>
          <p style={{ color: "#999", marginBottom: 20 }}>
            لم يتم العثور على بيانات كافية لعرض ملخص العملية.
          </p>
          <Link 
            href="/transfer/step1" 
            style={{ 
              padding: "10px 20px", 
              display: "inline-block",
              marginTop: "10px"
            }}
            className="GeneralBoutonClass"
          >
            البدء من جديد
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="box-of-app">
      <div className="step1" style={{ padding: 20 }}>
        <div className="DataConferm">
          {/* صورة تأكيد النجاح */}
          <img
            className="main-img"
            src="/done.png"
            alt="تم بنجاح"
            style={{ width: 120, height: 120, margin: "0 auto 20px" }}
          />

          {/* صورة المستلم */}
          {recipientPhoto && recipientPhoto !== "/default-avatar.png" && (
            <div style={{ textAlign: "center", marginBottom: 20 }}>
              <img
                src={recipientPhoto}
                alt={recipientName}
                style={{ 
                  width: 80, 
                  height: 80, 
                  borderRadius: "50%",
                  border: "3px solid #28a745"
                }}
                onError={(e) => {
                  const target = e.currentTarget;
                  target.style.display = 'none';
                }}
              />
              <p style={{ marginTop: 10, color: "#666", fontSize: "14px" }}>
                المستلم
              </p>
            </div>
          )}

          {/* معلومات العملة والمبلغ */}
          <div className="rowinfocoin" style={{ 
            backgroundColor: "#f8f9fa", 
            padding: "15px",
            borderRadius: "10px",
            marginBottom: "15px"
          }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ fontSize: 24, fontWeight: "bold", color: "#28a745" }}>
                {amount ? `${amount.toFixed(2)}` : "0.00"}
              </span>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <img 
                  src={transactionData.currencyIcon} 
                  alt={transactionData.currencyName}
                  style={{ width: 30, height: 30, borderRadius: "50%" }}
                  onError={(e) => {
                    const target = e.currentTarget;
                    target.src = "/Flag2.svg";
                  }}
                />
                <span style={{ fontWeight: "bold" }}>{transactionData.currencyName}</span>
              </div>
            </div>
            <div style={{ 
              textAlign: "center", 
              marginTop: "10px", 
              color: "#666",
              fontSize: "14px"
            }}>
              المبلغ المحول
            </div>
          </div>

          {/* تفاصيل المعاملة */}
          <div className="rowinfo">
            <span>{transactionData.date}</span>
            <span>التاريخ</span>
          </div>
          
          <div className="rowinfo" style={{borderBottom : "1px dashed gray"}}>
            <span>{transactionData.referenceNumber}</span>
            <span>الرقم المرجعي</span>
          </div>
          
          <div className="rowinfo">
            <span>{recipientName || "غير معروف"}</span>
            <span>اسم الحساب</span>
          </div>
          
          <div className="rowinfo">
            <span>{recipientAccount}</span>
            <span>رقم الحساب</span>
          </div>

          {/* معلومات إضافية */}
          <div className="rowinfo" style={{ 
            backgroundColor: "#e8f5e8", 
            padding: "10px",
            borderRadius: "8px",
            marginTop: "15px"
          }}>
            <div style={{ textAlign: "center", width: "100%" }}>
              <span style={{ color: "#28a745", fontWeight: "bold" }}>
                ✅ تم إرسال التحويل بنجاح
              </span>
              <p style={{ 
                fontSize: "12px", 
                color: "#666", 
                marginTop: "5px",
                textAlign: "center"
              }}>
                سيصل المبلغ إلى حساب المستلم خلال دقائق
              </p>
            </div>
          </div>

          {/* أزرار التنقل */}
          <div style={{ 
            display: "flex", 
            gap: "10px", 
            marginTop: "30px",
            flexDirection: "column"
          }}>
            <Link 
              href="/Home" 
              style={{ 
                padding: "12px 20px",
                textAlign: "center"
              }}
              className="GeneralBoutonClass"
            >
              العودة للرئيسية
            </Link>
            
            <Link 
              href="/transfer/step1" 
              style={{ 
                padding: "12px 20px",
                textAlign: "center",
                backgroundColor: "#f8f9fa",
                color: "#333",
                border: "1px solid #ddd",
                borderRadius: "5px",
                textDecoration: "none",
                display: "block",
                transition: "all 0.3s"
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = "#e9ecef";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = "#f8f9fa";
              }}
            >
              تحويل جديد
            </Link>
          </div>

          {/* نص توجيهي */}
          <div style={{ 
            marginTop: "20px", 
            padding: "15px", 
            backgroundColor: "#f0f8ff",
            borderRadius: "8px",
            textAlign: "center"
          }}>
            <p style={{ 
              fontSize: "12px", 
              color: "#666",
              margin: 0
            }}>
              💡 يمكنك تتبع حالة التحويل في قسم "العمليات" في حسابك
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}