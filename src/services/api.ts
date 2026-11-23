import axios from 'axios';
import type {InboundReceiptDetail, InboundReceiptSummary, PagedResponse} from '../types/inbound';

const API = axios.create({
    baseURL: 'https://localhost:7035/api/admin/inbound-receipts'
});

export const inboundApi = {
    // گرفتن لیست رسیدها
    getReceipts: (params: {
        pageNumber?: number;
        pageSize?: number;
        status?: string;
        receiptNumber?: string;
        sellerShopName?: string;
    }) => API.get<PagedResponse<InboundReceiptSummary>>('/', { params }),

    // گرفتن جزئیات کامل یک رسید
    getById: (id: number) => API.get<InboundReceiptDetail>(`/${id}`),

    // شروع بازرسی
    startInspection: (receiptId: number) =>
        API.post<{ success: boolean; message: string }>('/start-inspection', { receiptId }),

    // بازرسی تکی هر کالا (Variant)
    inspectItem: (payload: {
        receiptId: number;
        productVariantId: number;
        acceptedQuantity: number;
        rejectedQuantity: number;
        rejectionReason?: string | null;
    }) => API.post<{ success: boolean; message: string }>('/inspect-item', payload),

    // تایید و شارژ نهایی انبار
    complete: (receiptId: number) =>
        API.post<{ success: boolean; message: string }>('/complete', { receiptId }),

    // لغو محموله
    cancel: (receiptId: number, reason: string) =>
        API.post<{ success: boolean; message: string }>('/cancel', { receiptId, reason }),
};