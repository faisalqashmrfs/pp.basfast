export interface Operation {
  id: number;
  imgarow: string;
  type: string;
  date: string;
  amount: number;
  color: string;
}

export interface Coin {
  id: number;
  coin_name: string;
  country_flag: string;
  code: string;
  symbol?: string;
}

export interface Wallet {
  id: number;
  amount: string;
  balance: number;
  max_amount: number;
  coin: Coin;
  operations?: Operation[];
}

export interface UserCoins {
  [key: string]: Coin;
}