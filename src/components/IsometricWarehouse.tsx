import React, { useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, OrthographicCamera, Float, Html } from '@react-three/drei';
import type { InboundReceiptSummary } from '../types/inbound';

interface Props {
    receipts: InboundReceiptSummary[];
    selectedReceiptId: number | null;
    onSelectReceipt: (id: number) => void;
}

// پین آبی معلق بالای پالت‌ها (دقیقاً شبیه عکس)
function MapPin({ isSelected, onClick }: { isSelected: boolean; onClick: () => void }) {
    return (
        <group position={[0, 1.6, 0]} onClick={(e) => { e.stopPropagation(); onClick(); }}>
            <Float speed={3} rotationIntensity={0} floatIntensity={0.4}>
                {/* مخروط برعکس پین */}
                <mesh position={[0, 0, 0]} rotation={[Math.PI, 0, 0]}>
                    <coneGeometry args={[0.25, 0.5, 16]} />
                    <meshStandardMaterial color={isSelected ? '#1d4ed8' : '#2563eb'} />
                </mesh>
                {/* دایره بالای پین */}
                <mesh position={[0, 0.35, 0]}>
                    <sphereGeometry args={[0.25, 16, 16]} />
                    <meshStandardMaterial color={isSelected ? '#1d4ed8' : '#2563eb'} />
                </mesh>
                {/* نقطه سفید وسط پین */}
                <mesh position={[0, 0.35, 0.2]}>
                    <sphereGeometry args={[0.08, 16, 16]} />
                    <meshStandardMaterial color="#ffffff" />
                </mesh>
            </Float>
        </group>
    );
}

// پالت‌های کالا در محوطه
function CargoPallet({ position, receipt, isSelected, onSelect }: {
    position: [number, number, number];
    receipt?: InboundReceiptSummary;
    isSelected: boolean;
    onSelect: () => void;
}) {
    const [hovered, setHovered] = useState(false);

    return (
        <group
            position={position}
            onClick={(e) => { e.stopPropagation(); onSelect(); }}
            onPointerOver={() => setHovered(true)}
            onPointerOut={() => setHovered(false)}
        >
            {/* چوب پالت */}
            <mesh position={[0, 0.05, 0]}>
                <boxGeometry args={[1.2, 0.08, 1.2]} />
                <meshStandardMaterial color="#c28b55" />
            </mesh>

            {/* کارتن‌های روی پالت (رنگ کرم خاکی صنعتی مثل عکس) */}
            {[-0.28, 0.28].map((x, i) =>
                [-0.28, 0.28].map((z, j) => (
                    <mesh key={`${i}-${j}`} position={[x, 0.38, z]}>
                        <boxGeometry args={[0.5, 0.55, 0.5]} />
                        <meshStandardMaterial
                            color={isSelected ? '#2563eb' : (hovered ? '#f59e0b' : '#d4a373')}
                            roughness={0.7}
                        />
                    </mesh>
                ))
            )}

            {/* مپ پین آبی بالای پالت فعال */}
            {receipt && (
                <MapPin isSelected={isSelected} onClick={onSelect} />
            )}
        </group>
    );
}

// کامیون بارگیری (Truck)
function DeliveryTruck({ position }: { position: [number, number, number] }) {
    return (
        <group position={position} rotation={[0, -Math.PI / 2, 0]}>
            {/* کابین آبی جلوی کامیون */}
            <mesh position={[2, 0.75, 0]}>
                <boxGeometry args={[1.3, 1.3, 1.6]} />
                <meshStandardMaterial color="#2563eb" />
            </mesh>
            {/* شیشه جلو */}
            <mesh position={[2.4, 0.95, 0]}>
                <boxGeometry args={[0.55, 0.55, 1.4]} />
                <meshStandardMaterial color="#bfdbfe" roughness={0.1} />
            </mesh>
            {/* کانتینر سفید پشت */}
            <mesh position={[-0.2, 1.1, 0]}>
                <boxGeometry args={[3.2, 1.9, 1.7]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.3} />
            </mesh>
            {/* چرخ‌ها */}
            {[-1.2, 0.8, 2].map((x, i) => (
                <React.Fragment key={i}>
                    <mesh position={[x, 0.25, 0.85]} rotation={[Math.PI / 2, 0, 0]}>
                        <cylinderGeometry args={[0.3, 0.3, 0.2, 16]} />
                        <meshStandardMaterial color="#1e293b" />
                    </mesh>
                    <mesh position={[x, 0.25, -0.85]} rotation={[Math.PI / 2, 0, 0]}>
                        <cylinderGeometry args={[0.3, 0.3, 0.2, 16]} />
                        <meshStandardMaterial color="#1e293b" />
                    </mesh>
                </React.Fragment>
            ))}
        </group>
    );
}

