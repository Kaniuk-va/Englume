import { useLayoutEffect, useRef } from 'react';

const restingFrameMs = 4050;
const cycleDurationMs = 6710;

// Animate only the signal paths without re-rendering the entire SVG every frame.
function createBoardRenderer(figure) {
    const elements = new Map(
        Array.from(figure.querySelectorAll('[id]'), (element) => [element.id, element]),
    );
    const clamp = (v) => Math.max(0, Math.min(1, v));
    const setOpacity = (id, v) => elements.get(id).setAttribute('opacity', v.toFixed(3));
    const pathPulse = (id, amount, phase) => {
        setOpacity(id, amount);
        if (amount > 0)
            elements.get(id + 'Flow').setAttribute('stroke-dashoffset', (-phase % 39).toFixed(2));
    };

    function updateBoard(ms) {
        const signalStrength = (on, off, rise, fall) =>
            clamp((ms - on) / rise) * clamp((off - ms) / fall);
        const send = signalStrength(100, 1900, 185, 355);
        const cpu = signalStrength(740, 5990, 260, 460);
        const coreGlow = signalStrength(920, 2000, 200, 420);
        pathPulse('rail', 0.56 + 0.17 * cpu, ms * 0.072);
        pathPulse('inNet', 0.16 + 0.84 * send, ms * 0.14);
        setOpacity(
            'coreActive',
            0.07 + cpu * (0.64 + 0.15 * Math.sin(ms * 0.007)) + 0.14 * coreGlow,
        );
        setOpacity('callInput', send);
        setOpacity('callCPU', coreGlow);
        let lit = 0;
        for (let i = 0; i < 3; i++) {
            const start = 1440 + 740 * i;
            const drive = signalStrength(start, 6080 - i * 190, 230, 360);
            const light = signalStrength(start + 320, 6080 - i * 190, 185, 355);
            lit = Math.max(lit, light);
            pathPulse('out' + i, drive, (ms - start) * 0.116);
            pathPulse('return' + i, light * 0.88, (ms - start - 320) * 0.128);
            setOpacity('lamp' + i, 0.055 + light * 0.945);
        }
        setOpacity('callLED', lit);
    }

    return updateBoard;
}

export function useBoardAnimation(figure, isBoard, playing, reduceMotion) {
    const phase = useRef(restingFrameMs);
    useLayoutEffect(() => {
        if (!isBoard) return;
        const renderFrame = createBoardRenderer(figure.current);
        if (reduceMotion && !playing) phase.current = restingFrameMs;
        renderFrame(phase.current);
        if (!playing) return;

        let frameId;
        let previousTime = null;
        function animate(time) {
            if (previousTime === null) previousTime = time;
            const elapsed = time - previousTime;
            if (elapsed >= 30) {
                phase.current = (phase.current + Math.min(elapsed, 90)) % cycleDurationMs;
                previousTime = time;
                renderFrame(phase.current);
            }
            frameId = requestAnimationFrame(animate);
        }
        frameId = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(frameId);
    }, [figure, isBoard, playing, reduceMotion]);
}
