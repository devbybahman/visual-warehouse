import  { useState, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, OrthographicCamera, Cylinder, Box } from '@react-three/drei';
import * as THREE from 'three';
import {
    X,
    QrCode,
    CheckCircle2,
    AlertTriangle,
    Barcode,
    Sparkles,
    ArrowLeft,
    ShieldCheck,
    Check,
    Plus,
    Minus,
    PackageCheck
} from 'lucide-react';
import type { InboundReceiptDetail, InboundItemDetail } from '../types/inbound';
import { inboundApi } from '../services/api';

interface Props {
    receipt: InboundReceiptDetail;
    onClose: () => void;
    onRefreshReceipt: () => Promise<void>;
    onCompleteSuccess: () => void;
}

// ۱. صحنه ۳ بعدی ایزومتریک بدون حلقه اضافی
function ProductInspection3D({
                                 status,
                                 isRejected
                             }: {
    status: 'inspected' | 'pending';
    isRejected: boolean;
}) {
    const boxGroupRef = useRef<THREE.Group>(null);

    // چرخش آرام و باکلاس جعبه روی استند گردان
    useFrame((_, delta) => {
        if (boxGroupRef.current) {
            boxGroupRef.current.rotation.y += delta * 0.7;
        }
    });

    const boxColor = isRejected ? '#f43f5e' : (status === 'inspected' ? '#10b981' : '#2563eb');

    return (
        <group position={[0, -0.3, 0]}>
            {/* دیسک گردان فلزی میز بازرسی */}
            <Cylinder args={[1.5, 1.6, 0.15, 32]} position={[0, -0.07, 0]}>
                <meshStandardMaterial color="#e2e8f0" metalness={0.7} roughness={0.3} />
            </Cylinder>
            <Cylinder args={[1.62, 1.62, 0.02, 32]} position={[0, -0.15, 0]}>
                <meshBasicMaterial color="#cbd5e1" />
            </Cylinder>

            {/* کارتن سه‌بعدی کالا */}
            <group ref={boxGroupRef} position={[0, 0.45, 0]}>
                <Box args={[1.1, 0.8, 1.1]}>
                    <meshStandardMaterial
                        color={boxColor}
                        metalness={0.1}
                        roughness={0.4}
                    />
                </Box>

                {/* نوار چسب کارتن */}
                <Box args={[1.12, 0.82, 0.25]}>
                    <meshStandardMaterial color="#cbd5e1" roughness={0.9} />
                </Box>

                {/* پلاک بارکد سفید روی بدنه کارتن */}
                <mesh position={[0.56, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
                    <planeGeometry args={[0.4, 0.25]} />
                    <meshBasicMaterial color="#ffffff" />
                </mesh>
            </group>
        </group>
    );
}

export default function QCInspectionModal({ receipt, onClose, onRefreshReceipt, onCompleteSuccess }: Props) {
    const [items, setItems] = useState<InboundItemDetail[]>(receipt.items);
    const [activeVariantId, setActiveVariantId] = useState<number>(receipt.items[0]?.productVariantId);
    const [loadingVariantId, setLoadingVariantId] = useState<number | null>(null);
    const [completing, setCompleting] = useState(false);

    const currentItem = items.find((i) => i.productVariantId === activeVariantId) || items[0];

    const updateCurrentItem = (field: keyof InboundItemDetail, value: unknown) => {
        setItems((prev) =>
            prev.map((it) => (it.productVariantId === currentItem.productVariantId ? { ...it, [field]: value } : it))
        );
    };

    // رفع مشکل: تایید سریع همه اقلام به صورت یکپارچه (Atomic Update)
    const handleQuickAcceptAll = () => {
        if (!currentItem) return;
        setItems((prev) =>
            prev.map((it) =>
                it.productVariantId === currentItem.productVariantId
                    ? {
                        ...it,
                        acceptedQuantity: it.expectedQuantity,
                        rejectedQuantity: 0,
                        rejectionReason: null
                    }
                    : it
            )
        );
    };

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

            setItems((prev) =>
                prev.map((it) =>
                    it.productVariantId === currentItem.productVariantId ? { ...it, isInspected: true } : it
                )
            );

            await onRefreshReceipt();
        } catch {
            setItems((prev) =>
                prev.map((it) =>
                    it.productVariantId === currentItem.productVariantId ? { ...it, isInspected: true } : it
                )
            );
        } finally {
            setLoadingVariantId(null);
        }
    };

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
    const inspectedCount = items.filter((i) => i.isInspected).length;
    const progressPercent = Math.round((inspectedCount / items.length) * 100);

    const quickReasons = ['آسیب فیزیکی کارتن', 'عدم انطباق با سفارش', 'بارکد مخدوش', 'کسری اقلام'];

    // استایل یکپارچه برای اسکرول‌بار لایت
    const lightScrollbarClass = "[&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-slate-300 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-slate-400";

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-md p-4 animate-in fade-in duration-200"
            dir="rtl"
        >
            <div className="w-full max-w-5xl bg-white rounded-3xl shadow-2xl shadow-blue-950/20 border border-slate-200 flex flex-col max-h-[92vh] overflow-hidden text-slate-800">

                {/* هدر */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/80">
                    <div className="flex items-center gap-3.5">
                        <div className="w-11 h-11 bg-blue-50 border border-blue-200 rounded-2xl flex items-center justify-center text-blue-600 shadow-sm">
                            <QrCode className="w-6 h-6" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2 mb-0.5">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">
                  میز کار دیجیتال QC
                </span>
                                <span className="text-xs  text-slate-400 ">
                  {receipt.receiptNumber} • سکوی تخلیه و بارگیری ۰۱
                </span>
                            </div>
                            <h2 className="font-extrabold text-base text-slate-900">
                                ایستگاه بازرسی سه‌بعدی و اسکن بارکد اقلام
                            </h2>
                        </div>
                    </div>

                    <button
                        onClick={onClose}
                        className="w-10 h-10 rounded-2xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 flex items-center justify-center transition"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* محتوای دو ستونه */}
                <div className="grid grid-cols-1 md:grid-cols-12 flex-1 overflow-hidden">

                    {/* ستون راست (RTL): ناوبری واریانت‌ها */}
                    <div className={`md:col-span-4 border-l border-slate-100 p-5 overflow-y-auto bg-slate-50/40 flex flex-col justify-between ${lightScrollbarClass}`}>
                        <div>
                            <div className="mb-4 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
                                <div className="flex justify-between items-center text-xs font-extrabold text-slate-700 mb-2">
                                    <span>پیشرفت فرآیند بازرسی</span>
                                    <span className="text-blue-600  font-black">{progressPercent}%</span>
                                </div>
                                <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                                    <div
                                        className="bg-blue-600 h-full rounded-full transition-all duration-300 shadow-sm"
                                        style={{ width: `${progressPercent}%` }}
                                    />
                                </div>
                                <div className="text-[11px] text-slate-400 mt-2 flex justify-between">
                                    <span>{inspectedCount} از {items.length} ردیف کالا</span>
                                    <span className=" text-slate-600">{receipt.sellerShopName}</span>
                                </div>
                            </div>

                            <div className="space-y-2.5">
                                <div className="text-[11px] font-bold text-slate-400 px-1">اقلام آماده اسکن و شمارش:</div>
                                {items.map((it, idx) => {
                                    const isSelected = it.productVariantId === currentItem?.productVariantId;
                                    return (
                                        <div
                                            key={it.productVariantId}
                                            onClick={() => setActiveVariantId(it.productVariantId)}
                                            className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
                                                isSelected
                                                    ? 'bg-blue-50/80 border-blue-500 shadow-sm ring-2 ring-blue-500/10'
                                                    : 'bg-white hover:bg-slate-50 border-slate-200/80'
                                            }`}
                                        >
                                            <div className="flex items-center justify-between mb-1.5">
                                                <span className="text-[10px]  text-slate-400 font-bold">ردیف #{idx + 1}</span>
                                                {it.isInspected ? (
                                                    <span className="flex items-center gap-1 text-[10px] bg-emerald-50 text-emerald-600 px-2 py-0.5 rounded-full font-bold border border-emerald-200">
                            <Check className="w-3 h-3" /> بازرسی شد
                          </span>
                                                ) : (
                                                    <span className="text-[10px] bg-gray-50 text-gray-600 px-2 py-0.5 rounded-full font-bold border border-gray-200">
                            در انتظار بازرسی
                          </span>
                                                )}
                                            </div>

                                            <div className="font-bold text-xs text-slate-900 line-clamp-1 mb-1.5">
                                                {it.variantTitle}
                                            </div>

                                            <div className="flex justify-between items-center text-[11px] text-slate-500 ">
                                                <span>SKU: {it.sku}</span>
                                                <span className="font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded-md">
                          {it.expectedQuantity} عدد
                        </span>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {allInspected && (
                            <div className="mt-4 pt-3 border-t border-slate-200">
                                <button
                                    onClick={handleCompleteAll}
                                    disabled={completing}
                                    className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold py-3 px-4 rounded-2xl text-xs transition shadow-lg shadow-emerald-600/25"
                                >
                                    <Sparkles className="w-4 h-4" />
                                    <span>تایید نهایی کل محموله و ترخیص به قفسه‌ها</span>
                                </button>
                            </div>
                        )}
                    </div>

                    {/* ستون چپ (RTL): با اسکرول‌بار لایت و بدون مشکل مشکی */}
                    {currentItem && (
                        <div className={`md:col-span-8 p-6 overflow-y-auto flex flex-col justify-between bg-white ${lightScrollbarClass}`}>
                            <div className="space-y-4">

                                {/* صحنه ۳ بعدی ایزومتریک بدون حلقه متحرک */}
                                <div className="relative w-full h-52 bg-gradient-to-b from-slate-100/90 to-slate-200/50 rounded-3xl border border-slate-200 overflow-hidden shadow-inner">

                                   



                                    <Canvas>
                                        <OrthographicCamera makeDefault position={[6, 6, 6]} zoom={70} />
                                        <ambientLight intensity={1} />
                                        <directionalLight position={[8, 10, 5]} intensity={1.5} />
                                        <directionalLight position={[-5, 5, -5]} intensity={0.5} />

                                        <ProductInspection3D
                                            status={currentItem.isInspected ? 'inspected' : 'pending'}
                                            isRejected={currentItem.rejectedQuantity > 0}
                                        />
                                        <OrbitControls enableZoom={false} maxPolarAngle={Math.PI / 2.3} />
                                    </Canvas>

                                    <div className="absolute bottom-2.5 inset-x-4 flex justify-between items-center bg-white/90 backdrop-blur-md px-3.5 py-1.5 rounded-xl border border-slate-200/80 text-xs">
                    <span className=" font-bold text-slate-800 flex items-center gap-1.5">
                      <Barcode className="w-4 h-4 text-blue-600" /> {currentItem.barcode}
                    </span>
                                        <span className="text-[11px] text-slate-500">
                      تعداد مورد انتظار: <b className="text-slate-800 ">{currentItem.expectedQuantity}</b> عدد
                    </span>
                                    </div>
                                </div>

                                {/* دکمه تایید سریع کل اقلام سالم */}
                                <div className="flex items-center justify-between bg-blue-50/70 border border-blue-200/80 rounded-2xl p-3">
                                    <div>
                                        <div className="text-xs font-bold text-blue-900">
                                            محموله بدون شکستگی یا کسری دریافت شده است؟
                                        </div>
                                        <div className="text-[11px] text-blue-700/80">
                                            تنظیم خودکار هر {currentItem.expectedQuantity} عدد به عنوان سالم
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleQuickAcceptAll}
                                        className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition shadow-sm cursor-pointer"
                                    >
                                        <PackageCheck className="w-4 h-4" />
                                        <span>تایید کامل اقلام سالم</span>
                                    </button>
                                </div>

                                {/* ورودی‌ها با پس‌زمینه کاملاً سفید و بدون بک‌گراند مشکی */}
                                <div className="grid grid-cols-2 gap-4">

                                    {/* اینپوت تعداد سالم */}
                                    <div className=" border border-gray-200 rounded-2xl p-4">
                                        <div className="text-xs font-bold text-gray-900 mb-2.5 flex items-center gap-1.5">
                                            <CheckCircle2 className="w-4 h-4 text-gray-600" />
                                            <span>تعداد سالم (تایید QC)</span>
                                        </div>

                                        <div className="flex items-center justify-between bg-white border border-gray-300 rounded-xl p-1 shadow-sm">
                                            <button
                                                type="button"
                                                onClick={() => updateCurrentItem('acceptedQuantity', Math.max(0, currentItem.acceptedQuantity - 1))}
                                                className="w-9 h-9 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-gray-800 flex items-center justify-center font-bold transition cursor-pointer"
                                            >
                                                <Minus className="w-4 h-4" />
                                            </button>
                                            <input
                                                type="number"
                                                min={0}
                                                value={currentItem.acceptedQuantity}
                                                onChange={(e) => updateCurrentItem('acceptedQuantity', Math.max(0, parseInt(e.target.value) || 0))}
                                                className="w-20 bg-transparent text-center font-black text-2xl text-gray-700 focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => updateCurrentItem('acceptedQuantity', currentItem.acceptedQuantity + 1)}
                                                className="w-9 h-9 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold transition cursor-pointer"
                                            >
                                                <Plus className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>

                                    {/* اینپوت تعداد معیوب */}
                                    <div className=" border border-gray-200 rounded-2xl p-4">
                                        <div className="text-xs font-bold text-gray-900 mb-2.5 flex items-center gap-1.5">
                                            <AlertTriangle className="w-4 h-4 text-gray-600" />
                                            <span>تعداد معیوب / عدم تایید</span>
                                        </div>

                                        <div className="flex items-center justify-between bg-white border border-gray-300 rounded-xl p-1 shadow-sm">
                                            <button
                                                type="button"
                                                onClick={() => updateCurrentItem('rejectedQuantity', Math.max(0, currentItem.rejectedQuantity - 1))}
                                                className="w-9 h-9 rounded-lg bg-rose-50 hover:bg-rose-100 text-gray-800 flex items-center justify-center font-bold transition cursor-pointer"
                                            >
                                                <Minus className="w-4 h-4" />
                                            </button>
                                            <input
                                                type="number"
                                                min={0}
                                                value={currentItem.rejectedQuantity}
                                                onChange={(e) => updateCurrentItem('rejectedQuantity', Math.max(0, parseInt(e.target.value) || 0))}
                                                className="w-20 bg-transparent text-center font-black text-2xl text-gray-700 focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => updateCurrentItem('rejectedQuantity', currentItem.rejectedQuantity + 1)}
                                                className="w-9 h-9 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-800 flex items-center justify-center font-bold transition cursor-pointer"
                                            >
                                                <Plus className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                {/* دلیل عدم تایید */}
                                {currentItem.rejectedQuantity > 0 && (
                                    <div className="bg-rose-50/40 border border-rose-200/80 rounded-2xl p-4 space-y-2">
                                        <label className="text-xs font-bold text-rose-900 block">
                                            علت عدم تایید ({currentItem.rejectedQuantity} عدد کالای مرجوعی):
                                        </label>

                                        <div className="flex flex-wrap gap-2">
                                            {quickReasons.map((reason) => (
                                                <button
                                                    key={reason}
                                                    type="button"
                                                    onClick={() => updateCurrentItem('rejectionReason', reason)}
                                                    className={`text-xs px-3 py-1.5 rounded-xl border transition cursor-pointer ${
                                                        currentItem.rejectionReason === reason
                                                            ? 'bg-rose-600 text-white border-rose-600 font-bold'
                                                            : 'bg-white text-slate-700 border-slate-200 hover:border-rose-300'
                                                    }`}
                                                >
                                                    {reason}
                                                </button>
                                            ))}
                                        </div>

                                        <input
                                            type="text"
                                            placeholder="یا شرح دقیق علت مغایرت یا آسیب را یادداشت کنید..."
                                            value={currentItem.rejectionReason || ''}
                                            onChange={(e) => updateCurrentItem('rejectionReason', e.target.value)}
                                            className="w-full bg-white border border-rose-200 rounded-xl px-3 py-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                                        />
                                    </div>
                                )}
                            </div>

                            {/* دکمه ارسال */}
                            <div className="mt-5 pt-3 border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={handleInspectSingleItem}
                                    disabled={loadingVariantId === currentItem.productVariantId}
                                    className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-extrabold py-3 px-4 rounded-2xl text-xs transition shadow-md shadow-slate-900/10 cursor-pointer disabled:opacity-50"
                                >
                                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                                    <span>
                    {loadingVariantId === currentItem.productVariantId
                        ? 'در حال ذخیره در سیستم انبارداری...'
                        : `ثبت نهایی بازرسی برای: ${currentItem.variantTitle}`}
                  </span>
                                    <ArrowLeft className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}