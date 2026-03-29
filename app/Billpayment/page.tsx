"use client"

import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import toast, { Toaster } from 'react-hot-toast';
import './BillPaymentForm.css';

// أنواع البيانات
interface BillPaymentFormInput {
  coin_id: number;
  amount: string;
  reciever_account: string;
  invoice_type: 'electric' | 'water' | 'internet' | 'other';
  description?: string;
}

interface WalletCoin {
  id: number; // id المحفظة
  coin_id: number; // id العملة
  coin_name: string;
  amount: string;
  country_flag: string;
}

interface Coin {
  id: number; // id العملة
  coin_name: string;
  country_flag: string;
  percent: {
    id: number;
    value: string;
    operation_type: string;
  }[];
}

// أنواع الفواتير
const INVOICE_TYPES = [
  {
    value: 'electric',
    label: 'كهرباء',
    icon: '⚡',
    full_label: 'فاتورة كهرباء',
    description: 'دفع فواتير الكهرباء'
  },
  {
    value: 'water',
    label: 'ماء',
    icon: '💧',
    full_label: 'فاتورة ماء',
    description: 'دفع فواتير المياه'
  },
  {
    value: 'internet',
    label: 'إنترنت',
    icon: '🌐',
    full_label: 'فاتورة إنترنت',
    description: 'دفع فواتير الإنترنت'
  },
  {
    value: 'other',
    label: 'أخرى',
    icon: '📄',
    full_label: 'فواتير أخرى',
    description: 'دفع فواتير متنوعة'
  },
] as const;

// دالة لتنسيق الرقم بفواصل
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

