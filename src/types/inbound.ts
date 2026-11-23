export interface InboundReceiptSummary {
    id: number;
    receiptNumber: string;
    status: 'Shipped' | 'UnderInspection' | 'Completed' | 'Cancelled';
    sellerShopName: string;
    sellerCode: string;
    createdAt: string;
    totalItemsCount: number;
}

export interface InboundItemDetail {
    productVariantId: number;
    variantTitle: string;
    sku: string;
    barcode: string;
    expectedQuantity: number;
    acceptedQuantity: number;
    rejectedQuantity: number;
    rejectionReason: string | null;
    isInspected: boolean;
}

export interface InboundReceiptDetail {
    id: number;
    receiptNumber: string;
    status: 'Shipped' | 'UnderInspection' | 'Completed' | 'Cancelled';
    sellerId: number;
    sellerShopName: string;
    sellerCode: string;
    sellerPhone: string;
    note: string | null;
    createdAt: string;
    shippedAt: string | null;
    items: InboundItemDetail[];
    totalExpected: number;
    totalAccepted: number;
    totalRejected: number;
    inspectedItemsCount: number;
    totalItemsCount: number;
    canStartInspection: boolean;
    canInspectItems: boolean;
    canComplete: boolean;
    canCancel: boolean;
}

export interface PagedResponse<T> {
    items: T[];
    currentPage: number;
    totalPages: number;
    totalCount: number;
}