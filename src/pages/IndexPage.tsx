import { useState, useEffect , useCallback } from 'react';
import WarehouseScene from '../components/WarehouseScene';
import { inboundApi } from '../services/api';
import type {InboundReceiptDetail, InboundReceiptSummary} from '../types/inbound';
import { Search, Play, RotateCw, Box, QrCode, Phone, FileText, Ban } from 'lucide-react';
import QCInspectionModal from "../components/QCInspectionModal";

export default function IndexPage() {
    const [receipts, setReceipts] = useState<InboundReceiptSummary[]>([]);
    const [selectedReceiptDetail, setSelectedReceiptDetail] = useState<InboundReceiptDetail | null>(null);
    const [loading, setLoading] = useState(false);
    const [showQCModal, setShowQCModal] = useState(false);

    const [filters, setFilters] = useState({
        status: '',
        receiptNumber: '',
        sellerShopName: '',
        pageNumber: 1,
        pageSize: 10
    });

    // دریافت جزئیات تکی رسید فعال
    const loadReceiptDetail = useCallback(async (id: number) => {
        try {
            const res = await inboundApi.getById(id);
            setSelectedReceiptDetail(res.data);
        } catch {
            // داده دمو تطبیقی بر اساس JSON واقعی شما در صورت قطعی اتصال
            setSelectedReceiptDetail({
                id,
                receiptNumber: "INB-1405-511292",
                status: "Shipped",
                sellerId: 1,
                sellerShopName: "دیجیتال لایف",
                sellerCode: "TLS-41462",
                sellerPhone: "09909775435",
                note: "تحویل انبار مرکزی — بخش دیجیتال",
                createdAt: "2026-11-23T19:13:41.18047Z",
                shippedAt: "2026-11-23T19:14:07.102525Z",
                items: [
                    {
                        productVariantId: 32,
                        variantTitle: "41462-SAM-BLUE-SKY",
                        sku: "41462-SAM-BLUE-SKY",
                        barcode: "2000010000036",
                        expectedQuantity: 4,
                        acceptedQuantity: 0,
                        rejectedQuantity: 0,
                        rejectionReason: null,
                        isInspected: false
                    },
                    {
                        productVariantId: 31,
                        variantTitle: "41462-SAM-BLACK-TIT",
                        sku: "41462-SAM-BLACK-TIT",
                        barcode: "2000010000036",
                        expectedQuantity: 6,
                        acceptedQuantity: 0,
                        rejectedQuantity: 0,
                        rejectionReason: null,
                        isInspected: false
                    }
                ],
                totalExpected: 10,
                totalAccepted: 0,
                totalRejected: 0,
                inspectedItemsCount: 0,
                totalItemsCount: 2,
                canStartInspection: true,
                canInspectItems: false,
                canComplete: false,
                canCancel: true
            });
        }
    }, []);

    // دریافت لیست اولیه
    const fetchReceipts = useCallback(async () => {
        setLoading(true);
        try {
            const res = await inboundApi.getReceipts(filters);
            const items = res.data.items || [];
            setReceipts(items);
            if (items.length > 0 && !selectedReceiptDetail) {
                await loadReceiptDetail(items[0].id);
            }
        } catch {
            // لیست دمو هماهنگ با سرور
            const demoList: InboundReceiptSummary[] = [
                { id: 8, receiptNumber: "INB-1405-511292", status: "Shipped", sellerShopName: "دیجیتال لایف", sellerCode: "TLS-41462", createdAt: "2026-11-23T19:13:41.18047Z", totalItemsCount: 2 },
                { id: 7, receiptNumber: "INB-1405-641478", status: "UnderInspection", sellerShopName: "دیجیتال لایف", sellerCode: "TLS-41462", createdAt: "2026-11-23T18:58:20.413859Z", totalItemsCount: 2 },
                { id: 6, receiptNumber: "INB-1405-177429", status: "Completed", sellerShopName: "دیجیتال لایف", sellerCode: "TLS-41462", createdAt: "2026-11-19T19:10:32.067624Z", totalItemsCount: 2 }
            ];
            setReceipts(demoList);
            if (!selectedReceiptDetail) {
                await loadReceiptDetail(demoList[0].id);
            }
        } finally {
            setLoading(false);
        }
    }, [filters, selectedReceiptDetail, loadReceiptDetail]);

    useEffect(() => {
        let ignore = false;
        const execute = async () => {
            if (!ignore) await fetchReceipts();
        };
        execute();
        return () => { ignore = true; };
    }, [filters.status, fetchReceipts]);

    // اکشن شروع بازرسی
    const handleStartInspection = async () => {
        if (!selectedReceiptDetail) return;
        try {
            await inboundApi.startInspection(selectedReceiptDetail.id);
            await loadReceiptDetail(selectedReceiptDetail.id);
        } catch {
            setSelectedReceiptDetail(prev => prev ? {
                ...prev,
                status: 'UnderInspection',
                canStartInspection: false,
                canInspectItems: true
            } : null);
        }
        setShowQCModal(true);
    };

    // اکشن لغو محموله
    const handleCancelReceipt = async () => {
        if (!selectedReceiptDetail) return;
        const reason = prompt('علت لغو و عودت محموله به فروشنده را وارد کنید:') || 'عدم تطابق کلی';
        try {
            await inboundApi.cancel(selectedReceiptDetail.id, reason);
            await loadReceiptDetail(selectedReceiptDetail.id);
        } catch {
            setSelectedReceiptDetail(prev => prev ? { ...prev, status: 'Cancelled' } : null);
        }
    };

    return (
        <div className="relative w-screen h-screen overflow-hidden bg-slate-950 font-sans select-none" dir="rtl">

            {/* رندر صحنه ۳ بعدی */}
            <WarehouseScene
                selectedReceipt={selectedReceiptDetail}
                onPalletClick={() => {
                    if (selectedReceiptDetail?.canStartInspection) handleStartInspection();
                    else if (selectedReceiptDetail?.status === 'UnderInspection') setShowQCModal(true);
                }}
                isScanning={selectedReceiptDetail?.status === 'UnderInspection'}
            />

            {/* ۱. پنل مشخصات تفصیلی و آمار رسید فعال (سمت چپ) */}
            {selectedReceiptDetail && (
                <div className="absolute top-5 left-5 w-80 backdrop-blur-xl bg-slate-900/85 border border-slate-700/60 rounded-3xl p-5 text-white shadow-2xl z-10 space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                        <div>
                            <div className="text-[11px] text-sky-400 font-mono">جزئیات محموله فعال</div>
                            <h3 className="font-bold text-base">{selectedReceiptDetail.receiptNumber}</h3>
                        </div>
                        <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-semibold ${
                            selectedReceiptDetail.status === 'Completed' ? 'bg-emerald-500/20 text-emerald-400' :
                                selectedReceiptDetail.status === 'UnderInspection' ? 'bg-sky-500/20 text-sky-400 animate-pulse' :
                                    selectedReceiptDetail.status === 'Cancelled' ? 'bg-rose-500/20 text-rose-400' : 'bg-amber-500/20 text-amber-400'
                        }`}>
              {selectedReceiptDetail.status}
            </span>
                    </div>

                    {/* اطلاعات فروشنده */}
                    <div className="space-y-1.5 text-xs text-slate-300">
                        <div className="flex justify-between">
                            <span className="text-slate-400">فروشنده:</span>
                            <span className="font-medium text-white">{selectedReceiptDetail.sellerShopName}</span>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-slate-400 flex items-center gap-1"><Phone className="w-3 h-3" /> تماس:</span>
                            <span className="font-mono">{selectedReceiptDetail.sellerPhone}</span>
                        </div>
                        {selectedReceiptDetail.note && (
                            <div className="bg-slate-800/60 p-2 rounded-xl text-[11px] text-slate-300 flex items-start gap-1.5">
                                <FileText className="w-3.5 h-3.5 text-slate-400 mt-0.5" />
                                <span>یادداشت: {selectedReceiptDetail.note}</span>
                            </div>
                        )}
                    </div>

                    {/* آمار اقلام و پیشرفت QC */}
                    <div className="bg-slate-800/40 border border-slate-700/50 rounded-2xl p-3 space-y-2 text-xs">
                        <div className="flex justify-between">
                            <span className="text-slate-400">کل تعداد مورد انتظار:</span>
                            <span className="font-bold text-amber-400">{selectedReceiptDetail.totalExpected} عدد</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-slate-400">تایید شده سالم:</span>
                            <span className="font-bold text-emerald-400">{selectedReceiptDetail.totalAccepted} عدد</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-slate-400">مرجوعی / معیوب:</span>
                            <span className="font-bold text-rose-400">{selectedReceiptDetail.totalRejected} عدد</span>
                        </div>
                        <div className="flex justify-between pt-1 border-t border-slate-700">
                            <span className="text-slate-400">ردیف‌های بررسی شده:</span>
                            <span className="font-mono text-sky-400">{selectedReceiptDetail.inspectedItemsCount} از {selectedReceiptDetail.totalItemsCount}</span>
                        </div>
                    </div>

                    {/* اکشن‌های اصلی براساس پرچم‌های سرور */}
                    <div className="space-y-2 pt-1">
                        {selectedReceiptDetail.canStartInspection && (
                            <button
                                onClick={handleStartInspection}
                                className="w-full flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold py-2.5 px-4 rounded-xl text-xs transition shadow-lg shadow-amber-500/20"
                            >
                                <Play className="w-3.5 h-3.5 fill-current" />
                                شروع بازرسی و شمارش QC
                            </button>
                        )}

                        {selectedReceiptDetail.status === 'UnderInspection' && (
                            <button
                                onClick={() => setShowQCModal(true)}
                                className="w-full flex items-center justify-center gap-2 bg-sky-600 hover:bg-sky-500 text-white font-semibold py-2.5 px-4 rounded-xl text-xs transition shadow-lg shadow-sky-600/30"
                            >
                                <QrCode className="w-3.5 h-3.5" />
                                ورود به ایستگاه اسکن و بازرسی کالاها
                            </button>
                        )}

                        {selectedReceiptDetail.canCancel && (
                            <button
                                onClick={handleCancelReceipt}
                                className="w-full flex items-center justify-center gap-1.5 bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 border border-rose-500/30 font-semibold py-2 px-3 rounded-xl text-xs transition"
                            >
                                <Ban className="w-3.5 h-3.5" />
                                لغو و عودت محموله
                            </button>
                        )}
                    </div>
                </div>
            )}

            {/* ۲. پنل لیست رسیدها و فیلترها (سمت راست) */}
            <div className="absolute top-5 right-5 bottom-5 w-[420px] backdrop-blur-xl bg-slate-900/85 border border-slate-700/60 rounded-3xl p-5 flex flex-col shadow-2xl text-white z-10">

                {/* هدر */}
                <div className="flex items-center justify-between pb-4 border-b border-slate-700/60">
                    <div className="flex items-center gap-2.5">
                        <div className="p-2 bg-sky-500/10 border border-sky-500/30 rounded-xl text-sky-400">
                            <Box className="w-5 h-5" />
                        </div>
                        <div>
                            <h2 className="font-bold text-base">رسیدهای انبار</h2>
                            <p className="text-xs text-slate-400">مانیتورینگ و ترخیص محموله‌ها</p>
                        </div>
                    </div>
                    <button onClick={fetchReceipts} className="p-2 hover:bg-slate-800 rounded-xl text-slate-400 hover:text-white transition">
                        <RotateCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                    </button>
                </div>

                {/* فیلترها */}
                <div className="space-y-2 my-4">
                    <div className="relative">
                        <Search className="absolute right-3 top-2.5 w-4 h-4 text-slate-500" />
                        <input
                            type="text"
                            placeholder="جستجوی شماره رسید..."
                            value={filters.receiptNumber}
                            onChange={(e) => setFilters(f => ({ ...f, receiptNumber: e.target.value }))}
                            className="w-full bg-slate-800/80 border border-slate-700 rounded-xl pr-9 pl-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
                        />
                    </div>

                    <select
                        value={filters.status}
                        onChange={(e) => setFilters(f => ({ ...f, status: e.target.value }))}
                        className="w-full bg-slate-800/80 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
                    >
                        <option value="">همه وضعیت‌ها</option>
                        <option value="Shipped">رسیده به انبار (در انتظار بازرسی)</option>
                        <option value="UnderInspection">در حال بازرسی و شمارش QC</option>
                        <option value="Completed">تایید و ترخیص شده (شارژ انبار)</option>
                        <option value="Cancelled">لغو و عودت داده شده</option>
                    </select>
                </div>

                {/* لیست رسیدها */}
                <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
                    {receipts.map((r) => {
                        const isSelected = selectedReceiptDetail?.id === r.id;
                        return (
                            <div
                                key={r.id}
                                onClick={() => loadReceiptDetail(r.id)}
                                className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                                    isSelected
                                        ? 'bg-sky-500/15 border-sky-500/60 shadow-lg shadow-sky-500/10'
                                        : 'bg-slate-800/50 border-slate-700/50 hover:bg-slate-800'
                                }`}
                            >
                                <div className="flex items-center justify-between mb-2">
                                    <span className="font-mono font-bold text-sm text-sky-400">{r.receiptNumber}</span>
                                    <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-medium ${
                                        r.status === 'Completed' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' :
                                            r.status === 'UnderInspection' ? 'bg-sky-500/20 text-sky-400 border border-sky-500/30 animate-pulse' :
                                                'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                                    }`}>
                    {r.status === 'Shipped' ? 'در انتظار بازرسی' :
                        r.status === 'UnderInspection' ? 'در حال بازرسی QC' :
                            r.status === 'Completed' ? 'شارژ شده در انبار' : 'لغو شده'}
                  </span>
                                </div>

                                <div className="text-xs text-slate-300 flex justify-between mb-1">
                                    <span>فروشگاه: {r.sellerShopName}</span>
                                    <span className="text-slate-500 font-mono">{r.sellerCode}</span>
                                </div>

                                <div className="text-[11px] text-slate-500 flex justify-between pt-1 border-t border-slate-700/40">
                                    <span>اقلام: {r.totalItemsCount} ردیف</span>
                                    <span>تاریخ: {new Date(r.createdAt).toLocaleDateString('fa-IR')}</span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* مودال چند واریانتی بازرسی کیفی */}
            {showQCModal && selectedReceiptDetail && (
                <QCInspectionModal
                    receipt={selectedReceiptDetail}
                    onClose={() => setShowQCModal(false)}
                    onRefreshReceipt={async () => {
                        await loadReceiptDetail(selectedReceiptDetail.id);
                    }}
                    onCompleteSuccess={async () => {
                        await loadReceiptDetail(selectedReceiptDetail.id);
                        await fetchReceipts();
                    }}
                />
            )}
        </div>
    );
}