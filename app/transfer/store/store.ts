// app/transfer/store/store.ts
import { create } from 'zustand';

interface TransferState {

    currency: string;
    setCurrency: (currency: string) => void;
    
    recipientAccount: string;
    recipientName: string;
    recipientPhoto: string;
    transferPercent: number; 
    
    setRecipientAccount: (account: string) => void;
    setRecipientName: (name: string) => void;
    setRecipientPhoto: (photo: string) => void;
    setTransferPercent: (percent: number) => void;
    
    amount: number;
    note: string;
    setAmount: (amount: number) => void;
    setNote: (note: string) => void;
    
    resetTransfer: () => void;
}

export const useTransfer = create<TransferState>((set) => ({
    // العملة
    currency: '',
    setCurrency: (currency) => set({ currency }),
    
    // المستلم
    recipientAccount: '',
    recipientName: '',
    recipientPhoto: '',
    transferPercent: 0.5, // ⬅️ قيمة افتراضية (من الـ API)
    
    setRecipientAccount: (recipientAccount) => set({ recipientAccount }),
    setRecipientName: (recipientName) => set({ recipientName }),
    setRecipientPhoto: (recipientPhoto) => set({ recipientPhoto }),
    setTransferPercent: (transferPercent) => set({ transferPercent }), // ⬅️
    
    amount: 0,
    note: '',
    setAmount: (amount) => set({ amount }),
    setNote: (note) => set({ note }),
    
    resetTransfer: () => set({
        currency: '',
        recipientAccount: '',
        recipientName: '',
        recipientPhoto: '',
        transferPercent: 0.5,
        amount: 0,
        note: '',
    }),
}));