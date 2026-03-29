import Link from 'next/link'
import './Acounts.css'
import { formatNumber } from '@/app/utils/formatNumber';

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

interface Wallet {
  id: number;
  amount: string;
  max_amount: number;
  coin: Coin;
  user?: any;
}

interface AcountsProps {
  accountData?: Wallet[];
  loading?: boolean;
}

export default function Acounts({ accountData, loading = false }: AcountsProps) {
  
  if (loading) {
    return (
      <div className="acounts-section">
        <h2>الحسابات</h2>
        <div className="loading-accounts">
          <div className="spinner-small"></div>
          <p>جاري تحميل بيانات الحسابات...</p>
        </div>
      </div>
    );
  }

  if (!accountData || accountData.length === 0) {
    return (
      <div className="acounts-section">
        <h2>الحسابات</h2>
        <div className="no-accounts">
          <p>لا توجد حسابات متاحة</p>
        </div>
      </div>
    );
  }

  const reversedAccounts = [...accountData].reverse();

  return (
    <div className="acounts-section">
      <h2>الحسابات</h2>
      <div className="scroll-controler">
        <div className="acounts-boxs">
          {reversedAccounts.map((item) => (
            <Link 
              href={`/Acounts/${item.coin.id}`} 
              className="acounts-box" 
              key={item.id}
            >
              <h3 className="account-amount">{formatNumber(item.amount)}</h3>
              <h3 className="account-currency">{item.coin.coin_name}</h3>
              <img 
                src={item.coin.country_flag} 
                alt={`علم ${item.coin.coin_name}`}
                className="account-flag"
              />
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}