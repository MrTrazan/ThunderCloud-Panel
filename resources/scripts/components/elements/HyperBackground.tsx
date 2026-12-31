import React, { useEffect, useMemo, useRef, useState } from 'react';
import { hexToRgbTuple, useHyperPrefs } from '@/lib/thundercloud';

/**
 * Simplified world land-mass polygon outlines in [lon, lat] degrees.
 * Rasterized once onto a tiny offscreen mask so the 3D dotted globe shows
 * crisp, recognizable continents matching Hyper V1's bottom-center halftone globe.
 */
const CONTINENT_POLYGONS: number[][][] = [
    // North America
    [
        [-168, 65], [-162, 70], [-140, 70], [-125, 70], [-110, 68], [-95, 70],
        [-80, 66], [-64, 60], [-56, 52], [-66, 45], [-70, 42], [-76, 35],
        [-81, 25], [-84, 30], [-90, 29], [-97, 26], [-96, 19], [-88, 21],
        [-84, 10], [-78, 8], [-82, 9], [-88, 13], [-95, 16], [-105, 20],
        [-111, 24], [-117, 32], [-123, 38], [-125, 49], [-132, 56], [-145, 60],
        [-155, 57], [-164, 55],
    ],
    // Greenland
    [
        [-52, 60], [-42, 60], [-30, 68], [-20, 76], [-24, 82], [-50, 82],
        [-64, 78], [-58, 70],
    ],
    // South America
    [
        [-78, 9], [-70, 12], [-62, 10], [-52, 5], [-42, -3], [-35, -6],
        [-38, -14], [-42, -23], [-48, -28], [-54, -34], [-60, -39], [-66, -46],
        [-68, -55], [-74, -52], [-74, -42], [-72, -30], [-71, -18], [-81, -5],
        [-79, 2],
    ],
    // Europe
    [
        [-9, 37], [-9, 43], [-4, 48], [2, 51], [8, 54], [11, 58], [5, 61],
        [10, 66], [20, 70], [32, 69], [42, 66], [52, 66], [56, 58], [46, 52],
        [40, 46], [30, 46], [26, 41], [23, 37], [16, 40], [12, 44], [6, 44],
        [2, 42], [-2, 37],
    ],
    // UK & Ireland
    [
        [-6, 50], [2, 51], [0, 56], [-4, 58], [-8, 55], [-10, 52],
    ],
    // Africa
    [
        [-17, 15], [-12, 24], [-6, 35], [10, 37], [22, 32], [32, 31],
        [36, 22], [43, 12], [51, 11], [44, 0], [40, -10], [35, -20],
        [32, -28], [24, -34], [18, -34], [14, -22], [11, -10], [9, 4],
        [-2, 5], [-12, 6], [-17, 11],
    ],
    // Madagascar
    [
        [44, -25], [47, -25], [50, -14], [47, -14],
    ],
    // Asia (mainland + Middle East + India + SE Asia)
    [
        [26, 41], [40, 46], [52, 66], [68, 70], [90, 74], [115, 73],
        [140, 72], [165, 68], [174, 65], [162, 58], [148, 58], [141, 52],
        [135, 44], [128, 38], [122, 31], [120, 23], [112, 21], [108, 12],
        [104, 2], [99, 10], [96, 17], [90, 22], [82, 16], [77, 8],
        [72, 18], [67, 25], [58, 25], [56, 22], [52, 16], [44, 13],
        [36, 22], [34, 31], [30, 37],
    ],
    // Japan
    [
        [130, 31], [134, 34], [140, 36], [144, 44], [140, 43], [136, 37],
        [130, 33],
    ],
    // Indonesia / Maritime SE Asia
    [
        [96, 5], [104, -5], [115, -8], [124, -8], [120, 1], [114, 4],
        [102, 2],
    ],
    // Australia
    [
        [114, -22], [122, -17], [131, -12], [136, -13], [142, -11],
        [148, -20], [153, -28], [150, -37], [141, -38], [132, -32],
        [120, -34], [114, -34], [113, -26],
    ],
    // New Zealand
    [
        [167, -46], [173, -41], [177, -36], [174, -35], [171, -42],
    ],
    // Antarctica strip
    [
        [-180, -72], [-120, -71], [-60, -68], [0, -71], [60, -69],
        [120, -68], [180, -72], [180, -90], [-180, -90],
    ],
];

