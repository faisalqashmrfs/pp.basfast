// app/homepage/Components/Operations/Operations.tsx
"use client"
import { useState, useEffect } from 'react'
import './Operations.css'

interface Coin {
  id: number;
  coin_name: string;
  country_flag: string;
  percent: Array<{
    id: number;
    value: string;
    operation_type: string;
  }>;
}

interface Transaction {
  id: number;
  reciever_account: string;
  sender_name: string;
  reciever_name: string;
  amount: string;
  date: string;
  type: string;
  transaction_number: string;
  coin: Coin;
}

interface OperationItem {
  imgarow: string;
  type: string;
  operationType: 'استلام' | 'إرسال';
  date: string;
  amount: number;
  amountSign: string;
  color: string;
  transaction?: Transaction;
}

interface FilterOptions {
  date_from: string;
  date_to: string;
  coin_id: string;
  transaction_type: string;
  operation_type: string;
}

interface OperationsProps {
  userAccountNumber?: string;
  fixedCoinId?: number;
}

export default function Operations({ userAccountNumber, fixedCoinId }: OperationsProps) {
  const [operations, setOperations] = useState<OperationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [showDetailsPopup, setShowDetailsPopup] = useState(false);
  const [showFilterPopup, setShowFilterPopup] = useState(false);
  const [coins, setCoins] = useState<Coin[]>([]);

  const [filters, setFilters] = useState<FilterOptions>({
    date_from: '',
    date_to: '',
    coin_id: fixedCoinId ? fixedCoinId.toString() : '',
    transaction_type: '',
    operation_type: ''
  });

  // دالة لتنسيق الأرقام بإضافة فواصل كل ثلاثة أرقام
  const formatNumber = (num: number): string => {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  };

  // دالة لتحديد نوع العملية بناءً على reciever_account
  const determineOperationType = (transaction: Transaction): 'استلام' | 'إرسال' => {
    if (transaction.type === "استقبال رصيد" || transaction.type === "شحن رصيد") {
      return 'استلام';
    } else if (transaction.type === "تحويل رصيد") {
      return 'إرسال';
    }
    return 'إرسال'; // قيمة افتراضية
  };

  // دالة لجلب قائمة العملات من الكوكيز
  const fetchCoins = async () => {
    try {
      const cookies = document.cookie.split(';');
      const coinsCookie = cookies.find(cookie =>
        cookie.trim().startsWith('user_coins=')
      );

      if (coinsCookie) {
        const coinsJson = decodeURIComponent(coinsCookie.split('=')[1].trim());
        const parsedCoins = JSON.parse(coinsJson);
        setCoins(parsedCoins);
        return;
      }
    } catch (cookieError) {
      console.warn('⚠️ تعذر قراءة العملات من الكوكي:', cookieError);
    }
  };

  // دالة لجلب البيانات من API مع الفلاتر
  const fetchTransactions = async (filterParams?: FilterOptions) => {
    try {
      setLoading(true);
      setError(null);

      // بناء query parameters
      const params = new URLSearchParams();

      if (filterParams) {
        if (filterParams.date_from) params.append('date_from', filterParams.date_from);
        if (filterParams.date_to) params.append('date_to', filterParams.date_to);

        if (fixedCoinId) {
          params.append('coin_id', fixedCoinId.toString());
        } else if (filterParams.coin_id) {
          params.append('coin_id', filterParams.coin_id);
        }

        if (filterParams.transaction_type) params.append('transactions', filterParams.transaction_type);
      } else if (fixedCoinId) {
        params.append('coin_id', fixedCoinId.toString());
      }

      const url = `/api/external/transactions${params.toString() ? `?${params.toString()}` : ''}`;

      const response = await fetch(url, {
        credentials: 'include'
      });

      if (!response.ok) {
        throw new Error(`فشل جلب البيانات (${response.status})`);
      }

      const result = await response.json();

      // تحليل البيانات
      let transactions: Transaction[] = [];

      if (result.data?.transaction) {
        transactions = Array.isArray(result.data.transaction)
          ? result.data.transaction
          : [result.data.transaction];
      } else if (result.transactions) {
        transactions = result.transactions;
      } else if (result.data) {
        transactions = Array.isArray(result.data) ? result.data : [];
      }

      if (transactions.length === 0) {
        setOperations([]);
        return;
      }

      // تحويل البيانات إلى تنسيق العرض مع تحديد نوع العملية
      const formattedOperations: OperationItem[] = transactions.map((transaction: Transaction) => {
        const amount = parseFloat(transaction.amount);
        // تحديد نوع العملية باستخدام الدالة المساعدة
        const operationType = determineOperationType(transaction);

        let icon = "";
        if (operationType === 'استلام') {
          icon = "/Tabdown.svg"; 
        } else {
          icon = "/Tabup.svg";
        }

        let color = "";
        if (operationType === 'استلام') {
          color = "#4FA55C";
        } else {
          color = "#EB5757";
        }

        let displayAmount = amount;
        let amountSign = "";
        if (operationType === 'استلام') {
          amountSign = "+";
        } else {
          amountSign = "-";
        }

        return {
          imgarow: icon,
          type: transaction.type || 'تحويل',
          operationType: operationType,
          date: new Date(transaction.date).toLocaleDateString('en-US'),
          amount: displayAmount,
          color: color,
          amountSign: amountSign,
          transaction: transaction
        };
      });

      // تطبيق فلترة نوع العملية إذا كانت محددة
      let filteredOperations = formattedOperations;
      if (filterParams?.operation_type) {
        filteredOperations = formattedOperations.filter(op =>
          op.operationType === filterParams.operation_type
        );
      }

      setOperations(filteredOperations);

    } catch (err: any) {
      console.error('❌ خطأ في جلب العمليات:', err);
      setError('حدث خطأ في جلب البيانات');
      setOperations([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions(filters);

    if (!fixedCoinId) {
      fetchCoins();
    }
  }, []);

  // دالة لتطبيق الفلاتر
  const applyFilters = () => {
    fetchTransactions(filters);
    setShowFilterPopup(false);
  };

  // دالة لمسح الفلاتر
  const clearFilters = () => {
    const emptyFilters = {
      date_from: '',
      date_to: '',
      coin_id: fixedCoinId ? fixedCoinId.toString() : '',
      transaction_type: '',
      operation_type: ''
    };
    setFilters(emptyFilters);
    fetchTransactions(emptyFilters);
    setShowFilterPopup(false);
  };

  const handleTransactionClick = (operation: OperationItem) => {
    if (operation.transaction) {
      setSelectedTransaction(operation.transaction);
      setShowDetailsPopup(true);
    }
  };

  const handleFilterChange = (key: keyof FilterOptions, value: string) => {
    if (key === 'coin_id' && fixedCoinId) {
      return;
    }

    setFilters(prev => ({
      ...prev,
      [key]: value
    }));
  };

  // حساب الإحصائيات
  const calculateStats = () => {
    const received = operations
      .filter(op => op.operationType === 'استلام')
      .reduce((sum, op) => sum + op.amount, 0);

    const sent = operations
      .filter(op => op.operationType === 'إرسال')
      .reduce((sum, op) => sum + op.amount, 0);

    return { received, sent };
  };

  const stats = calculateStats();

  if (loading) {
    return (
      <div className='Operations'>
        <div className='Operationstitle'>
          <h2>العمليات</h2>
          <button onClick={() => setShowFilterPopup(true)}>عرض الكل/فلترة</button>
        </div>
        <div className='Operationsbox'>
          <div className='loading'>جاري تحميل البيانات...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className='Operations'>
        <div className='Operationstitle'>
          <h2>العمليات</h2>
          <button onClick={() => setShowFilterPopup(true)}>عرض الكل/فلترة</button>
        </div>
        <div className='Operationsbox'>
          <div className='error'>{error}</div>
        </div>
      </div>
    );
  }

  return (
    <div className='Operations' style={{ minHeight: `${showDetailsPopup ? "500px" : "0px"}` }}>
      <div className='Operationstitle'>
        <h2>العمليات</h2>
        <button onClick={() => setShowFilterPopup(true)}>عرض الكل/فلترة</button>
      </div>
      <div className='Operationsbox'>
        {operations.length > 0 ? (
          operations.map((op, index) => (
            <div
              className='Operation'
              onClick={() => handleTransactionClick(op)}
              key={index}
              style={{ borderRight: `3px solid ${op.color}` }}
            >
              <p style={{ color: op.color, fontWeight: 'bold' }}>
                {op.amountSign} {formatNumber(op.amount)}
                <span style={{ fontSize: '12px', marginRight: '5px' }}>
                  {/* ({op.operationType}) */}
                </span>
              </p>
              <div className='Operation-info'>
                <div>
                  <p className='type'>{op.type}</p>
                  <p className='date'>{op.date}</p>
                </div>
                <img src={op.imgarow} alt={op.operationType} />
              </div>
            </div>
          ))
        ) : (
          <div className='no-data'>
            {fixedCoinId
              ? `لا توجد عمليات للعملة المحددة`
              : `لا توجد عمليات حالياً`}
          </div>
        )}
      </div>

      {/* Popup لتفاصيل المعاملة */}
      {selectedTransaction && (
        <div
          className={showDetailsPopup ? "Operationsinfopopup" : "Operationsinfopopupoff"}
          onClick={() => setShowDetailsPopup(false)}
        >
          <div className='popup-content' onClick={(e) => e.stopPropagation()}>
            <span
              style={{ fontSize: "22px", cursor: "pointer", float: "left" }}
              onClick={() => setShowDetailsPopup(false)}
            >
              ×
            </span>
            <div className='Operationinformation'>
              <div className='coins'>
                <img
                  src={selectedTransaction.coin.country_flag}
                  alt={selectedTransaction.coin.coin_name}
                />
                <span>{selectedTransaction.coin.coin_name}</span>
              </div>

              <div className="detailse1">
                <span>{new Date(selectedTransaction.date).toLocaleDateString('en-US')}</span>
                <span>التاريخ</span>
              </div>

              <div className="detailse2">
                <span>#{selectedTransaction.transaction_number}</span>
                <span>الرقم المرجعي</span>
              </div>
              <div className="detailse3">
                <span>
                  <strong style={{
                    color: determineOperationType(selectedTransaction) === 'استلام' ? '#4FA55C' : '#EB5757'
                  }}>
                    {determineOperationType(selectedTransaction) === 'استلام' ? 'استلام' : 'إرسال'}
                  </strong>
                </span>
                <span>نوع العملية</span>
              </div>

              {selectedTransaction?.reciever_account && (<div className="detailse4">
                <span>{selectedTransaction?.reciever_account}</span>
                <span>الحساب المستلم</span>
              </div>)}

              {selectedTransaction?.reciever_account && (<div className="detailse5">
                <span>{selectedTransaction.reciever_name}</span>
                <span>اسم المستلم</span>
              </div>)}

              {selectedTransaction?.sender_name && (<div className="detailse4">
                <span>{selectedTransaction?.sender_name}</span>
                <span>اسم المرسل</span>
              </div>)}

              <div className="detailse4">
                <span>{formatNumber(parseFloat(selectedTransaction.amount))} {selectedTransaction.coin.coin_name}</span>
                <span>مبلغ العملية</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Popup للفلترة */}
      <div className={showFilterPopup ? "filter-popup active" : "filter-popup"} dir='rtl'>
        <div className="filter-popup-content">
          <div className="filter-header">
            <h3>فلترة العمليات</h3>
            <button
              className="close-btn"
              onClick={() => setShowFilterPopup(false)}
            >
              ×
            </button>
          </div>

          <div className="filter-body">
            <div className="filter-group">
              <label htmlFor="date_from">من تاريخ:</label>
              <input
                type="date"
                id="date_from"
                value={filters.date_from}
                onChange={(e) => handleFilterChange('date_from', e.target.value)}
              />
            </div>

            <div className="filter-group">
              <label htmlFor="date_to">إلى تاريخ:</label>
              <input
                type="date"
                id="date_to"
                value={filters.date_to}
                onChange={(e) => handleFilterChange('date_to', e.target.value)}
              />
            </div>

            {!fixedCoinId && <div className="filter-group">
              <label htmlFor="coin_id">العملة:</label>
              {fixedCoinId ? (
                <div className="fixed-coin-display">
                  <input
                    type="text"
                    id="coin_id"
                    value={`العملة محددة (رقم ${fixedCoinId})`}
                    disabled
                    className="disabled-input"
                  />
                  <small className="fixed-note">لا يمكن تغيير العملة في هذا العرض</small>
                </div>
              ) : (
                <select
                  id="coin_id"
                  value={filters.coin_id}
                  onChange={(e) => handleFilterChange('coin_id', e.target.value)}
                >
                  <option value="">كل العملات</option>
                  {coins.map(coin => (
                    <option key={coin.id} value={coin.id}>
                      {coin.coin_name}
                    </option>
                  ))}
                </select>
              )}
            </div>}

            {fixedCoinId && <div className="filter-group" style={{display : "none"}}>
              <label htmlFor="coin_id">العملة:</label>
              {fixedCoinId ? (
                <div className="fixed-coin-display">
                  <input
                    type="text"
                    id="coin_id"
                    value={`العملة محددة (رقم ${fixedCoinId})`}
                    disabled
                    className="disabled-input"
                  />
                  <small className="fixed-note">لا يمكن تغيير العملة في هذا العرض</small>
                </div>
              ) : (
                <select
                  id="coin_id"
                  value={filters.coin_id}
                  onChange={(e) => handleFilterChange('coin_id', e.target.value)}
                >
                  <option value="">كل العملات</option>
                  {coins.map(coin => (
                    <option key={coin.id} value={coin.id}>
                      {coin.coin_name}
                    </option>
                  ))}
                </select>
              )}
            </div>}

            <div className="filter-group">
              <label htmlFor="operation_type">نوع المعاملة:</label>
              <select
                id="operation_type"
                value={filters.operation_type}
                onChange={(e) => handleFilterChange('operation_type', e.target.value)}
              >
                <option value="">كل الأنواع</option>
                <option value="استلام">استلام</option>
                <option value="إرسال">إرسال</option>
              </select>
            </div>

            <div className="filter-group"  style={{display : "none"}}>
              <label htmlFor="transaction_type">نوع العملية:</label>
              <select
                id="transaction_type"
                value={filters.transaction_type}
                onChange={(e) => handleFilterChange('transaction_type', e.target.value)}
              >
                <option value="">كل الأنواع</option>
                <option value="تحويل رصيد">تحويل رصيد</option>
                <option value="سحب">سحب</option>
                <option value="إيداع">إيداع</option>
              </select>
            </div>
          </div>

          <div className="filter-footer">
            <button
              className="apply-btn"
              onClick={applyFilters}
            >
              تطبيق الفلترة
            </button>
            <button
              className="clear-btn"
              onClick={clearFilters}
            >
              مسح الكل
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}