// لیفتراک زرد صنعتی (Forklift)
function Forklift({ position }: { position: [number, number, number] }) {
    return (
        <group position={position} rotation={[0, Math.PI / 3, 0]}>
            {/* بدنه زرد */}
            <mesh position={[0, 0.45, 0]}>
                <boxGeometry args={[1.1, 0.6, 0.8]} />
                <meshStandardMaterial color="#eab308" />
            </mesh>
            {/* کابین فلزی مشکی */}
            <mesh position={[-0.1, 1, 0]}>
                <boxGeometry args={[0.7, 0.7, 0.7]} />
                <meshStandardMaterial color="#1e293b" wireframe />
            </mesh>
            {/* دکل بالابر و شاخک‌ها */}
            <mesh position={[0.65, 0.8, 0]}>
                <boxGeometry args={[0.1, 1.4, 0.6]} />
                <meshStandardMaterial color="#334155" />
            </mesh>
            {/* چرخ‌ها */}
            {[-0.35, 0.35].map((x, i) => (
                <mesh key={i} position={[x, 0.2, 0.42]} rotation={[Math.PI / 2, 0, 0]}>
                    <cylinderGeometry args={[0.2, 0.2, 0.15, 16]} />
                    <meshStandardMaterial color="#0f172a" />
                </mesh>
            ))}
        </group>
    );
}

// ساختمان انبار و داک‌های D1 تا D4 با کرکره آبی
// ساختمان کامل انبار با دیوارها، سقف صنعتی و یونیت‌های تهویه
function WarehouseBuilding() {
    const docks = ['D1', 'D2', 'D3', 'D4'];
    const buildingWidth = 26;
    const buildingHeight = 5;
    const buildingDepth = 10;

    return (
        <group position={[0, 0, -5]}>
            {/* ۱. دیوار جلویی (نمای داک‌ها) */}
            <mesh position={[0, buildingHeight / 2, 0]} receiveShadow castShadow>
                <boxGeometry args={[buildingWidth, buildingHeight, 0.4]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.8} />
            </mesh>

            {/* ۲. دیوار پشتی */}
            <mesh position={[0, buildingHeight / 2, -buildingDepth]} receiveShadow>
                <boxGeometry args={[buildingWidth, buildingHeight, 0.4]} />
                <meshStandardMaterial color="#e2e8f0" roughness={0.9} />
            </mesh>

            {/* ۳. دیوارهای کناری (چپ و راست) */}
            <mesh position={[-buildingWidth / 2, buildingHeight / 2, -buildingDepth / 2]} receiveShadow castShadow>
                <boxGeometry args={[0.4, buildingHeight, buildingDepth]} />
                <meshStandardMaterial color="#f1f5f9" roughness={0.8} />
            </mesh>
            <mesh position={[buildingWidth / 2, buildingHeight / 2, -buildingDepth / 2]} receiveShadow castShadow>
                <boxGeometry args={[0.4, buildingHeight, buildingDepth]} />
                <meshStandardMaterial color="#f1f5f9" roughness={0.8} />
            </mesh>

            {/* ۴. سقف صنعتی تخت انبار */}
            <mesh position={[0, buildingHeight + 0.05, -buildingDepth / 2]} receiveShadow>
                <boxGeometry args={[buildingWidth + 0.2, 0.15, buildingDepth + 0.2]} />
                <meshStandardMaterial color="#cbd5e1" roughness={0.7} />
            </mesh>

            {/* ۵. نوار فلاشینگ آبی دور تا دور لبه سقف (Roof Trim) */}
            {/* لبه جلو */}
            <mesh position={[0, buildingHeight + 0.2, 0.15]}>
                <boxGeometry args={[buildingWidth + 0.6, 0.35, 0.3]} />
                <meshStandardMaterial color="#1d4ed8" roughness={0.4} />
            </mesh>
            {/* لبه چپ */}
            <mesh position={[-buildingWidth / 2 - 0.15, buildingHeight + 0.2, -buildingDepth / 2]}>
                <boxGeometry args={[0.3, 0.35, buildingDepth + 0.6]} />
                <meshStandardMaterial color="#1d4ed8" roughness={0.4} />
            </mesh>
            {/* لبه راست */}
            <mesh position={[buildingWidth / 2 + 0.15, buildingHeight + 0.2, -buildingDepth / 2]}>
                <boxGeometry args={[0.3, 0.35, buildingDepth + 0.6]} />
                <meshStandardMaterial color="#1d4ed8" roughness={0.4} />
            </mesh>

            {/* ۶. یونیت‌های تهویه صنعتی (HVAC) روی سقف برای زیبایی بصری */}
            {[-5, 4].map((x, idx) => (
                <group key={idx} position={[x, buildingHeight + 0.45, -5]}>
                    <mesh castShadow>
                        <boxGeometry args={[1.8, 0.7, 1.4]} />
                        <meshStandardMaterial color="#94a3b8" metalness={0.5} roughness={0.4} />
                    </mesh>
                    <mesh position={[0, 0.4, 0]}>
                        <cylinderGeometry args={[0.45, 0.45, 0.15, 16]} />
                        <meshStandardMaterial color="#334155" />
                    </mesh>
                </group>
            ))}

            {/* ۷. دهانه‌های داک و کرکره‌ها */}
            {docks.map((dock, i) => {
                const xPos = -7.5 + i * 4.8;
                return (
                    <group key={dock} position={[xPos, 0, 0.22]}>
                        {/* دهانه ورودی داک */}
                        <mesh position={[0, 1.3, 0]}>
                            <planeGeometry args={[2.4, 2.6]} />
                            <meshStandardMaterial color="#0f172a" />
                        </mesh>
                        {/* فریم بالای داک */}
                        <mesh position={[0, 2.65, 0.02]}>
                            <planeGeometry args={[2.6, 0.3]} />
                            <meshStandardMaterial color="#1e40af" />
                        </mesh>
                        {/* کد داک */}
                        <Html position={[0, 2.65, 0.05]} center transform>
                            <div className="text-[9px] font-black text-white px-2 tracking-wider select-none">
                                {dock}
                            </div>
                        </Html>
                        {/* کارتن‌های آماده داخل ورودی داک */}
                        <mesh position={[0, 0.5, -0.4]}>
                            <boxGeometry args={[1, 1, 1]} />
                            <meshStandardMaterial color="#d4a373" />
                        </mesh>
                    </group>
                );
            })}
        </group>
    );
}

