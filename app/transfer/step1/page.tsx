// app/transfer/step1/page.tsx
"use client";
import "../steps.css";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { useTransfer } from "../store/store";
import Link from "next/link";
import dynamic from 'next/dynamic';

const QRScanner = dynamic(
  () => import('../Components/QRScanner'),
  { ssr: false }
);

interface Currency {
    id: number;
    code: string;
    name: string;
    icon: string;
    balance: string;
}

export default function Step1() {
    const router = useRouter();
    const {
        setCurrency,
        setRecipientAccount,
        setRecipientName,
        setRecipientPhoto,
        setTransferPercent, // ⬅️ إضافة دالة تعيين النسبة المئوية
    } = useTransfer();

    const [currencies, setCurrencies] = useState<Currency[]>([]);
    const [selectedCurrency, setSelectedCurrency] = useState<{ id: string | number, code: string }>({ id: "", code: "" });
    const [recipientAccount, setRecipientAccountLocal] = useState<string>("");
    const [loading, setLoading] = useState<boolean>(true);
    const [accountError, setAccountError] = useState<string>("");
    const [accountLoading, setAccountLoading] = useState<boolean>(false);
    
    const [isScannerOpen, setIsScannerOpen] = useState(false);

    // 1. جلب قائمة العملات من الكوكيز
    useEffect(() => {
        const loadCoinsFromCookie = () => {
            try {
                const cookies = document.cookie.split(';');
                const coinsCookie = cookies.find(cookie =>
                    cookie.trim().startsWith('user_coins=')
                );

                if (coinsCookie) {
                    const coinsJson = decodeURIComponent(coinsCookie.split('=')[1].trim());
                    const parsedCoins = JSON.parse(coinsJson);

                    const formattedCurrencies: Currency[] = parsedCoins.map((coin: any) => ({
                        id: coin.id,
                        code: coin.coin_code || coin.coin_name,
                        name: coin.coin_name,
                        icon: coin.country_flag || "/default-flag.svg",
                    }));

                    setCurrencies(formattedCurrencies);
                } else {
                    console.warn('⚠️ لم يتم العثور على العملات في الكوكيز');
                }
            } catch (error) {
                console.error('❌ خطأ في تحميل العملات من الكوكيز:', error);
                setAccountError("خطأ في تحميل قائمة العملات");
            } finally {
                setLoading(false);
            }
        };

        loadCoinsFromCookie();
    }, []);

    // 2. دالة للتحقق من صحة الحساب
    const validateAccount = async (coinId: string | number, accountNumber: string): Promise<boolean> => {
        try {
            setAccountLoading(true);
            setAccountError("");

            console.log(`🔍 التحقق من الحساب: ${accountNumber} للعملة ID: ${coinId}`);

            const response = await fetch(
                `/api/validate-account?account_number=${accountNumber}&coin_id=${coinId}`,
                {
                    method: 'GET',
                    credentials: 'include',
                }
            );

            const data = await response.json();
            console.log('📨 استجابة التحقق:', data);

            if (!response.ok || !data.success) {
                throw new Error(data.message || data.error || 'فشل التحقق من الحساب');
            }

            if (data.success && data.data) {
                const accountData = data.data;

                console.log('🔍 بيانات الحساب المستلمة:', accountData);

                // تخزين بيانات المستلم في الـstore
                setRecipientAccount(accountData.account || accountNumber);
                setRecipientName(accountData.full_name || "غير معروف");
                setRecipientPhoto(accountData.photo || "/default-avatar.png");
                
                // ⬅️ تخزين النسبة المئوية في الـstore
                if (accountData.percent !== undefined) {
                    setTransferPercent(accountData.percent);
                    console.log(`✅ تم حفظ النسبة المئوية: ${accountData.percent}%`);
                }

                console.log('✅ تم حفظ بيانات المستلم بنجاح');
                return true;
            } else {
                throw new Error('الحساب غير موجود');
            }
        } catch (error: any) {
            console.error('❌ خطأ في التحقق من الحساب:', error);
            setAccountError(error.message || 'حدث خطأ في التحقق من الحساب');
            return false;
        } finally {
            setAccountLoading(false);
        }
    };

    // 3. اختيار العملة
    const handleSelectCurrency = (currency: Currency) => {
        setSelectedCurrency({ id: currency.id, code: currency.code });
        setCurrency(currency.code);
        if (accountError) setAccountError("");
    };

    // 4. التالي - التحقق من الحساب قبل الانتقال
    const handleNext = async () => {
        if (!selectedCurrency.id) {
            setAccountError("يرجى اختيار العملة");
            return;
        }

        if (!recipientAccount.trim()) {
            setAccountError("يرجى إدخال رقم الحساب");
            return;
        }

        const isValid = await validateAccount(selectedCurrency.id, recipientAccount.trim());

        if (isValid) {
            router.push("/transfer/step2");
        }
    };

    const handleQRScanSuccess = (data: string) => {
        setRecipientAccountLocal(data);
        if (accountError) setAccountError("");
        setIsScannerOpen(false);
    };

    return (
        <div className="box-of-app">
            <div style={{ padding: 10 }} className="step1">
                <h1>اختيار العملة واسم المستلم</h1>

                {/* اختيار العملة */}
                <div className="queshens">
                    <div
                        style={{
                            marginTop: 20,
                            borderRadius: 10,
                            overflow: "hidden",
                        }}
                    >
                        {loading ? (
                            <div style={{ textAlign: "center", padding: "20px" }}>
                                جاري تحميل العملات...
                            </div>
                        ) : currencies.length > 0 ? (
                            currencies.map((currency, index) => {
                                const isActive = currency.id === selectedCurrency.id;

                                return (
                                    <div
                                        key={currency.id}
                                        onClick={() => handleSelectCurrency(currency)}
                                        style={{
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "space-between",
                                            padding: "15px 20px",
                                            margin: "10px 0",
                                            border: isActive ? "3px solid #007bff" : "3px solid transparent",
                                            background: index % 2 === 0 ? "#f3faff" : "#f3faff",
                                            cursor: "pointer",
                                            transition: "all 0.3s ease",
                                        }}
                                    >
                                        <div style={{ fontSize: 18, fontWeight: "700", marginRight: "50px", color: "#34435B" }}>
                                            {currency.name}
                                        </div>

                                        <img
                                            src={currency.icon}
                                            alt={currency.name}
                                            style={{ width: 40, height: 40, borderRadius: "50%" }}
                                            onError={(e) => {
                                                const target = e.currentTarget;
                                                target.src = "/default-flag.svg";
                                            }}
                                        />
                                    </div>
                                );
                            })
                        ) : (
                            <div style={{ textAlign: "center", padding: "20px", color: "#666" }}>
                                {loading ? 'جاري التحميل...' : 'لم يتم العثور على عملات متاحة'}
                            </div>
                        )}
                    </div>
                </div>
                {!selectedCurrency.id && (
                    <small style={{ color: "#666", display: "block", marginTop: "5px" }}>
                        يرجى اختيار العملة أولاً
                    </small>
                )}
                
                <div className="queshens">
                    <div style={{ display: "flex", gap: "10px", alignItems: "center" , flexDirection : "column"}}>
                        <input
                            type="text"
                            value={recipientAccount}
                            onChange={(e) => {
                                setRecipientAccountLocal(e.target.value);
                                if (accountError) setAccountError("");
                            }}
                            style={{ 
                                padding: 8, 
                                flex: 1,
                                border: "1px solid #ccc",
                                borderRadius: "5px"
                            }}
                            placeholder="أدخل رقم الحساب"
                            disabled={!selectedCurrency.id || loading}
                        />
                        
                        {selectedCurrency.id && (
                            <button
                                type="button"
                                onClick={() => setIsScannerOpen(true)}
                                style={{
                                    padding: "8px 15px",
                                    backgroundColor: "#03044b",
                                    color: "white",
                                    border: "none",
                                    borderRadius: "5px",
                                    cursor: "pointer",
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "5px",
                                    whiteSpace: "nowrap"
                                }}
                            >
                                مسح QR
                            </button>
                        )}
                    </div>
                </div>

                {accountError && (
                    <div style={{
                        marginTop: "15px",
                        padding: "10px",
                        backgroundColor: "#ffebee",
                        border: "1px solid #ffcdd2",
                        borderRadius: "5px",
                        color: "#c62828"
                    }}>
                        <strong>خطأ:</strong> {accountError}
                    </div>
                )}

                <br />

                <button
                    onClick={handleNext}
                    disabled={accountLoading || loading || !selectedCurrency.id || !recipientAccount.trim()}
                    style={{
                        padding: "10px 20px",
                        opacity: (accountLoading || loading || !selectedCurrency.id || !recipientAccount.trim()) ? 0.7 : 1,
                        cursor: (accountLoading || loading || !selectedCurrency.id || !recipientAccount.trim()) ? "not-allowed" : "pointer",
                        width: "100%"
                    }}
                    className="GeneralBoutonClass"
                >
                    {accountLoading ? (
                        <span style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
                            <span style={{ marginRight: 8 }}>⏳</span>
                            جاري التحقق من الحساب...
                        </span>
                    ) : (
                        "التالي"
                    )}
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
            </div>

            <QRScanner
                isOpen={isScannerOpen}
                onClose={() => setIsScannerOpen(false)}
                onScanSuccess={handleQRScanSuccess}
            />
        </div>
    );
}