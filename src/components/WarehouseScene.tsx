import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Grid, Text, Float } from '@react-three/drei';
import * as THREE from 'three';
import {useRef, useState} from 'react';
import type { InboundReceiptSummary } from '../types/inbound';

interface Props {
    selectedReceipt: InboundReceiptSummary | null;
    onPalletClick: () => void;
    isScanning: boolean;
}

function Pallet({ receipt, onClick, isScanning }: { receipt: InboundReceiptSummary | null; onClick: () => void; isScanning: boolean }) {
    const [hovered, setHovered] = useState(false);
    const laserRef = useRef<THREE.Mesh>(null);
    const groupRef = useRef<THREE.Group>(null);

    // انیمیشن خط لیزر اسکنر سه‌بعدی
    useFrame((state) => {
        if (laserRef.current && isScanning) {
            laserRef.current.position.y = 0.45 + Math.sin(state.clock.elapsedTime * 5) * 0.4;
        }
        if (groupRef.current && receipt?.status === 'UnderInspection') {
            groupRef.current.position.y = 0.4 + Math.sin(state.clock.elapsedTime * 2) * 0.03;
        }
    });

    if (!receipt) return null;

    const boxColor =
        receipt.status === 'Completed' ? '#10b981' :
            receipt.status === 'UnderInspection' ? '#0ea5e9' :
                receipt.status === 'Cancelled' ? '#f43f5e' : '#f59e0b';

    return (
        <group
            ref={groupRef}
            position={[0, 0.4, 0]}
            onClick={(e) => {
                e.stopPropagation();
                onClick();
            }}
            onPointerOver={(e) => {
                e.stopPropagation();
                setHovered(true);
                document.body.style.cursor = 'pointer';
            }}
            onPointerOut={() => {
                setHovered(false);
                document.body.style.cursor = 'auto';
            }}
        >
            {/* چوب پالت زیرین */}
            <mesh position={[0, 0.05, 0]}>
                <boxGeometry args={[1.8, 0.1, 1.8]} />
                <meshStandardMaterial color="#78350f" roughness={0.9} />
            </mesh>

            {/* کارتن‌های محموله بار */}
            {[-0.45, 0.45].map((x, i) =>
                [-0.45, 0.45].map((z, j) => (
                    <mesh key={`${i}-${j}`} position={[x, 0.45, z]}>
                        <boxGeometry args={[0.75, 0.75, 0.75]} />
                        <meshStandardMaterial
                            color={hovered ? '#fbbf24' : boxColor}
                            metalness={0.2}
                            roughness={0.3}
                            emissive={hovered ? '#b45309' : '#000000'}
                            emissiveIntensity={hovered ? 0.4 : 0}
                        />
                    </mesh>
                ))
            )}

            {/* خط افقی لیزر اسکنر بارکد (وقتی در حال بازرسیه فعال میشه) */}
            {isScanning && (
                <mesh ref={laserRef} position={[0, 0.45, 0]}>
                    <planeGeometry args={[1.7, 1.7]} />
                    <meshBasicMaterial color="#ef4444" transparent opacity={0.6} side={THREE.DoubleSide} />
                </mesh>
            )}

            {/* پلاک دیجیتال معلق */}
            <Float speed={2} floatIntensity={0.6}>
                <Text position={[0, 1.45, 0]} fontSize={0.22} color="#ffffff" anchorX="center">
                    {`${receipt.receiptNumber} ${hovered ? '(برای اسکن کلیک کنید)' : ''}`}
                </Text>
            </Float>
        </group>
    );
}

export default function WarehouseScene({ selectedReceipt, onPalletClick, isScanning }: Props) {
    return (
        <div className="w-full h-full">
            <Canvas camera={{ position: [5, 4, 6], fov: 45 }}>
                <ambientLight intensity={0.6} />
                <directionalLight position={[8, 12, 8]} intensity={1.4} castShadow />
                <pointLight position={[0, 2.5, 0]} intensity={isScanning ? 3 : 1.8} color={isScanning ? '#ef4444' : '#38bdf8'} />

                <Grid
                    position={[0, -0.01, 0]}
                    args={[24, 24]}
                    cellColor="#1e293b"
                    sectionColor="#0284c7"
                    sectionSize={2}
                    fadeDistance={25}
                />

                {/* قفسه‌های انبار */}
                <group position={[0, 0, -4.5]}>
                    {[-4, -1.5, 1.5, 4].map((x, idx) => (
                        <group key={idx} position={[x, 0, 0]}>
                            <mesh position={[-0.9, 2, 0]}><boxGeometry args={[0.08, 4, 1]} /><meshStandardMaterial color="#334155" /></mesh>
                            <mesh position={[0.9, 2, 0]}><boxGeometry args={[0.08, 4, 1]} /><meshStandardMaterial color="#334155" /></mesh>
                            {[0.8, 2, 3.2].map((y, idy) => (
                                <mesh key={idy} position={[0, y, 0]}><boxGeometry args={[1.8, 0.08, 1]} /><meshStandardMaterial color="#eab308" /></mesh>
                            ))}
                        </group>
                    ))}
                </group>

                <Pallet receipt={selectedReceipt} onClick={onPalletClick} isScanning={isScanning} />
                <OrbitControls maxPolarAngle={Math.PI / 2.05} minDistance={3} maxDistance={15} />
            </Canvas>
        </div>
    );
}
