const DIAMOND_SIZE = 128;
const ROW_STEP = DIAMOND_SIZE / 2;
const TILE_DURATION = 0.36;
const FADE_IN_DURATION = 0.5;
const FADE_OUT_DURATION = 0.55;

export class TransitionSystem {
    constructor(canvas, assets) {
        this.canvas = canvas;
        this.transitionSprite = assets.transition;
        this.state = 'idle'; // idle, fading-in, covered, fading-out
        this.progress = 0;
        this.diamonds = [];
        this.onCoverCallback = null;
        this.onCompleteCallback = null;
        this._initializeDiamonds();
    }

    _initializeDiamonds() {
        if (!this.transitionSprite) return;
        const { width, height } = this.canvas;
        for (let y = 0; y <= height + ROW_STEP; y += ROW_STEP) {
            const offset = y % DIAMOND_SIZE;
            for (let x = offset - DIAMOND_SIZE; x <= width + DIAMOND_SIZE; x += DIAMOND_SIZE) {
                const diagonal = Math.min(1, Math.max(0, (x + y) / (width + height)));
                this.diamonds.push({ x, y, delay: diagonal * (1 - TILE_DURATION) });
            }
        }
    }

    start(onCover, onComplete) {
        if (this.state !== 'idle') return;
        this.state = 'fading-in';
        this.progress = 0;
        this.onCoverCallback = onCover;
        this.onCompleteCallback = onComplete;
    }

    update(dt) {
        if (this.state === 'idle') return;

        if (this.state === 'fading-in') {
            this.progress += dt / FADE_IN_DURATION;
            if (this.progress >= 1) {
                this.progress = 1;
                this.state = 'covered';
                const onCover = this.onCoverCallback;
                this.onCoverCallback = null;
                Promise.resolve().then(onCover).catch(error => {
                    console.error('Could not load the next level:', error);
                }).finally(() => {
                    this.state = 'fading-out';
                });
            }
        } else if (this.state === 'fading-out') {
            this.progress -= dt / FADE_OUT_DURATION;
            if (this.progress <= 0) {
                this.progress = 0;
                this.state = 'idle';
                if (this.onCompleteCallback) {
                    this.onCompleteCallback();
                    this.onCompleteCallback = null;
                }
            }
        }
    }

    render(ctx) {
        if (this.state === 'idle' || !this.transitionSprite) return;

        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);

        for (const diamond of this.diamonds) {
            // Progress counts down during reveal, so mirror the delay to keep moving southeast.
            const delay = this.state === 'fading-out' ? 1 - TILE_DURATION - diamond.delay : diamond.delay;
            const progress = Math.max(0, Math.min(1, (this.progress - delay) / TILE_DURATION));
            if (progress > 0) {
                const scale = progress * progress * (3 - 2 * progress);
                // A small overlap closes the seams between full-size diamonds.
                const scaledSize = (DIAMOND_SIZE + 4) * scale;
                ctx.drawImage(
                    this.transitionSprite,
                    diamond.x - scaledSize / 2,
                    diamond.y - scaledSize / 2,
                    scaledSize,
                    scaledSize
                );
            }
        }
        ctx.restore();
    }
}