export default function IsometricWarehouse({ receipts, selectedReceiptId, onSelectReceipt }: Props) {
    const controlsRef = useRef<any>(null);

    return (
        <div className="w-full h-full bg-[#e8edf5]">
            <Canvas shadows>
                {/* دوربین دقیقاً ایزومتریک ارتوگرافیک مشابه تصویر رفرنس */}
                <OrthographicCamera
                    makeDefault
                    zoom={38}
                    position={[20, 22, 20]}
                    near={-50}
                    far={200}
                />

                {/* نورپردازی روز استودیویی نرم */}
                <ambientLight intensity={0.9} />
                <directionalLight
                    position={[15, 25, 15]}
                    intensity={1.2}
                    castShadow
                    shadow-mapSize={[2048, 2048]}
                />
                <directionalLight position={[-10, 15, -10]} intensity={0.4} />

                {/* زمین آسفالت خاکستری روشن محوطه */}
                <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
                    <planeGeometry args={[60, 60]} />
                    <meshStandardMaterial color="#e2e8f0" />
                </mesh>

                {/* خط‌کشی زرد محل پارک و تخلیه داک‌ها */}
                {[-7.5, -2.7, 2.1, 6.9].map((x, i) => (
                    <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.01, -1.8]}>
                        <planeGeometry args={[2.5, 4.2]} />
                        <meshBasicMaterial color="#fef08a" wireframe />
                    </mesh>
                ))}

                {/* ساختمان انبار و سکوها */}
                <WarehouseBuilding />

                {/* کامیون پارک شده جلوی داک ۱ در حال تخلیه بار */}
                <DeliveryTruck position={[-7.5, 0, -1.2]} />

                {/* لیفتراک زرد در حال جابجایی بار */}
                <Forklift position={[-2, 0, 1.5]} />

                {/* پالت‌های در حال تخلیه در محوطه (کاملاً داینامیک بر اساس محموله‌های Unloading) */}
                {receipts.map((receipt, index) => {
                    const slotPositions: [number, number, number][] = [
                        [2, 0, 2.5],
                        [4.2, 0, 2.5],
                        [3.1, 0, 4.5],
                        [5.5, 0, 4.5]
                    ];
                    const position = slotPositions[index] || [2 + index * 1.8, 0, 2.5];

                    return (
                        <CargoPallet
                            key={receipt.id}
                            position={position}
                            receipt={receipt}
                            isSelected={selectedReceiptId === receipt.id}
                            onSelect={() => onSelectReceipt(receipt.id)}
                        />
                    );
                })}

                <OrbitControls
                    ref={controlsRef}
                    enableRotate={true}
                    maxPolarAngle={Math.PI / 2.2}
                    minZoom={25}
                    maxZoom={65}
                />
            </Canvas>
        </div>
    );
}