function buildLandMask(): Uint8Array {
    const W = 360;
    const H = 180;
    const mask = new Uint8Array(W * H);

    const pointInPoly = (lon: number, lat: number, poly: number[][]) => {
        let inside = false;
        for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
            const xi = poly[i][0];
            const yi = poly[i][1];
            const xj = poly[j][0];
            const yj = poly[j][1];
            const intersect = yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-9) + xi;
            if (intersect) inside = !inside;
        }
        return inside;
    };

    for (let y = 0; y < H; y++) {
        const lat = 90 - y - 0.5;
        for (let x = 0; x < W; x++) {
            const lon = x - 180 + 0.5;
            for (let p = 0; p < CONTINENT_POLYGONS.length; p++) {
                if (pointInPoly(lon, lat, CONTINENT_POLYGONS[p])) {
                    mask[y * W + x] = 1;
                    break;
                }
            }
        }
    }
    return mask;
}

interface GlobePoint {
    x: number;
    y: number;
    z: number;
    isLand: boolean;
}

function buildGlobePoints(mask: Uint8Array): GlobePoint[] {
    const points: GlobePoint[] = [];
    // Crisply spaced halftone lattice tuned for 60fps UI responsiveness
    const latStep = 3.2;
    for (let lat = -78; lat <= 78; lat += latStep) {
        const latRad = (lat * Math.PI) / 180;
        const cosLat = Math.cos(latRad);
        const sinLat = Math.sin(latRad);
        const count = Math.max(8, Math.round(116 * cosLat));
        for (let i = 0; i < count; i++) {
            const lon = (i / count) * 360 - 180;
            const lonRad = (lon * Math.PI) / 180;
            const mx = Math.max(0, Math.min(359, Math.floor(lon + 180)));
            const my = Math.max(0, Math.min(179, Math.floor(90 - lat)));
            const isLand = mask[my * 360 + mx] === 1;
            points.push({
                x: cosLat * Math.cos(lonRad),
                y: sinLat,
                z: cosLat * Math.sin(lonRad),
                isLand,
            });
        }
    }
    return points;
}

interface Star {
    x: number;
    y: number;
    r: number;
    alpha: number;
    twinkleSpeed: number;
    phase: number;
    vx: number;
    vy: number;
}

