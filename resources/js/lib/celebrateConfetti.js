/**
 * Short canvas confetti burst. No third-party dependency.
 * Skips when the user prefers reduced motion.
 */

const COLORS = ['#3d4f2f', '#f2b82e', '#c4a574', '#5c6b4a', '#e8d5a3', '#1f2a18'];

function prefersReducedMotion() {
    if (typeof window === 'undefined' || !window.matchMedia) {
        return false;
    }
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * @param {{ durationMs?: number, particleCount?: number }} [options]
 */
export function celebrateConfetti(options = {}) {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
        return;
    }
    if (prefersReducedMotion()) {
        return;
    }

    const durationMs = options.durationMs ?? 1800;
    const particleCount = options.particleCount ?? 90;
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText =
        'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999';
    document.body.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    if (!ctx) {
        canvas.remove();
        return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
        canvas.width = Math.floor(window.innerWidth * dpr);
        canvas.height = Math.floor(window.innerHeight * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const originX = window.innerWidth / 2;
    const originY = window.innerHeight * 0.28;
    const particles = Array.from({ length: particleCount }, () => {
        const angle = Math.random() * Math.PI * 2;
        const speed = 4 + Math.random() * 9;
        return {
            x: originX,
            y: originY,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 4,
            size: 3 + Math.random() * 5,
            color: COLORS[Math.floor(Math.random() * COLORS.length)],
            rotation: Math.random() * Math.PI,
            spin: (Math.random() - 0.5) * 0.3,
            life: 1,
        };
    });

    const started = performance.now();
    let frame = 0;

    const tick = (now) => {
        const elapsed = now - started;
        if (elapsed >= durationMs) {
            cancelAnimationFrame(frame);
            window.removeEventListener('resize', resize);
            canvas.remove();
            return;
        }

        const fade = 1 - elapsed / durationMs;
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

        for (const p of particles) {
            p.vy += 0.18;
            p.vx *= 0.99;
            p.x += p.vx;
            p.y += p.vy;
            p.rotation += p.spin;
            p.life = fade;

            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rotation);
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.fillStyle = p.color;
            ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
            ctx.restore();
        }

        frame = requestAnimationFrame(tick);
    };

    window.addEventListener('resize', resize);
    frame = requestAnimationFrame(tick);
}
