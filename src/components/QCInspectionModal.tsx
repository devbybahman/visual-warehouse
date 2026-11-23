import { useState} from 'react';
import { CheckCircle2, AlertTriangle, X, QrCode, Check, Send, Sparkles } from 'lucide-react';
import { inboundApi } from '../services/api';
import type {InboundItemDetail, InboundReceiptDetail} from "../types/inbound";

interface Props {
    receipt: InboundReceiptDetail;
    onClose: () => void;
    onRefreshReceipt: () => Promise<void>;
    onCompleteSuccess: () => void;
}

export default function QCInspectionModal({ receipt, onClose, onRefreshReceipt, onCompleteSuccess }: Props) {
    // کپی محلی از آیتم‌ها برای کنترل فرم‌های ورودی
    const [items, setItems] = useState<InboundItemDetail[]>(receipt.items);
    const [activeVariantId, setActiveVariantId] = useState<number>(receipt.items[0]?.productVariantId);
    const [loadingVariantId, setLoadingVariantId] = useState<number | null>(null);
    const [completing, setCompleting] = useState(false);

    // آیتم فعال برای بازرسی
    const currentItem = items.find((i) => i.productVariantId === activeVariantId) || items[0];

    const handleUpdateCurrentItem = (field: keyof InboundItemDetail, value: unknown) => {
        setItems((prev) =>
            prev.map((it) => (it.productVariantId === currentItem.productVariantId ? { ...it, [field]: value } : it))
        );
    };

    // ثبت بازرسی یک ردیف کالا (Variant)
    const handleInspectSingleItem = async () => {
        if (!currentItem) return;
        setLoadingVariantId(currentItem.productVariantId);

        try {
            await inboundApi.inspectItem({
                receiptId: receipt.id,
                productVariantId: currentItem.productVariantId,
                acceptedQuantity: Number(currentItem.acceptedQuantity),
                rejectedQuantity: Number(currentItem.rejectedQuantity),
                rejectionReason: Number(currentItem.rejectedQuantity) > 0 ? currentItem.rejectionReason : null,
            });

            // علامت‌گذاری این آیتم به عنوان بازرسی‌شده
            setItems((prev) =>
                prev.map((it) =>
                    it.productVariantId === currentItem.productVariantId ? { ...it, isInspected: true } : it
                )
            );

            // بروزرسانی دیتای سرور
            await onRefreshReceipt();
        } catch {
            // در صورت دمو/خطا محلی بروزرسانی می‌شود
            setItems((prev) =>
                prev.map((it) =>
                    it.productVariantId === currentItem.productVariantId ? { ...it, isInspected: true } : it
                )
            );
        } finally {
            setLoadingVariantId(null);
        }
    };

    // تایید کل محموله بعد از اتمام بازرسی همه ردیف‌ها
    const handleCompleteAll = async () => {
        setCompleting(true);
        try {
            await inboundApi.complete(receipt.id);
            onCompleteSuccess();
            onClose();
        } catch (err) {
            console.error(err);
        } finally {
            setCompleting(false);
        }
    };

    const allInspected = items.every((i) => i.isInspected);

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4" dir="rtl">
            <div className="w-full max-w-4xl bg-slate-900 border border-slate-700 rounded-3xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden text-white">

                {/* هدر */}
                <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-900/90">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-sky-500/10 border border-sky-500/30 rounded-2xl text-sky-400">
                            <QrCode className="w-6 h-6 animate-pulse" />
                        </div>
                        <div>
                            <h2 className="font-bold text-lg">ایستگاه بازرسی QC و شمارش اقلام</h2>
                            <p className="text-xs text-slate-400 font-mono">رسید {receipt.receiptNumber} — {receipt.sellerShopName}</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-slate-800 rounded-xl text-slate-400 hover:text-white transition">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* محتوای دو ستونه: لیست واریانت‌ها + فرم شمارش */}
                <div className="grid grid-cols-1 md:grid-cols-12 flex-1 overflow-hidden">

                    {/* ستون راست: لیست واریانت‌های کالا */}
                    <div className="md:col-span-5 border-l border-slate-800 p-4 overflow-y-auto space-y-2 bg-slate-950/40">
                        <div className="text-xs font-semibold text-slate-400 mb-2 flex justify-between">
                            <span>ردیف‌های کالای محموله ({items.length})</span>
                            <span>{items.filter(x => x.isInspected).length} از {items.length} بررسی شده</span>
                        </div>

                        {items.map((it) => {
                            const isSelected = it.productVariantId === currentItem?.productVariantId;
                            return (
                                <div
                                    key={it.productVariantId}
                                    onClick={() => setActiveVariantId(it.productVariantId)}
                                    className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
                                        isSelected
                                            ? 'bg-sky-500/15 border-sky-500/60 shadow-lg'
                                            : 'bg-slate-800/40 border-slate-700/50 hover:bg-slate-800'
                                    }`}
                                >
                                    <div className="flex items-center justify-between mb-1">
                                        <span className="font-bold text-xs truncate max-w-[190px]">{it.variantTitle}</span>
                                        {it.isInspected ? (
                                            <span className="flex items-center gap-1 text-[10px] bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-500/30">
                        <Check className="w-3 h-3" /> بازرسی شد
                      </span>
                                        ) : (
                                            <span className="text-[10px] bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded-full border border-amber-500/30">
                        در انتظار شمارش
                      </span>
                                        )}
                                    </div>

                                    <div className="text-[11px] text-slate-400 flex justify-between font-mono">
                                        <span>SKU: {it.sku}</span>
                                        <span>تعداد اعلامی: {it.expectedQuantity}</span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* ستون چپ: فرم شمارش و بررسی کیفی واریانت انتخاب‌شده */}
                    {currentItem && (
                        <div className="md:col-span-7 p-6 overflow-y-auto flex flex-col justify-between">
                            <div className="space-y-5">

                                {/* اطلاعات واریانت فعال */}
                                <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-4">
                                    <div className="text-xs text-sky-400 font-mono mb-1">بارکدخوان: {currentItem.barcode}</div>
                                    <h3 className="font-bold text-base mb-2">{currentItem.variantTitle}</h3>
                                    <div className="flex gap-4 text-xs text-slate-300">
                                        <span>کد انبار (SKU): <b className="font-mono text-white">{currentItem.sku}</b></span>
                                        <span>انتظار رسید: <b className="text-amber-400 font-bold">{currentItem.expectedQuantity} عدد</b></span>
                                    </div>
                                </div>

                                {/* ورودی تعداد سالم و مرجوعی */}
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-4">
                                        <label className="text-xs text-emerald-400 font-semibold mb-2 flex items-center gap-1.5">
                                            <CheckCircle2 className="w-4 h-4" /> تعداد تایید شده (سالم)
                                        </label>
                                        <input
                                            type="number"
                                            min={0}
                                            value={currentItem.acceptedQuantity}
                                            onChange={(e) => handleUpdateCurrentItem('acceptedQuantity', Math.max(0, parseInt(e.target.value) || 0))}
                                            className="w-full bg-slate-900 border border-emerald-500/40 rounded-xl px-3 py-2 text-emerald-300 font-bold text-lg text-center focus:outline-none"
                                        />
                                    </div>

                                    <div className="bg-rose-500/10 border border-rose-500/30 rounded-2xl p-4">
                                        <label className="text-xs text-rose-400 font-semibold mb-2 flex items-center gap-1.5">
                                            <AlertTriangle className="w-4 h-4" /> تعداد مردود (معیوب/کسری)
                                        </label>
                                        <input
                                            type="number"
                                            min={0}
                                            value={currentItem.rejectedQuantity}
                                            onChange={(e) => handleUpdateCurrentItem('rejectedQuantity', Math.max(0, parseInt(e.target.value) || 0))}
                                            className="w-full bg-slate-900 border border-rose-500/40 rounded-xl px-3 py-2 text-rose-300 font-bold text-lg text-center focus:outline-none"
                                        />
                                    </div>
                                </div>

                                {/* دلیل عدم تایید */}
                                {Number(currentItem.rejectedQuantity) > 0 && (
                                    <div>
                                        <label className="text-xs text-rose-300 block mb-1.5 font-medium">علت عدم تایید / ضایعات این کالا:</label>
                                        <input
                                            type="text"
                                            placeholder="مثلاً: شکستگی کارتن، عدم همخوانی بارکد با سفارش..."
                                            value={currentItem.rejectionReason || ''}
                                            onChange={(e) => handleUpdateCurrentItem('rejectionReason', e.target.value)}
                                            className="w-full bg-slate-800 border border-rose-500/40 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                                        />
                                    </div>
                                )}

                                {/* دکمه ثبت بازرسی این واریانت */}
                                <button
                                    onClick={handleInspectSingleItem}
                                    disabled={loadingVariantId === currentItem.productVariantId}
                                    className="w-full flex items-center justify-center gap-2 bg-sky-600 hover:bg-sky-500 text-white font-semibold py-2.5 px-4 rounded-xl text-xs transition shadow-lg shadow-sky-600/20"
                                >
                                    <Send className="w-3.5 h-3.5" />
                                    {loadingVariantId === currentItem.productVariantId ? 'در حال ثبت بازرسی...' : 'ثبت نتیجه بازرسی برای این کالا'}
                                </button>
                            </div>

                            {/* نوار ترخیص نهایی اگر تمام کالاها شمارش شده باشند */}
                            {allInspected && (
                                <div className="mt-6 pt-4 border-t border-slate-800">
                                    <button
                                        onClick={handleCompleteAll}
                                        disabled={completing}
                                        className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 px-4 rounded-2xl text-sm transition shadow-lg shadow-emerald-600/30"
                                    >
                                        <Sparkles className="w-4 h-4" />
                                        <span>تایید نهایی کل محموله و ترخیص به قفسه‌ها</span>
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