function useIsMobile(): boolean {
    const [mobile, setMobile] = useState(() => (typeof window !== 'undefined' ? window.innerWidth <= 768 : false));
    useEffect(() => {
        const onResize = () => setMobile(window.innerWidth <= 768);
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);
    return mobile;
}

export default function HyperBackground() {
    const [prefs] = useHyperPrefs();
    const isMobile = useIsMobile();
    const starsCanvasRef = useRef<HTMLCanvasElement>(null);
    const globeCanvasRef = useRef<HTMLCanvasElement>(null);

    const globePoints = useMemo(() => {
        const mask = buildLandMask();
        return buildGlobePoints(mask);
    }, []);

    const effectAnimating = prefs.showEffect && prefs.animateEffect && !(isMobile && prefs.stopEffectOnMobile);
    const starsAnimating = prefs.showStars && prefs.animateStars && !(isMobile && prefs.stopStarsOnMobile);
    const globeAnimating = prefs.showGlobe && prefs.animateGlobe && !(isMobile && prefs.stopGlobeOnMobile);
    const isAuthRoute =
        typeof window !== 'undefined' && window.location.pathname.startsWith('/auth');
    const customBgSrc = ((isAuthRoute && prefs.loginBgUrl?.trim()) || prefs.customBgUrl || '').trim();
    const hasCustomBg = (isAuthRoute && Boolean(prefs.loginBgUrl?.trim())) || (prefs.showCustomBg && Boolean(customBgSrc));
    const customBgOpacity = Math.max(0, Math.min(100, prefs.customBgOpacity ?? 65)) / 100;
    const customBgBlur = Math.max(0, Math.min(24, prefs.customBgBlur ?? 0));
    const customBgStyle: React.CSSProperties = {
        opacity: customBgOpacity,
        filter: customBgBlur > 0 ? `blur(${customBgBlur}px)` : undefined,
        transform: customBgBlur > 0 ? 'scale(1.06)' : undefined,
    };

    // Stars Canvas
    useEffect(() => {
        const canvas = starsCanvasRef.current;
        if (!canvas || !prefs.showStars) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        let raf = 0;
        let width = window.innerWidth;
        let height = window.innerHeight;
        let lastFrame = 0;

        const resize = () => {
            width = window.innerWidth;
            height = window.innerHeight;
            canvas.width = width;
            canvas.height = height;
            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;
        };
        resize();
        window.addEventListener('resize', resize);

        const starCount = isMobile ? 55 : 110;
        const stars: Star[] = Array.from({ length: starCount }, (_, i) => {
            const seed = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
            const frac = (n: number) => n - Math.floor(n);
            const r1 = frac(seed);
            const r2 = frac(Math.sin(i * 93.9898 + 12.345) * 19283.1234);
            const r3 = frac(Math.sin(i * 41.1234 + 65.432) * 51823.4321);
            return {
                x: r1 * width,
                y: r2 * height,
                r: r3 > 0.92 ? 1.8 : r3 > 0.7 ? 1.25 : 0.85,
                alpha: 0.25 + r3 * 0.65,
                twinkleSpeed: 0.6 + r1 * 1.4,
                phase: r2 * Math.PI * 2,
                vx: (r1 - 0.5) * 0.06,
                vy: -0.03 - r3 * 0.07,
            };
        });

        const draw = (t: number) => {
            if (starsAnimating && document.hidden) {
                raf = requestAnimationFrame(draw);
                return;
            }
            if (starsAnimating && lastFrame !== 0 && t - lastFrame < 33) {
                raf = requestAnimationFrame(draw);
                return;
            }
            lastFrame = t;
            ctx.clearRect(0, 0, width, height);
            for (let i = 0; i < stars.length; i++) {
                const s = stars[i];
                if (starsAnimating) {
                    s.x = (s.x + s.vx + width) % width;
                    s.y = (s.y + s.vy + height) % height;
                }
                const pulse = starsAnimating ? 0.55 + 0.45 * Math.sin(t * 0.0012 * s.twinkleSpeed + s.phase) : 1;
                const a = Math.min(1, s.alpha * pulse);
                ctx.fillStyle = `rgba(255, 255, 255, ${a.toFixed(2)})`;
                ctx.fillRect(s.x, s.y, s.r * 2, s.r * 2);
            }
            if (starsAnimating) {
                raf = requestAnimationFrame(draw);
            }
        };

        draw(0);
        return () => {
            cancelAnimationFrame(raf);
            window.removeEventListener('resize', resize);
        };
    }, [prefs.showStars, starsAnimating, isMobile]);

    // 3D Dotted World Globe Canvas (anchored bottom center)
    useEffect(() => {
        const canvas = globeCanvasRef.current;
        if (!canvas || !prefs.showGlobe) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        let raf = 0;
        let width = window.innerWidth;
        let height = window.innerHeight;
        let lastFrame = 0;

        const [pr, pg, pb] = hexToRgbTuple(prefs.colors.primary);
        let radius = Math.min(Math.max(width * 0.44, 380), 610);
        let cx = width * 0.5;
        let cy = height + radius * 0.61;
        let aura: CanvasGradient;
        let coreGrad: CanvasGradient;

        const buildGradients = () => {
            radius = Math.min(Math.max(width * 0.44, 380), 610);
            cx = width * 0.5;
            cy = height + radius * 0.61;
            aura = ctx.createRadialGradient(cx, cy, radius * 0.56, cx, cy, radius * 1.28);
            aura.addColorStop(0, `rgba(${pr}, ${pg}, ${pb}, 0.0)`);
            aura.addColorStop(0.58, `rgba(${pr}, ${pg}, ${pb}, 0.28)`);
            aura.addColorStop(0.74, `rgba(${pr}, ${pg}, ${pb}, 0.18)`);
            aura.addColorStop(1, `rgba(${pr}, ${pg}, ${pb}, 0.0)`);

            coreGrad = ctx.createRadialGradient(cx, cy, radius * 0.22, cx, cy, radius);
            coreGrad.addColorStop(0, 'rgba(8, 7, 7, 0.96)');
            coreGrad.addColorStop(0.84, 'rgba(8, 7, 7, 0.88)');
            coreGrad.addColorStop(1, 'rgba(8, 7, 7, 0.0)');
        };

        const resize = () => {
            width = window.innerWidth;
            height = window.innerHeight;
            canvas.width = width;
            canvas.height = height;
            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;
            buildGradients();
        };
        resize();
        window.addEventListener('resize', resize);

        const landRgb = `${Math.min(255, pr + 52)}, ${Math.min(255, pg + 48)}, ${Math.min(255, pb + 48)}`;
        const oceanRgb = `${Math.min(255, pr + 26)}, ${Math.min(255, pg + 24)}, ${Math.min(255, pb + 24)}`;
        const landStyles = [`rgba(${landRgb}, 0.34)`, `rgba(${landRgb}, 0.56)`, `rgba(${landRgb}, 0.78)`, `rgba(${landRgb}, 0.96)`];
        const oceanStyles = [`rgba(${oceanRgb}, 0.16)`, `rgba(${oceanRgb}, 0.28)`, `rgba(${oceanRgb}, 0.44)`];
        const tilt = 0.46;
        const cosTilt = Math.cos(tilt);
        const sinTilt = Math.sin(tilt);
        let rot = -0.35;

        const render = (t: number) => {
            if (globeAnimating && document.hidden) {
                raf = requestAnimationFrame(render);
                return;
            }
            if (globeAnimating && lastFrame !== 0 && t - lastFrame < 33) {
                raf = requestAnimationFrame(render);
                return;
            }
            lastFrame = t;
            ctx.clearRect(0, 0, width, height);

            ctx.fillStyle = aura;
            ctx.beginPath();
            ctx.arc(cx, cy, radius * 1.28, Math.PI * 0.94, Math.PI * 2.06);
            ctx.fill();

            ctx.fillStyle = coreGrad;
            ctx.beginPath();
            ctx.arc(cx, cy, radius, 0, Math.PI * 2);
            ctx.fill();

            const cosR = Math.cos(rot);
            const sinR = Math.sin(rot);
            const invRadius = 1 / radius;
            const landBuckets: number[][] = [[], [], [], []];
            const oceanBuckets: number[][] = [[], [], []];

            for (let i = 0; i < globePoints.length; i++) {
                const p = globePoints[i];
                const rx = p.x * cosR - p.z * sinR;
                const rz = p.x * sinR + p.z * cosR;
                const ry = p.y;

                const ty = ry * cosTilt - rz * sinTilt;
                const tz = ry * sinTilt + rz * cosTilt;

                if (tz < -0.02) continue;

                const sx = cx + rx * radius;
                const sy = cy - ty * radius;
                if (sy > height + 8 || sy < cy - radius - 8) continue;

                const depth = Math.max(0, Math.min(1, tz));
                const fadeBottom = Math.max(0, Math.min(1, (height - sy + 28) / (radius * 0.42)));
                const dx = sx - cx;
                const dy = sy - cy;
                const horizonBoost = Math.min(1, (dx * dx + dy * dy) * invRadius * invRadius) * 0.44;

                if (p.isLand) {
                    const size = 2.8 + depth * 2.6;
                    const alpha = (0.46 + depth * 0.48 + horizonBoost) * fadeBottom;
                    const bi = alpha > 0.85 ? 3 : alpha > 0.65 ? 2 : alpha > 0.42 ? 1 : 0;
                    landBuckets[bi].push(sx - size * 0.5, sy - size * 0.5, size);
                } else {
                    const size = 2.0 + depth * 1.4;
                    const alpha = (0.20 + depth * 0.18 + horizonBoost * 0.6) * fadeBottom;
                    const bi = alpha > 0.36 ? 2 : alpha > 0.22 ? 1 : 0;
                    oceanBuckets[bi].push(sx - size * 0.5, sy - size * 0.5, size);
                }
            }

            for (let b = 0; b < oceanBuckets.length; b++) {
                const arr = oceanBuckets[b];
                if (!arr.length) continue;
                ctx.fillStyle = oceanStyles[b];
                ctx.beginPath();
                for (let k = 0; k < arr.length; k += 3) {
                    ctx.rect(arr[k], arr[k + 1], arr[k + 2], arr[k + 2]);
                }
                ctx.fill();
            }

            for (let b = 0; b < landBuckets.length; b++) {
                const arr = landBuckets[b];
                if (!arr.length) continue;
                ctx.fillStyle = landStyles[b];
                ctx.beginPath();
                for (let k = 0; k < arr.length; k += 3) {
                    ctx.rect(arr[k], arr[k + 1], arr[k + 2], arr[k + 2]);
                }
                ctx.fill();
            }

            if (globeAnimating) {
                rot += 0.008;
                raf = requestAnimationFrame(render);
            }
        };

        render(0);
        return () => {
            cancelAnimationFrame(raf);
            window.removeEventListener('resize', resize);
        };
    }, [prefs.showGlobe, globeAnimating, prefs.colors.primary, globePoints]);

    return (
        <div className={'hp-bg-root'} aria-hidden={'true'}>
            {hasCustomBg && (
                prefs.customBgType === 'video' ? (
                    <video
                        className={'hp-bg-custom'}
                        src={customBgSrc}
                        style={customBgStyle}
                        autoPlay
                        loop
                        muted
                        playsInline
                    />
                ) : (
                    <img className={'hp-bg-custom'} src={customBgSrc} style={customBgStyle} alt={''} />
                )
            )}

            {prefs.showEffect && (
                <div
                    className={`hp-aurora-layer ${effectAnimating ? 'hp-aurora-layer--animate' : ''}`}
                    style={hasCustomBg ? { opacity: 0.42 } : undefined}
                >
                    <div className={'hp-aurora-band hp-aurora-band--1'} />
                    <div className={'hp-aurora-band hp-aurora-band--2'} />
                    <div className={'hp-aurora-band hp-aurora-band--3'} />
                </div>
            )}

            {prefs.showEffect && (
                <div className={'hp-aurora-horizon'} style={hasCustomBg ? { opacity: 0.45 } : undefined} />
            )}

            {prefs.showStars && <canvas ref={starsCanvasRef} className={'hp-canvas-layer'} />}

            {prefs.showGlobe && (
                <canvas
                    ref={globeCanvasRef}
                    className={'hp-canvas-layer'}
                    style={hasCustomBg ? { opacity: 0.6 } : undefined}
                />
            )}
        </div>
    );
}
