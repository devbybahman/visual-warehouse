import React, { useState, useEffect, useCallback } from 'react';
import IsometricWarehouse from '../components/IsometricWarehouse';
import QCInspectionModal from '../components/QCInspectionModal';
import { inboundApi } from '../services/api';
import type { InboundReceiptSummary, InboundReceiptDetail } from '../types/inbound';
import {
    Boxes,
    Truck,
    Clock,
    Search,
    Bell,
    CheckCircle2,
    Play,
    QrCode,
    Plus,
    Minus,
    RotateCcw,
    Home,
    X,
    ChevronRight
} from 'lucide-react';

export default function IndexPage() {
    const [receipts, setReceipts] = useState<InboundReceiptSummary[]>([]);
    const [selectedReceiptId, setSelectedReceiptId] = useState<number | null>(null);
    const [receiptDetail, setReceiptDetail] = useState<InboundReceiptDetail | null>(null);
    const [showQCModal, setShowQCModal] = useState(false);
    const [currentTime, setCurrentTime] = useState(new Date());

    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);
    // تبدیل وضعیت‌های سیستم به فارسی به همراه استایل اختصاصی
    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'Shipped':
                return { label: 'در انتظار بازرسی', style: 'bg-amber-50 text-amber-600 border-amber-200' };
            case 'UnderInspection':
                return { label: 'در حال بازرسی و تخلیه', style: 'bg-blue-50 text-blue-600 border-blue-200 animate-pulse' };
            case 'Completed':
                return { label: 'تایید و شارژ شده', style: 'bg-emerald-50 text-emerald-600 border-emerald-200' };
            case 'Cancelled':
                return { label: 'لغو و مرجوع شده', style: 'bg-rose-50 text-rose-600 border-rose-200' };
            default:
                return { label: status, style: 'bg-slate-50 text-slate-600 border-slate-200' };
        }
    };


    // لود جزئیات یک رسید
    const loadDetail = useCallback(async (id: number) => {
        setSelectedReceiptId(id);
        try {
            const res = await inboundApi.getById(id);
            setReceiptDetail(res.data);
        } catch {
            // فال‌بک دمو منطبق بر API
            setReceiptDetail({
                id,
                receiptNumber: id === 8 ? "INB-1405-511292" : "INB-1405-641478",
                status: id === 8 ? "Shipped" : "UnderInspection",
                sellerId: 1,
                sellerShopName: "دیجیتال لایف",
                sellerCode: "TLS-41462",
                sellerPhone: "09909775435",
                note: "تحویل انبار مرکزی — بخش گجت‌ها",
                createdAt: "2026-11-23T19:13:41.18047Z",
                shippedAt: "2026-11-23T19:14:07.102525Z",
                items: [
                    {
                        productVariantId: 32,
                        variantTitle: "41462-SAM-BLUE-SKY",
                        sku: "41462-SAM-BLUE-SKY",
                        barcode: "2000010000036",
                        expectedQuantity: 4,
                        acceptedQuantity: 4,
                        rejectedQuantity: 0,
                        rejectionReason: null,
                        isInspected: true
                    },
                    {
                        productVariantId: 31,
                        variantTitle: "41462-SAM-BLACK-TIT",
                        sku: "41462-SAM-BLACK-TIT",
                        barcode: "2000010000036",
                        expectedQuantity: 6,
                        acceptedQuantity: 5,
                        rejectedQuantity: 1,
                        rejectionReason: "جعبه مخدوش",
                        isInspected: false
                    }
                ],
                totalExpected: 10,
                totalAccepted: 9,
                totalRejected: 1,
                inspectedItemsCount: 1,
                totalItemsCount: 2,
                canStartInspection: id === 8,
                canInspectItems: id !== 8,
                canComplete: id !== 8,
                canCancel: true
            });
        }
    }, []);
    const [pageNumber, setPageNumber] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const pageSize = 4;
    // دریافت لیست رسیدها
    const fetchReceipts = useCallback(async (page: number = 1) => {
        try {
            const res = await inboundApi.getReceipts({ pageNumber: page, pageSize: 4 });
            const items = res.data.items || [];
            setReceipts(items);
            setTotalPages(res.data.totalPages || 1);
            setPageNumber(res.data.currentPage || page);
        } catch {
            // const demo: InboundReceiptSummary[] = [
            //     { id: 8, receiptNumber: "INB-1405-511292", status: "Shipped", sellerShopName: "دیجیتال لایف", sellerCode: "TLS-41462", createdAt: "2026-11-23T19:13:41.18047Z", totalItemsCount: 2 },
            //     { id: 7, receiptNumber: "INB-1405-641478", status: "UnderInspection", sellerShopName: "دیجیتال لایف", sellerCode: "TLS-41462", createdAt: "2026-11-23T18:58:20.413859Z", totalItemsCount: 2 },
            //     { id: 6, receiptNumber: "INB-1405-177429", status: "Completed", sellerShopName: "دیجیتال لایف", sellerCode: "TLS-41462", createdAt: "2026-11-19T19:10:32.067624Z", totalItemsCount: 2 }
            // ];
            setTotalPages(2);
        }
    }, []);
    const handlePageChange = (newPage: number) => {
        if (newPage >= 1 && newPage <= totalPages) {
            setPageNumber(newPage);
            fetchReceipts(newPage);
        }
    };

    useEffect(() => {
        let isMounted = true;

        const loadInitialData = async () => {
            try {
                const res = await inboundApi.getReceipts({ pageNumber: 1, pageSize: 4 });
                if (isMounted) {
                    setReceipts(res.data.items || []);
                    setTotalPages(res.data.totalPages || 1);
                    setPageNumber(res.data.currentPage || 1);
                }
            } catch {
                if (isMounted) {
                    setTotalPages(2);
                }
            }
        };

        loadInitialData();

        return () => {
            isMounted = false;
        };
    }, []);

    return (
        <div className="relative w-screen h-screen overflow-hidden font-sans select-none bg-[#e8edf5]" dir="ltr">

            {/* رندر صحنه سه‌بعدی ایزومتریک */}
            <IsometricWarehouse
                receipts={receipts.filter(r => r.status === 'UnderInspection')}
                selectedReceiptId={selectedReceiptId}
                onSelectReceipt={(id) => loadDetail(id)}
            />

            {/* ۱. نوار ناوبری اصلی بالا (دقیقاً مثل تصویر WareTrack) */}
            <header className="absolute top-4 left-6 right-6 h-14 bg-white/95 backdrop-blur-md rounded-2xl shadow-sm border border-slate-200/80 px-6 flex items-center justify-between z-20" dir="rtl">

                {/* برند و لوگوی تکنولایف */}
                <div className="flex items-center gap-3">
                    <img
                        src="https://www.technolife.com/image/static_logo_techno_new.svg"
                        alt="Technolife"
                        className="h-6 w-auto object-contain"
                    />
                    <span className="text-[11px] font-bold text-slate-400 border-r border-slate-200 pr-3 hidden sm:inline">
            سامانه دیجیتال پذیرش و رسید انبار
        </span>
                </div>

                {/* سرچ‌بار راست‌چین */}
                <div className="relative w-96">
                    <Search className="absolute right-3.5 top-2.5 w-4 h-4 text-slate-400" />
                    <input
                        type="text"
                        placeholder="جستجوی شماره رسید، پالت، فروشنده، بارکد..."
                        className="w-full bg-slate-50 border border-slate-200/90 rounded-xl pr-10 pl-4 py-2 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition text-right"
                    />
                </div>

                {/* اکشن‌های سمت چپ (انتخاب داک، لایو و پروفایل امیر رنجبر) */}
                <div className="flex items-center gap-3">

                    {/* انتخاب سوله */}
                    <div className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200/70 border border-slate-200 px-3 py-1.5 rounded-xl cursor-pointer transition">
                        <span className="w-2 h-2 rounded-full bg-blue-600"></span>
                        <span className="text-xs font-semibold text-slate-700">سکوی تخلیه مرکزی — سوله ۰۴</span>
                    </div>

                    {/* وضعیت لایو */}
                    {/* وضعیت لایو همراه تاریخ و ساعت شمسی جاری */}
                    <div className="flex items-center gap-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200/60 px-3 py-1 rounded-xl text-xs font-semibold">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                        <span className="">
         {currentTime.toLocaleDateString('fa-IR', { day: 'numeric', month: 'long' })} — {currentTime.toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })}
    </span>
                    </div>

                    {/* نوتیفیکیشن */}
                    <button className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition">
                        <Bell className="w-4 h-4" />
                    </button>

                    {/* پروفایل مدیر عملیات انبار */}
                    <div className="flex items-center gap-2.5 pr-3 border-r border-slate-200">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white text-xs font-bold shadow-sm ">
                            AR
                        </div>
                        <div className="text-right hidden md:block">
                            <div className="text-xs font-bold text-slate-800 leading-tight">Amir Ranjbar</div>
                            <div className="text-[10px] text-slate-400">مدیر عملیات انبار</div>
                        </div>
                    </div>
                </div>
            </header>
            {/* ۲. کارت‌های ۳ گانه شاخص‌های کلیدی (Top-Left KPI Cards) */}
            <div className="absolute top-22 left-6 flex gap-3 z-10">

                {/* کارت ۱ */}
                <div className="bg-white/95 backdrop-blur-md rounded-2xl p-4 shadow-sm border border-slate-200/80 flex items-center gap-3 w-48">
                    <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
                        <Boxes className="w-5 h-5" />
                    </div>
                    <div>
                        <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Stock on hand</div>
                        <div className="flex items-baseline gap-1.5">
                            <span className="text-xl font-black text-slate-800">610</span>
                            <span className="text-[11px] font-bold text-emerald-600">↑ +20</span>
                        </div>
                        <div className="text-[10px] text-slate-400">pallets • WH-04</div>
                    </div>
                </div>

                {/* کارت ۲ */}
                <div className="bg-white/95 backdrop-blur-md rounded-2xl p-4 shadow-sm border border-slate-200/80 flex items-center gap-3 w-48">
                    <div className="p-2.5 bg-sky-50 text-sky-600 rounded-xl">
                        <Truck className="w-5 h-5" />
                    </div>
                    <div>
                        <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Trucks on site</div>
                        <div className="flex items-baseline gap-1.5">
                            <span className="text-xl font-black text-slate-800">{receipts.length}</span>
                            <span className="text-[11px] font-bold text-sky-600">↑ +2</span>
                        </div>
                        <div className="text-[10px] text-slate-400">2 inbound • WH-04</div>
                    </div>
                </div>

                {/* کارت ۳ */}
                <div className="bg-white/95 backdrop-blur-md rounded-2xl p-4 shadow-sm border border-slate-200/80 flex items-center gap-3 w-48">
                    <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl">
                        <Clock className="w-5 h-5" />
                    </div>
                    <div>
                        <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">QC Pass rate</div>
                        <div className="flex items-baseline gap-1.5">
                            <span className="text-xl font-black text-slate-800">96.2%</span>
                            <span className="text-[11px] font-bold text-emerald-600">↑ +0.4%</span>
                        </div>
                        <div className="text-[10px] text-slate-400">last 30 days • WH-04</div>
                    </div>
                </div>
            </div>

            {/* ۳. دکمه‌های کنترل دوربین شناور (سمت راست بالا) */}
            <div className="absolute top-22 right-6 bg-white/95 backdrop-blur-md rounded-2xl p-1.5 shadow-sm border border-slate-200/80 flex flex-col gap-1 z-10 text-slate-600">
                <button className="p-2 hover:bg-slate-100 rounded-xl transition"><Plus className="w-4 h-4" /></button>
                <button className="p-2 hover:bg-slate-100 rounded-xl transition"><Minus className="w-4 h-4" /></button>
                <div className="h-px bg-slate-200 my-0.5"></div>
                <button className="p-2 hover:bg-slate-100 rounded-xl transition"><RotateCcw className="w-4 h-4" /></button>
                <button className="p-2 hover:bg-slate-100 rounded-xl transition"><Home className="w-4 h-4" /></button>
            </div>

            {/* ۴. پنل جزئیات و بازرسی رسید فعال (شناور سمت راست، دقیقاً مثل کارت CHARGER C1 در عکس) */}
            {receiptDetail && (
                <div className="absolute top-44 right-6 w-96 bg-white/95 backdrop-blur-md rounded-3xl p-6 shadow-xl border border-slate-200/80 z-20 transition-all" dir="rtl">

                    <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-blue-50 border border-blue-200/80 rounded-2xl flex items-center justify-center text-blue-600">
                                <Truck className="w-5 h-5" />
                            </div>
                            <div>
                                <div className="text-[10px] font-bold text-blue-600 uppercase tracking-wider">
                                    سکوی تخلیه ۰۱ • {receiptDetail.sellerShopName}
                                </div>
                                <h3 className="text-base font-extrabold text-slate-900 ">{receiptDetail.receiptNumber}</h3>
                            </div>
                        </div>
                        <button onClick={() => setReceiptDetail(null)} className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition cursor-pointer">
                            <X className="w-4 h-4" />
                        </button>
                    </div>

                    <div className="py-4 space-y-2.5 text-xs">
                        <div className="flex justify-between items-center">
                            <span className="text-slate-400">وضعیت در انبار:</span>
                            {(() => {
                                const badge = getStatusBadge(receiptDetail.status);
                                return (
                                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badge.style}`}>
                            {badge.label}
                        </span>
                                );
                            })()}
                        </div>
                        <div className="flex justify-between">
                            <span className="text-slate-400">تامین‌کننده:</span>
                            <span className="font-semibold text-slate-800">{receiptDetail.sellerShopName} ({receiptDetail.sellerCode})</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-slate-400">مجموع اقلام:</span>
                            <span className="font-bold text-slate-800">{receiptDetail.totalExpected} عدد در {receiptDetail.totalItemsCount} ردیف</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-slate-400">تایید شده سالم:</span>
                            <span className="font-bold text-emerald-600">{receiptDetail.totalAccepted} عدد</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-slate-400">مرجوعی / معیوب:</span>
                            <span className="font-bold text-rose-500">{receiptDetail.totalRejected} عدد</span>
                        </div>
                    </div>

                    {/* اکشن‌های بازرسی متصل به Minimal API */}
                    <div className="pt-3 border-t border-slate-100 space-y-2">
                        {receiptDetail.canStartInspection && (
                            <button
                                onClick={async () => {
                                    await inboundApi.startInspection(receiptDetail.id);
                                    await loadDetail(receiptDetail.id);
                                    setShowQCModal(true);
                                }}
                                className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-bold py-2.5 px-4 rounded-xl text-xs transition shadow-md shadow-blue-500/25 cursor-pointer"
                            >
                                <Play className="w-3.5 h-3.5 fill-current" />
                                تخلیه بار و شروع اسکن QC
                            </button>
                        )}

                        {receiptDetail.status === 'UnderInspection' && (
                            <div className="flex gap-2">
                                <button
                                    onClick={() => setShowQCModal(true)}
                                    className="flex-1 flex items-center justify-center gap-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold py-2.5 px-3 rounded-xl text-xs transition border border-blue-200 cursor-pointer"
                                >
                                    <QrCode className="w-4 h-4" />
                                    ایستگاه بازرسی
                                </button>
                                <button
                                    onClick={async () => {
                                        await inboundApi.complete(receiptDetail.id);
                                        await loadDetail(receiptDetail.id);
                                        await fetchReceipts();
                                    }}
                                    className="flex-1 flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2.5 px-3 rounded-xl text-xs transition shadow-md shadow-emerald-600/20 cursor-pointer"
                                >
                                    <CheckCircle2 className="w-4 h-4" />
                                    ترخیص نهایی
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* ۵. ویجت رهگیری محموله پایین سمت چپ (Shipment Tracking Stepper) */}
            {/* ۵. ویجت رهگیری مرحله‌ای محموله (کاملاً فارسی و راست‌چین) */}
            <div className="absolute bottom-6 left-6 bg-white/95 backdrop-blur-md rounded-3xl p-5 shadow-xl border border-slate-200/80 flex items-center gap-7 z-10" dir="rtl">
                <div>
                    <div className="flex items-center gap-2 mb-3">
                        <Truck className="w-4 h-4 text-blue-600" />
                        <span className="font-extrabold text-sm text-slate-800">رهگیری مرحله‌ای محموله</span>
                        <span className="text-[11px]  text-slate-400">TRK-2205 • {receiptDetail?.receiptNumber || 'INB-511292'}</span>
                    </div>

                    {/* استپر افقی راست به چپ */}
                    <div className="flex items-center gap-3">
                        {[
                            { label: 'ثبت سفارش', time: '۰۶:۵۷', done: true },
                            { label: 'ارسال به انبار', time: '۰۸:۲۵', done: true },
                            {
                                label: 'تخلیه و QC',
                                time: receiptDetail?.status === 'UnderInspection' ? 'در حال انجام' : 'انجام شد',
                                active: receiptDetail?.status === 'UnderInspection',
                                done: receiptDetail?.status === 'Completed'
                            },
                            {
                                label: 'شارژ و ترخیص',
                                time: receiptDetail?.status === 'Completed' ? 'تکمیل شده' : 'در انتظار تایید',
                                done: receiptDetail?.status === 'Completed'
                            }
                        ].map((step, idx) => (
                            <React.Fragment key={idx}>
                                <div className="flex flex-col items-center min-w-[70px]">
                                    <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition ${
                                        step.done ? 'bg-blue-600 text-white shadow-md shadow-blue-500/30' :
                                            step.active ? 'border-2 border-blue-600 text-blue-600 bg-blue-50 animate-pulse' :
                                                'bg-slate-100 text-slate-400'
                                    }`}>
                                        {step.done ? '✓' : idx + 1}
                                    </div>
                                    <span className="text-[10px] font-bold text-slate-700 mt-1 whitespace-nowrap">{step.label}</span>
                                    <span className="text-[9px] text-slate-400 ">{step.time}</span>
                                </div>
                                {idx < 3 && <div className={`w-8 h-0.5 mb-5 ${step.done ? 'bg-blue-600' : 'bg-slate-200'}`} />}
                            </React.Fragment>
                        ))}
                    </div>
                </div>

                {/* کارت وضعیت داک و محموله */}
                <div className="border-r border-slate-200 pr-6 flex items-center gap-3">
                    <div>
                        <div className="text-xs font-bold text-slate-800 ">#SHP-78450</div>
                        <div className="text-[10px] text-emerald-600 font-bold">
                            {receiptDetail?.status === 'UnderInspection' ? 'در حال تخلیه و بازرسی' :
                                receiptDetail?.status === 'Completed' ? 'ترخیص شده' : 'آماده پذیرش بار'}
                        </div>
                        <div className="text-[10px] text-slate-400">انبار مرکزی • سکوی تخلیه ۰۱</div>
                    </div>
                </div>
            </div>
            {/* ۶. جدول داک‌ها با صفحه‌بندی ۴ تایی */}
            <div className="absolute bottom-6 right-6 w-96 bg-white/95 backdrop-blur-md rounded-3xl p-5 shadow-xl border border-slate-200/80 z-10 flex flex-col justify-between" dir="rtl">

                <div>
                    {/* تب‌ها و سربرگ */}
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
                        <div className="flex gap-2">
                            <button className="px-3 py-1 bg-slate-900 text-white rounded-xl text-xs font-bold cursor-pointer">
                                سکوهای تخلیه ۴/۶
                            </button>
                            <button className="px-3 py-1 text-slate-500 hover:bg-slate-100 rounded-xl text-xs font-semibold cursor-pointer">
                                کامیون‌ها {receipts.length}
                            </button>
                        </div>
                        <span className="text-[11px] font-semibold text-slate-400">سکوی تخلیه مرکزی</span>
                    </div>

                    {/* لیست ردیف‌های داک (حداکثر ۴ آیتم) */}
                    <div className="space-y-2">
                        {receipts.slice(0, 4).map((r, i) => {
                            const isSelected = selectedReceiptId === r.id;
                            return (
                                <div
                                    key={r.id}
                                    onClick={() => loadDetail(r.id)}
                                    className={`p-2.5 rounded-2xl border transition flex items-center justify-between cursor-pointer ${
                                        isSelected ? 'bg-blue-50/80 border-blue-300 shadow-sm' : 'hover:bg-slate-50 border-slate-100'
                                    }`}
                                >
                                    <div className="flex items-center gap-2.5">
                            <span className="text-[11px] font-extrabold text-slate-400 font-mono">
                                ورودی {(pageNumber - 1) * pageSize + i + 1}
                            </span>
                                        <div>
                                            <div className="text-xs font-bold text-slate-800 font-mono">{r.receiptNumber}</div>
                                            <div className="text-[10px] text-slate-400">{r.sellerShopName}</div>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        {(() => {
                                            const badge = getStatusBadge(r.status);
                                            return (
                                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-lg border ${badge.style}`}>
                                        {badge.label}
                                    </span>
                                            );
                                        })()}
                                        <ChevronRight className="w-4 h-4 text-slate-400 rotate-180" />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* کنترلرهای صفحه‌بندی (Pagination) */}
                <div className="flex items-center justify-between pt-3 mt-3 border-t border-slate-100 text-xs">
        <span className="text-slate-400 font-mono text-[11px]">
            صفحه <b className="text-slate-700">{pageNumber}</b> از <b className="text-slate-700">{totalPages}</b>
        </span>

                    <div className="flex items-center gap-1.5">
                        <button
                            onClick={() => handlePageChange(pageNumber - 1)}
                            disabled={pageNumber <= 1}
                            className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 disabled:hover:bg-slate-100 rounded-lg text-slate-700 font-bold transition cursor-pointer disabled:cursor-not-allowed"
                        >
                            قبلی
                        </button>
                        <button
                            onClick={() => handlePageChange(pageNumber + 1)}
                            disabled={pageNumber >= totalPages}
                            className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 disabled:hover:bg-slate-100 rounded-lg text-slate-700 font-bold transition cursor-pointer disabled:cursor-not-allowed"
                        >
                            بعدی
                        </button>
                    </div>
                </div>
            </div>
            {/* مودال بازرسی کیفی برای تک‌تک ردیف‌های کالا (Variants) */}
            {showQCModal && receiptDetail && (
                <QCInspectionModal
                    receipt={receiptDetail}
                    onClose={() => setShowQCModal(false)}
                    onRefreshReceipt={async () => {
                        await loadDetail(receiptDetail.id);
                    }}
                    onCompleteSuccess={async () => {
                        await loadDetail(receiptDetail.id);
                        await fetchReceipts();
                    }}
                />
            )}
        </div>
    );
}