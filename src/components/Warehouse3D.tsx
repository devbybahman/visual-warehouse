import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Grid, Text, Float } from '@react-three/drei';
import * as THREE from 'three';

interface Warehouse3DProps {
    status: 'Shipped' | 'UnderInspection' | 'Completed' | 'Cancelled';
    onBoxClick?: () => void;
}

// ردیف قفسه‌های انبار
function StorageRacks() {
    return (
        <group position={[0, 0, -4]}>
            {[-4, -1.5, 1.5, 4].map((x, i) => (
                <group key={i} position={[x, 0, 0]}>
                    {/* ستون‌های قفسه فلزی */}
                    <mesh position={[-0.9, 2, 0]}>
                        <boxGeometry args={[0.08, 4, 1]} />
                        <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
                    </mesh>
                    <mesh position={[0.9, 2, 0]}>
                        <boxGeometry args={[0.08, 4, 1]} />
                        <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
                    </mesh>
                    {/* طبقات قفسه با رنگ زرد صنعتی */}
                    {[0.8, 2, 3.2].map((y, idx) => (
                        <mesh key={idx} position={[0, y, 0]}>
                            <boxGeometry args={[1.8, 0.08, 1]} />
                            <meshStandardMaterial color="#eab308" metalness={0.5} />
                        </mesh>
                    ))}
                </group>
            ))}
        </group>
    );
}

// پالت کالاهای رسید شده در حال بازرسی
function PalletCargo({ status, onClick }: { status: string; onClick?: () => void }) {
    const boxRef = useRef<THREE.Group>(null);

    // انیمیشن نرم معلق بودن هنگام بازرسی
    useFrame((state) => {
        if (boxRef.current && status === 'UnderInspection') {
            boxRef.current.position.y = 0.5 + Math.sin(state.clock.elapsedTime * 2) * 0.05;
        }
    });

    // رنگ پالت با توجه به وضعیت دیتابیس
    const boxColor =
        status === 'Completed' ? '#22c55e' : // سبز (شارژ شده در انبار)
            status === 'UnderInspection' ? '#38bdf8' : // آبی نئونی (QC)
                status === 'Cancelled' ? '#ef4444' : '#f59e0b'; // زرد (تخلیه اولیه)

    return (
        <group ref={boxRef} position={[0, 0.4, 0]} onClick={onClick}>
            {/* چوب پالت زیرین */}
            <mesh position={[0, 0.05, 0]}>
                <boxGeometry args={[1.6, 0.1, 1.6]} />
                <meshStandardMaterial color="#854d0e" roughness={0.9} />
            </mesh>

            {/* کارتن‌های محموله رسید */}
            {[-0.4, 0.4].map((x, i) =>
                [-0.4, 0.4].map((z, j) => (
                    <mesh key={`${i}-${j}`} position={[x, 0.45, z]}>
                        <boxGeometry args={[0.7, 0.7, 0.7]} />
                        <meshStandardMaterial color={boxColor} metalness={0.2} roughness={0.4} />
                    </mesh>
                ))
            )}

            {/* برچسب شناور سه‌بعدی روی پالت */}
            <Float speed={2} rotationIntensity={0} floatIntensity={0.5}>
                <Text
                    position={[0, 1.3, 0]}
                    fontSize={0.22}
                    color="#ffffff"
                    anchorX="center"
                    anchorY="middle"
                >
                    {status === 'UnderInspection' ? '🔎 در حال بازرسی QC' :
                        status === 'Completed' ? '✔ شارژ شده در قفسه' : '📦 بارگیری شده در سکو'}
                </Text>
            </Float>
        </group>
    );
}

export default function Warehouse3D({ status, onBoxClick }: Warehouse3DProps) {
    return (
        <div className="w-full h-screen bg-[#070b14] relative">
            <Canvas camera={{ position: [5, 4, 6], fov: 45 }}>
                {/* نورپردازی صنعتی */}
                <ambientLight intensity={0.6} />
                <directionalLight position={[10, 15, 10]} intensity={1.5} castShadow />
                <pointLight position={[0, 3, 0]} intensity={2} color="#38bdf8" />

                {/* گرید لیزری کف انبار */}
                <Grid
                    position={[0, -0.01, 0]}
                    args={[20, 20]}
                    cellColor="#1e293b"
                    sectionColor="#38bdf8"
                    sectionSize={2}
                    fadeDistance={25}
                />

                {/* خط کشی زرد و مشکی سکوی تخلیه بار */}
                <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]}>
                    <planeGeometry args={[3, 3]} />
                    <meshBasicMaterial color="#eab308" wireframe />
                </mesh>

                <StorageRacks />
                <PalletCargo status={status} onClick={onBoxClick} />

                {/* کنترل دوربین ۳۶۰ درجه توسط انباردار */}
                <OrbitControls maxPolarAngle={Math.PI / 2.1} minDistance={3} maxDistance={14} />
            </Canvas>
        </div>
    );
}