// دالة التحقق من الصحة اليدوية
const validateForm = (data: BillPaymentFormInput): { isValid: boolean; errors: Record<string, string> } => {
  const errors: Record<string, string> = {};

  // التحقق من العملة
  if (!data.coin_id || data.coin_id <= 0) {
    errors.coin_id = 'يجب اختيار العملة';
  }

  // التحقق من المبلغ
  if (!data.amount || data.amount.trim() === '') {
    errors.amount = 'المبلغ مطلوب';
  } else {
    const amountStr = data.amount.trim();

    // التحقق من التنسيق (يسمح بأرقام ونقطة عشرية واحدة)
    if (!/^\d+(\.\d{1,2})?$/.test(amountStr)) {
      errors.amount = 'المبلغ يجب أن يكون رقمًا صحيحًا أو به منزلتين عشريتين';
    } else {
      const amountNum = parseFloat(amountStr);
      if (isNaN(amountNum)) {
        errors.amount = 'المبلغ غير صالح';
      } else if (amountNum <= 0) {
        errors.amount = 'المبلغ يجب أن يكون أكبر من صفر';
      } else if (amountNum < 0.01) {
        errors.amount = 'الحد الأدنى للدفع هو 0.01';
      }
    }
  }

  // التحقق من رقم حساب المستلم
  if (!data.reciever_account || data.reciever_account.trim() === '') {
    errors.reciever_account = 'رقم حساب المستلم مطلوب';
  } else if (data.reciever_account.length < 3) {
    errors.reciever_account = 'رقم الحساب قصير جداً (يجب أن يكون 3 أحرف على الأقل)';
  } else if (data.reciever_account.length > 50) {
    errors.reciever_account = 'رقم الحساب طويل جداً (يجب أن لا يتجاوز 50 حرف)';
  } else if (!/^[a-zA-Z0-9]+$/.test(data.reciever_account)) {
    errors.reciever_account = 'رقم الحساب يجب أن يحتوي على أحرف وأرقام فقط';
  }

  // التحقق من نوع الفاتورة
  if (!data.invoice_type) {
    errors.invoice_type = 'يجب اختيار نوع الفاتورة';
  } else if (!['electric', 'water', 'internet', 'other'].includes(data.invoice_type)) {
    errors.invoice_type = 'نوع الفاتورة غير صحيح';
  }

  // التحقق من الوصف
  if (data.description && data.description.length > 500) {
    errors.description = 'الوصف طويل جداً (يجب أن لا يتجاوز 500 حرف)';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
};

const BillPaymentForm: React.FC = () => {
  // States
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isFetchingRate, setIsFetchingRate] = useState<boolean>(false);
  const [wallets, setWallets] = useState<WalletCoin[]>([]);
  const [coins, setCoins] = useState<Coin[]>([]);
  const [selectedWallet, setSelectedWallet] = useState<WalletCoin | null>(null);
  const [selectedCoin, setSelectedCoin] = useState<Coin | null>(null);
  const [balance, setBalance] = useState<number>(0);
  const [serviceFee, setServiceFee] = useState<number>(0);
  const [totalAmount, setTotalAmount] = useState<number>(0);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isFormValid, setIsFormValid] = useState<boolean>(false);
  const [selectedWalletId, setSelectedWalletId] = useState<number | null>(null);
  const [currentFeeRate, setCurrentFeeRate] = useState<number>(1.0);
  const [rateSource, setRateSource] = useState<string>('');

  // React Hook Form
  const {
    register,
    handleSubmit,
    watch,
    reset,
    setValue,
    getValues,
    trigger,
  } = useForm<BillPaymentFormInput>({
    defaultValues: {
      coin_id: 0,
      amount: '',
      reciever_account: '',
      invoice_type: undefined,
      description: ''
    },
    mode: 'onChange'
  });

  // Watch form values
  const amountValue = watch('amount');
  const coinIdValue = watch('coin_id');
  const invoiceTypeValue = watch('invoice_type');
  const receiverAccountValue = watch('reciever_account');
  const descriptionValue = watch('description');

  // 🔥 دالة لجلب نسبة التحويل من API route (مع HTTPOnly cookie)
  const fetchTransferRate = async (coinId: number) => {
    if (!coinId || coinId <= 0) {
      console.warn('⚠️ لا يمكن جلب النسبة: coin_id غير صالح');
      return;
    }

    setIsFetchingRate(true);
    
    try {
      console.log(`🔍 جاري جلب نسبة التحويل للعملة ${coinId} من API route...`);
      
      // إرسال الطلب إلى API route الخاص بنا (التوكن سيتم إرساله تلقائياً مع الكوكي)
      const response = await fetch(`/api/percents/internal-transfer?coin_id=${coinId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        // مهم: نرسل credentials: 'include' لضمان إرسال الكوكيز
        credentials: 'include',
      });

      if (!response.ok) {
        // محاولة قراءة رسالة الخطأ من الاستجابة
        let errorMessage = `فشل في جلب النسبة: ${response.status}`;
        try {
          const errorData = await response.json();
          errorMessage = errorData.message || errorData.error || errorMessage;
        } catch (e) {
          // تجاهل خطأ قراءة JSON
        }
        throw new Error(errorMessage);
      }

      const result = await response.json();
      
      // التحقق من بنية الاستجابة
      if (result.data && typeof result.data.percent === 'number') {
        const rate = result.data.percent;
        setCurrentFeeRate(rate);
        setRateSource('API');
        // console.log(`✅ تم جلب النسبة بنجاح: ${rate}% من API`);
        
        // toast.success(
        //   <div dir="rtl">
        //     <strong>تم تحديث نسبة الرسوم</strong>
        //     <br />
        //     <small>نسبة رسوم الخدمة: {rate}%</small>
        //   </div>,
        //   {
        //     duration: 2000,
        //     position: 'top-center'
        //   }
        // );
      } else {
        // console.warn('⚠️ استجابة API غير متوقعة:', result);
        
        // استخدام النسبة الافتراضية
        setCurrentFeeRate(1.0);
        setRateSource('default');
        
        toast.error(
          <div dir="rtl">
            <strong>خطأ في بيانات النسبة</strong>
            <br />
            <small>تم استخدام النسبة الافتراضية 1%</small>
          </div>,
          {
            duration: 3000,
            position: 'top-center'
          }
        );
      }
    } catch (error: any) {
      console.error('❌ خطأ في جلب نسبة التحويل:', error);
      
      // استخدام النسبة الافتراضية في حالة الخطأ
      setCurrentFeeRate(1.0);
      setRateSource('default');
      
      toast.error(
        <div dir="rtl">
          <strong>فشل في جلب نسبة الرسوم</strong>
          <br />
          <small>{error.message || 'تم استخدام النسبة الافتراضية 1%'}</small>
        </div>,
        {
          duration: 4000,
          position: 'top-center'
        }
      );
    } finally {
      setIsFetchingRate(false);
    }
  };

  // دالة مساعدة لاستخراج coin_id من العملات
  const findCoinIdByName = (coinName: string, coinsList: Coin[]): number => {
    const coin = coinsList.find(c => c.coin_name === coinName);
    return coin ? coin.id : 0;
  };

  // تحميل المحافظ والعملات من الكوكيز عند التحميل
  useEffect(() => {
    const loadDataFromCookies = async () => {
      try {
        console.log('🔍 جاري تحميل البيانات من الكوكيز...');
        const cookies = document.cookie.split(';');

        // 1. أولاً تحميل العملات من user_coins
        let coinsData: Coin[] = [];
        const userCoinsCookie = cookies.find(cookie =>
          cookie.trim().startsWith('user_coins=')
        );

        if (userCoinsCookie) {
          try {
            const userCoinsJson = decodeURIComponent(userCoinsCookie.split('=')[1].trim());
            const userCoins = JSON.parse(userCoinsJson);

            if (userCoins && Array.isArray(userCoins) && userCoins.length > 0) {
              coinsData = userCoins.map((coin: any) => ({
                id: coin.id,
                coin_name: coin.coin_name,
                country_flag: coin.country_flag,
                percent: coin.percent || []
              }));

              setCoins(coinsData);
              console.log('🪙 العملات المحملة:', coinsData);
            } else {
              console.warn('⚠️ لم يتم العثور على عملات في user_coins');
            }
          } catch (coinsError) {
            console.error('❌ خطأ في تحليل user_coins:', coinsError);
          }
        } else {
          console.warn('⚠️ لا يوجد كوكي user_coins');
        }

        // 2. ثم تحميل المحافظ من user_profile
        const userProfileCookie = cookies.find(cookie =>
          cookie.trim().startsWith('user_profile=')
        );

        if (userProfileCookie) {
          try {
            const userProfileJson = decodeURIComponent(userProfileCookie.split('=')[1].trim());
            const userProfile = JSON.parse(userProfileJson);

            if (userProfile.wallets && Array.isArray(userProfile.wallets) && userProfile.wallets.length > 0) {
              // تحويل بيانات المحافظ
              const walletsData: WalletCoin[] = userProfile.wallets.map((wallet: any) => {
                // محاولة العثور على coin_id بطرق مختلفة
                let coinId = 0;

                // الطريقة 1: إذا كان wallet يحتوي على coin_id مباشرة
                if (wallet.coin_id) {
                  coinId = wallet.coin_id;
                }
                // الطريقة 2: إذا كان wallet يحتوي على كائن coin مع id
                else if (wallet.coin && wallet.coin.id) {
                  coinId = wallet.coin.id;
                }
                // الطريقة 3: البحث في قائمة العملات حسب الاسم
                else if (wallet.coin_name && coinsData.length > 0) {
                  coinId = findCoinIdByName(wallet.coin_name, coinsData);
                }
                // الطريقة 4: إذا كان هناك حقل آخر يحتوي على المعرف
                else if (wallet.id) {
                  coinId = wallet.id;
                }

                return {
                  id: wallet.id || 0,
                  coin_id: coinId,
                  coin_name: wallet.coin_name || wallet.coin?.coin_name || 'Unknown',
                  amount: wallet.amount || '0.00',
                  country_flag: wallet.country_flag || wallet.coin?.country_flag || ''
                };
              });

              setWallets(walletsData);
              console.log('💰 المحافظ المحملة بعد المعالجة:', walletsData);

              // تحديد المحفظة الأولى كافتراضية
              if (walletsData.length > 0 && walletsData[0].coin_id > 0) {
                const firstWallet = walletsData[0];
                setSelectedWallet(firstWallet);
                setSelectedWalletId(firstWallet.id);
                setValue('coin_id', firstWallet.coin_id, { shouldValidate: true });
                setBalance(parseFloat(firstWallet.amount));

                // البحث عن العملة المرتبطة
                const coin = coinsData.find(c => c.id === firstWallet.coin_id);
                if (coin) {
                  setSelectedCoin(coin);
                  // جلب النسبة من API route للعملة الأولى
                  await fetchTransferRate(firstWallet.coin_id);
                }

                console.log(`✅ تم تحديد المحفظة الأولى:`, {
                  name: firstWallet.coin_name,
                  walletId: firstWallet.id,
                  coinId: firstWallet.coin_id,
                  balance: firstWallet.amount
                });
              } else if (walletsData.length > 0) {
                console.warn('⚠️ المحفظة الأولى لديها coin_id = 0:', walletsData[0]);
                toast.error('خطأ في بيانات العملة، يرجى تحديث الصفحة', {
                  duration: 4000,
                  position: 'top-center'
                });
              }
            } else {
              console.warn('⚠️ لم يتم العثور على محافظ في بيانات المستخدم');
              toast.error('لم يتم العثور على محافظ متاحة', {
                duration: 4000,
                position: 'top-center'
              });
            }
          } catch (profileError) {
            console.error('❌ خطأ في تحليل user_profile:', profileError);
            toast.error('خطأ في تحميل بيانات المستخدم', {
              duration: 4000,
              position: 'top-center'
            });
          }
        } else {
          console.warn('⚠️ لا يوجد كوكي user_profile');
          toast.error('لم يتم العثور على بيانات المستخدم، يرجى تسجيل الدخول مرة أخرى', {
            duration: 5000,
            position: 'top-center'
          });
        }

      } catch (error) {
        console.error('❌ خطأ في تحميل البيانات من الكوكيز:', error);
        toast.error('خطأ في تحميل بيانات المحافظ والعملات', {
          duration: 4000,
          position: 'top-center'
        });
      }
    };

    loadDataFromCookies();
  }, [setValue]);

  // عند تغيير المحفظة
  useEffect(() => {
    if (selectedWallet && coins.length > 0) {
      const coin = coins.find(c => c.id === selectedWallet.coin_id);
      if (coin) {
        setSelectedCoin(coin);
        console.log(`🔗 العملة المرتبطة: ${coin.coin_name} - ID: ${coin.id}`);
      } else {
        console.warn(`⚠️ لم يتم العثور على عملة بـ ID: ${selectedWallet.coin_id}`);
      }
    }
  }, [selectedWallet, coins]);

  // حساب رسوم الخدمة والإجمالي
  useEffect(() => {
    if (amountValue && !isNaN(parseFloat(amountValue))) {
      const amount = parseFloat(amountValue);
      const feeRate = currentFeeRate;

      console.log(`💰 حساب الرسوم: المبلغ ${amount}, النسبة ${feeRate}% (المصدر: ${rateSource})`);

      // حساب رسوم الخدمة (النسبة المئوية مع حد أدنى 0.5)
      const feePercentage = feeRate / 100;
      const calculatedFee = amount * feePercentage;
      const fee = Math.max(calculatedFee, 0.5);

      const total = amount + fee;

      setServiceFee(fee);
      setTotalAmount(total);

    } else {
      setServiceFee(0);
      setTotalAmount(0);
    }
  }, [amountValue, currentFeeRate, rateSource]);

  // عند تغيير العملة
  const handleCoinChange = async (walletId: number) => {
    console.log(`🎯 handleCoinChange called with walletId: ${walletId}`);

    const wallet = wallets.find(w => w.id === walletId);
    if (wallet) {
      console.log(`📝 تم العثور على المحفظة:`, wallet);

      setSelectedWallet(wallet);
      setSelectedWalletId(walletId);
      setValue('coin_id', wallet.coin_id, { shouldValidate: true });
      setBalance(parseFloat(wallet.amount));

      // العثور على العملة المرتبطة
      const coin = coins.find(c => c.id === wallet.coin_id);
      if (coin) {
        setSelectedCoin(coin);
        
        // 🔥 جلب النسبة من API route للعملة المختارة (مع HTTPOnly cookie)
        await fetchTransferRate(wallet.coin_id);

        console.log(`✅ تم اختيار المحفظة: ${wallet.coin_name} - wallet.id: ${wallet.id} - coin_id: ${wallet.coin_id}`);
      } else {
        console.warn(`⚠️ لم يتم العثور على عملة مرتبطة بـ coin_id: ${wallet.coin_id}`);
        toast.error(`لم يتم العثور على بيانات العملة لـ ${wallet.coin_name}`, {
          duration: 3000,
          position: 'top-center'
        });
      }

      validateCurrentForm();
      trigger('coin_id');
    } else {
      console.error(`❌ لم يتم العثور على محفظة مع walletId: ${walletId}`);
      toast.error('خطأ في اختيار المحفظة', {
        duration: 3000,
        position: 'top-center'
      });
    }
  };

  // التحقق من صحة النموذج الحالي
  const validateCurrentForm = () => {
    const formData = getValues();
    console.log('📋 بيانات النموذج الحالية:', formData);
    const validation = validateForm(formData);
    setFormErrors(validation.errors);
    setIsFormValid(validation.isValid);
  };

  // دالة إعادة تحميل المحافظ
  const handleReloadWallets = async () => {
    try {
      const response = await fetch('/api/external/account', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        // إرسال الكوكيز مع الطلب
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('فشل في تحديث بيانات المحافظ');
      }

      const result = await response.json();

      if (result.success && result.data) {
        // إعادة تحميل الصفحة للحصول على أحدث البيانات من الكوكيز
        window.location.reload();
      }
    } catch (error: any) {
      console.error('❌ خطأ في تحديث المحافظ:', error);
      toast.error(error.message || 'خطأ في تحديث بيانات المحافظ', {
        duration: 4000,
        position: 'top-center'
      });
    }
  };

  // دالة إرسال الدفع
  const submitPayment = async (data: BillPaymentFormInput) => {
    console.log('🚀 بدء عملية الدفع...');
    console.log('📊 بيانات النموذج:', data);

    // التحقق من الصحة
    const validation = validateForm(data);
    setFormErrors(validation.errors);

    if (!validation.isValid) {
      console.error('❌ أخطاء في النموذج:', validation.errors);
      toast.error(
        <div dir="rtl">
          <strong>❌ يوجد أخطاء في النموذج</strong>
          <br />
          <small>يرجى تصحيح الأخطاء قبل المتابعة</small>
        </div>,
        {
          duration: 4000,
          position: 'top-center'
        }
      );
      return;
    }

    // تحذير إذا كان coin_id = 0
    if (data.coin_id === 0) {
      toast.error(
        <div dir="rtl">
          <strong>⚠️ تحذير</strong>
          <br />
          <small>معرف العملة غير صالح (0). قد يكون هناك خطأ في البيانات.</small>
        </div>,
        {
          duration: 5000,
          position: 'top-center'
        }
      );
      return;
    }

    // تحويل المبلغ والتأكد من أنه string
    const amountNum = parseFloat(data.amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      toast.error(
        <div dir="rtl">
          <strong>❌ المبلغ غير صالح</strong>
          <br />
          <small>يرجى إدخال مبلغ صحيح</small>
        </div>,
        {
          duration: 4000,
          position: 'top-center'
        }
      );
      return;
    }

    setIsLoading(true);

    const loadingToast = toast.loading(
      <div dir="rtl">
        <strong>جاري معالجة الدفع...</strong>
        <br />
        <small>يرجى الانتظار</small>
      </div>,
      {
        duration: 15000,
        position: 'top-center'
      }
    );

    try {
      // إعداد البيانات للإرسال
      const payload = {
        coin_id: data.coin_id,
        amount: data.amount,
        reciever_account: data.reciever_account,
        type: 'internal',
        invoice_type: data.invoice_type,
        description: data.description || `دفع فاتورة ${INVOICE_TYPES.find(t => t.value === data.invoice_type)?.full_label} - ${new Date().toLocaleDateString('ar-SA')}`
      };

      console.log('📤 جاري إرسال الدفع إلى /api/payment:', payload);

      const response = await fetch('/api/payment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
        // إرسال الكوكيز مع الطلب
        credentials: 'include',
      });

      const result = await response.json();

      toast.dismiss(loadingToast);

      if (!response.ok) {
        throw new Error(result.message || 'حدث خطأ في معالجة الدفع');
      }

      if (result.success) {
        toast.success(
          <div dir="rtl" className="toast-success">
            <strong>✅ تم الدفع بنجاح!</strong>
            <br />
            <small>رقم العملية: {result.transaction_id}</small>
            <br />
            <small>المبلغ: {data.amount} {selectedWallet?.coin_name}</small>
            <br />
            <small>المستلم: {data.reciever_account}</small>
            <br />
            <small>رسوم الخدمة: {currentFeeRate}%</small>
            <br />
            <small>سيتم التحويل إلى الصفحة الرئيسية خلال 3 ثوانٍ...</small>
          </div>,
          {
            duration: 3000,
            position: 'top-center'
          }
        );

        // إعادة تعيين النموذج
        reset({
          coin_id: selectedWallet?.coin_id || 0,
          amount: '',
          reciever_account: '',
          invoice_type: undefined,
          description: ''
        });
        setServiceFee(0);
        setTotalAmount(0);
        setFormErrors({});
        setIsFormValid(false);

        // الانتظار 3 ثوانٍ ثم التحويل إلى /Home
        setTimeout(() => {
          console.log('🏠 جاري التحويل إلى الصفحة الرئيسية /Home');
          window.location.href = '/Home';
        }, 3000);

      } else {
        throw new Error(result.message);
      }
    } catch (error: any) {
      toast.dismiss(loadingToast);

      toast.error(
        <div dir="rtl">
          <strong>❌ فشل في الدفع</strong>
          <br />
          <small>{error.message}</small>
        </div>,
        {
          duration: 8000,
          position: 'top-center'
        }
      );

      console.error('❌ خطأ في الدفع:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // إعادة تعيين النموذج
  const handleReset = () => {
    reset({
      coin_id: selectedWallet?.coin_id || 0,
      amount: '',
      reciever_account: '',
      invoice_type: undefined,
      description: ''
    });
    setServiceFee(0);
    setTotalAmount(0);
    setFormErrors({});
    setIsFormValid(false);

    toast(
      <div dir="rtl">
        <strong>تم إعادة تعيين الحقول</strong>
      </div>,
      {
        icon: '🔄',
        duration: 2000,
        position: 'top-center'
      }
    );
  };

  // التحقق من صحة النموذج عند تغيير الحقول
  useEffect(() => {
    validateCurrentForm();
  }, [amountValue, coinIdValue, invoiceTypeValue, receiverAccountValue, descriptionValue]);

  return (
    <div className="box-of-app">
      <Toaster
        toastOptions={{
          className: "toast",
          style: {
            direction: 'rtl',
            textAlign: 'right',
            fontFamily: 'inherit',
            borderRadius: '12px',
            padding: '16px'
          }
        }}
      />

      <div className="container">
        <div className="header" style={{ direction: "rtl" }}>
          <div>
            <h1 className="title">
              <span className="title-icon">💰</span>
              دفع الفواتير
            </h1>
          </div>
          <button
            onClick={() => window.location.href = '/Home'}
            className="home-button"
            title="العودة للصفحة الرئيسية"
            style={{ cursor: "pointer" }}
          >
            🏠  الرئيسية
          </button>
          <div className="header-buttons">
            <div className="secure-badge">
              <span className="secure-icon">🔒</span>
              آمن 100% | مشفر
            </div>
          </div>
        </div>

        {/* معلومات الرصيد */}
        {selectedWallet && (
          <div className="balance-info">
            <div className="balance-header">
              <img
                src={selectedCoin?.country_flag || selectedWallet.country_flag}
                alt={selectedWallet.coin_name}
                className="balance-flag"
                onError={(e) => {
                  e.currentTarget.src = '/default-flag.png';
                }}
              />
              <div className="balance-amount">
                <span className="balance-number">{balance.toFixed(2)}</span>
                <span className="balance-unit">{selectedWallet.coin_name}</span>
              </div>
            </div>
          </div>
        )}

        {/* النموذج */}
        <form onSubmit={handleSubmit(submitPayment)} className="form" dir="rtl">
          {/* اختيار العملة */}
          <div className="form-group">
            <div className="form-header">
              <label className="form-label required">
                اختر العملة للدفع
              </label>
              <button
                type="button"
                onClick={handleReloadWallets}
                className="refresh-wallets-button"
                title="تحديث قائمة العملات"
              >
                🔄
              </button>
            </div>
            {wallets.length === 0 ? (
              <div className="no-wallets-message">
                ⚠️ لم يتم العثور على محافظ متاحة
                <button onClick={handleReloadWallets} className="retry-button">
                  حاول مرة أخرى
                </button>
              </div>
            ) : (
              <div className="coins-grid">
                {wallets.map((wallet) => {
                  const isSelected = selectedWalletId === wallet.id;
                  const hasValidCoinId = wallet.coin_id > 0;

                  return (
                    <div
                      key={wallet.id}
                      className={`coin-card ${isSelected ? 'selected' : ''} ${!hasValidCoinId ? 'invalid' : ''}`}
                      onClick={() => handleCoinChange(wallet.id)}
                      title={!hasValidCoinId ? 'هذه المحفظة لا تحتوي على معرف عملة صالح' : ''}
                    >
                      <img
                        src={wallet.country_flag}
                        alt={wallet.coin_name}
                        className="coin-flag"
                        onError={(e) => {
                          e.currentTarget.src = '/default-flag.png';
                        }}
                      />
                      <div className="coin-info">
                        <span className="coin-name">{wallet.coin_name}</span>
                        <span className="coin-balance">{parseFloat(wallet.amount).toLocaleString()} {wallet.coin_name}</span>
                      </div>
                      {isSelected && (
                        <div className="coin-check">✓</div>
                      )}
                      {!hasValidCoinId && (
                        <div className="coin-warning">⚠️</div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
            <input
              type="hidden"
              {...register('coin_id', { valueAsNumber: true })}
            />
            {formErrors.coin_id && (
              <div className="error-message">
                <span className="error-icon">❌</span>
                {formErrors.coin_id}
              </div>
            )}
          </div>

          {/* نوع الفاتورة */}
          <div className="form-group">
            <label className="form-label">
              نوع الفاتورة <span style={{color : "red"}}>(مطلوب)</span>
            </label>
            <div className="invoice-types-grid">
              {INVOICE_TYPES.map((type) => (
                <label
                  key={type.value}
                  className={`invoice-type-card ${invoiceTypeValue === type.value ? 'selected' : ''}`}
                  title={type.description}
                >
                  <input
                    type="radio"
                    value={type.value}
                    {...register('invoice_type')}
                    className="invoice-type-input"
                  />
                  <div className="invoice-type-content">
                    <span className="invoice-icon">{type.icon}</span>
                    <span className="invoice-label">{type.label}</span>
                  </div>
                </label>
              ))}
            </div>
            {formErrors.invoice_type && (
              <div className="error-message">
                <span className="error-icon">❌</span>
                {formErrors.invoice_type}
              </div>
            )}
            {invoiceTypeValue && (
              <div className="invoice-type-info">
                <small>{INVOICE_TYPES.find(t => t.value === invoiceTypeValue)?.description}</small>
              </div>
            )}
          </div>

          {/* رقم حساب المستلم */}
          <div className="form-group">
            <label className="form-label">
              رقم حساب المزود <span style={{color : "red"}}>(مطلوب)</span>
            </label>
            <div className="input-with-icon">
              <input
                type="text"
                className={`form-input ${formErrors.reciever_account ? 'error' : ''}`}
                placeholder="أدخل رقم حساب مزود الخدمة"
                {...register('reciever_account')}
                disabled={isLoading}
                dir="rtl"
                onBlur={validateCurrentForm}
              />
              <span className="input-icon">👤</span>
            </div>
            {formErrors.reciever_account && (
              <div className="error-message">
                <span className="error-icon">❌</span>
                {formErrors.reciever_account}
              </div>
            )}
            <div className="input-hint">
              ⓘ رقم الحساب كما هو مذكور في الفاتورة (أحرف وأرقام فقط)
            </div>
          </div>

          {/* المبلغ */}
          <div className="form-group">
            <label className="form-label">
              المبلغ <span style={{color : "red"}}>(مطلوب)</span>
            </label>
            <div className="amount-input-container">
              <input
                type="text"
                inputMode="numeric"
                className={`form-input amount-input ${formErrors.amount ? 'error' : ''}`}
                placeholder="0.00"
                {...register('amount')}
                disabled={isLoading}
                dir="ltr"
                onChange={(e) => {
                  // الحصول على القيمة بدون فواصل
                  let rawValue = e.target.value.replace(/,/g, '');
                  
                  // التحقق من أن القيمة تحتوي فقط على أرقام ونقطة عشرية واحدة
                  if (rawValue === '' || /^\d*\.?\d{0,2}$/.test(rawValue)) {
                    // تنسيق القيمة بفواصل للعرض
                    if (rawValue !== '' && rawValue !== '.') {
                      const formattedValue = formatNumberWithCommas(rawValue);
                      e.target.value = formattedValue;
                    }
                    
                    // تخزين القيمة الأصلية (بدون فواصل) في react-hook-form
                    setValue('amount', rawValue, { shouldValidate: true });
                  } else {
                    // إذا كانت القيمة غير صالحة، نعيد القيمة السابقة
                    const currentRawValue = getValues('amount');
                    if (currentRawValue) {
                      e.target.value = formatNumberWithCommas(currentRawValue);
                    }
                  }
                }}
                onBlur={(e) => {
                  // تنسيق القيمة عند الخروج
                  let rawValue = removeCommas(e.target.value);
                  
                  if (rawValue && parseFloat(rawValue) > 0) {
                    const numValue = parseFloat(rawValue);
                    // تنسيق القيمة بمنزلتين عشريتين
                    const formattedNum = numValue.toFixed(2);
                    
                    // تخزين القيمة الأصلية في react-hook-form
                    setValue('amount', formattedNum, { shouldValidate: true });
                    
                    // عرض القيمة المنسقة بفواصل
                    e.target.value = formatNumberWithCommas(formattedNum);
                  } else if (rawValue === '') {
                    setValue('amount', '', { shouldValidate: true });
                  }
                  validateCurrentForm();
                }}
                onKeyDown={(e) => {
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
                    const currentValue = removeCommas(e.currentTarget.value);
                    if (currentValue.includes('.')) {
                      e.preventDefault();
                    }
                    return;
                  }
                  
                  // السماح فقط بالأرقام
                  if (!/^\d$/.test(e.key)) {
                    e.preventDefault();
                  }
                }}
                onPaste={(e) => {
                  // التحقق من المحتوى الملصق
                  e.preventDefault();
                  const pastedText = e.clipboardData.getData('text');
                  // السماح فقط بالأرقام والنقطة العشرية
                  if (/^\d*\.?\d*$/.test(pastedText)) {
                    const rawValue = pastedText;
                    if (rawValue !== '' && rawValue !== '.') {
                      // تنسيق القيمة الملصقة
                      e.currentTarget.value = formatNumberWithCommas(rawValue);
                      setValue('amount', rawValue, { shouldValidate: true });
                    }
                  }
                }}
              />
            </div>
            {formErrors.amount && (
              <div className="error-message">
                <span className="error-icon">❌</span>
                {formErrors.amount}
              </div>
            )}
            <div className="amount-hint">
              ⓘ الحد الأدنى للدفع: 0.01 {selectedWallet?.coin_name}
            </div>
          </div>

          {/* الوصف (اختياري) */}
          <div className="form-group">
            <label className="form-label">
              الوصف (اختياري)
            </label>
            <div className="textarea-container">
              <textarea
                className={`form-textarea ${formErrors.description ? 'error' : ''}`}
                placeholder="مثال: فاتورة كهرباء شهر يناير 2024 - رقم العداد: 123456"
                rows={2}
                {...register('description')}
                disabled={isLoading}
                maxLength={500}
                onBlur={validateCurrentForm}
              />
              <div className="textarea-counter">
                {(descriptionValue?.length || 0)}/500
              </div>
            </div>
            {formErrors.description && (
              <div className="error-message">
                <span className="error-icon">❌</span>
                {formErrors.description}
              </div>
            )}
          </div>

          {/* ملخص الدفع مع النسبة من API */}
          <div className="payment-summary">
            <h3 className="summary-title">
              <span className="summary-icon">📋</span>
              ملخص الدفع
              {isFetchingRate && <span className="rate-loading"> جاري تحديث النسبة...</span>}
            </h3>

            <div className="summary-grid">
              <div className="summary-row">
                <span>المبلغ الأساسي:</span>
                <span className="summary-value">
                  {amountValue ? formatNumberWithCommas(parseFloat(amountValue).toFixed(2)) : '0.00'} {selectedWallet?.coin_name || ''}
                </span>
              </div>
              <div className="summary-row">
                <span>
                  رسوم الخدمة ({currentFeeRate.toFixed(1)}%):
                  {rateSource === 'API' && (
                    <span className="rate-source-api" title="تم جلبها من الخادم">
                      
                    </span>
                  )}
                  {rateSource === 'default' && (
                    <span className="rate-source-default" title="نسبة افتراضية">
                      {' '}(افتراضي)
                    </span>
                  )}
                </span>
                <span className="summary-value fee">
                  {serviceFee.toFixed(2)} {selectedWallet?.coin_name || ''}
                </span>
                <div className="fee-info">
                  <small>
                    {currentFeeRate.toFixed(1)}% من المبلغ
                    <br />
                    حد أدنى 0.5 {selectedWallet?.coin_name || ''}
                  </small>
                </div>
              </div>
              <div className="summary-row total">
                <span>المبلغ الإجمالي:</span>
                <span className="summary-value total-amount">
                  {totalAmount.toFixed(2)} {selectedWallet?.coin_name || ''}
                </span>
              </div>
            </div>
          </div>

          {/* أزرار الإجراء */}
          <div className="action-buttons">
            <button
              type="button"
              className="cancel-button"
              onClick={handleReset}
              disabled={isLoading}
            >
              <span className="button-icon">🔄</span>
              إعادة تعيين
            </button>

            <button
              type="submit"
              className={`submit-button ${isLoading ? 'loading' : ''}`}
              disabled={isLoading || isFetchingRate || !isFormValid || (coinIdValue === 0)}
              title={coinIdValue === 0 ? 'معرف العملة غير صالح' : !isFormValid ? 'يرجى ملء جميع الحقول المطلوبة' : ''}
            >
              {isLoading ? (
                <>
                  <span className="spinner"></span>
                  جاري المعالجة...
                </>
              ) : (
                <>
                  <span className="button-icon">💳</span>
                  إتمام الدفع
                </>
              )}
            </button>
          </div>

          {/* ملاحظات مهمة */}
          <div className="important-notes">
            <h4 className="notes-title">📌 ملاحظات مهمة:</h4>
            <ul className="notes-list">
              <li>جميع المعاملات مشفرة وآمنة 100%</li>
              <li>
                رسوم الخدمة:
                <strong> {currentFeeRate.toFixed(1)}% </strong>
                من المبلغ مع حد أدنى 0.5 {selectedWallet?.coin_name || ''}
                {/* {rateSource === 'API' && (
                  <span className="rate-badge-api"> (محدثة من الخادم)</span>
                )} */}
                {rateSource === 'default' && (
                  <span className="rate-badge-default"> (نسبة افتراضية)</span>
                )}
              </li>
              <li>الحد الأدنى للدفع: 0.01 {selectedWallet?.coin_name || ''}</li>
              <li>يرجى التحقق من رقم حساب المستلم قبل الإرسال</li>
              {coinIdValue === 0 && (
                <li className="error-note">⚠️ <strong>تحذير:</strong> معرف العملة غير محدد، يرجى تحديث الصفحة</li>
              )}
            </ul>
          </div>
        </form>
      </div>
    </div>
  );
};

export default BillPaymentForm;