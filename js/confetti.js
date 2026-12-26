/**
 * ============================================================
 * js/confetti.js - 칠교 7색 색종이 폭죽 애니메이션
 * ============================================================
 * 초보자(교육자) 안내:
 * - 퍼즐을 완성했을 때 화면 전체에 반짝이는 7가지 칠교 색상의
 *   종이 꽃가루가 흩날리는 축하 효과입니다.
 * - 색상은 styles.css의 :root CSS 변수에서 읽어오므로,
 *   라이트/다크 모드에 맞춰 자동으로 색감이 어울립니다!
 */

const PIECE_COLOR_VARS = [
  '--piece-L1',
  '--piece-L2',
  '--piece-M',
  '--piece-SQ',
  '--piece-P',
  '--piece-S1',
  '--piece-S2',
];

export class ConfettiCannon {
  constructor(canvasEl) {
    this.canvas = canvasEl;
    this.ctx = canvasEl ? canvasEl.getContext('2d') : null;
    this.particles = [];
    this.rafId = null;
    this._handleResize = this._resize.bind(this);
    if (typeof window !== 'undefined' && this.canvas) {
      this._resize();
      window.addEventListener('resize', this._handleResize);
    }
  }

  _resize() {
    if (!this.canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  _getPalette() {
    const styles = getComputedStyle(document.documentElement);
    const colors = PIECE_COLOR_VARS.map((v) => styles.getPropertyValue(v).trim()).filter(Boolean);
    return colors.length > 0 ? colors : ['#FF6B81'];
  }

  /** 폭죽 발사! */
  burst(count = 95) {
    if (!this.ctx || !this.canvas) return;
    this._resize();
    const palette = this._getPalette();

    const origins = [
      { x: this.width * 0.25, y: this.height * 0.55 },
      { x: this.width * 0.75, y: this.height * 0.55 },
      { x: this.width * 0.5, y: this.height * 0.35 },
    ];

    for (let i = 0; i < count; i += 1) {
      const origin = origins[i % origins.length];
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.45;
      const speed = 5 + Math.random() * 8.5;
      this.particles.push({
        x: origin.x + (Math.random() - 0.5) * 40,
        y: origin.y + (Math.random() - 0.5) * 30,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.5,
        size: 7 + Math.random() * 7,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.24,
        color: palette[i % palette.length],
        shape: i % 3 === 0 ? 'triangle' : i % 3 === 1 ? 'rect' : 'circle',
        alpha: 1,
        life: 0,
        maxLife: 110 + Math.random() * 55,
      });
    }

    if (!this.rafId) {
      this._tick();
    }
  }

  _tick() {
    if (!this.ctx) return;
    this.ctx.clearRect(0, 0, this.width, this.height);

    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.life += 1;
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.22; // 중력
      p.vx *= 0.99; // 공기 저항
      p.rotation += p.vRot;
      p.alpha = Math.max(0, 1 - Math.pow(p.life / p.maxLife, 2));

      if (p.life >= p.maxLife || p.y > this.height + 40) {
        this.particles.splice(i, 1);
        continue;
      }

      this.ctx.save();
      this.ctx.translate(p.x, p.y);
      this.ctx.rotate(p.rotation);
      this.ctx.globalAlpha = p.alpha;
      this.ctx.fillStyle = p.color;

      if (p.shape === 'triangle') {
        this.ctx.beginPath();
        this.ctx.moveTo(0, -p.size * 0.7);
        this.ctx.lineTo(p.size * 0.7, p.size * 0.6);
        this.ctx.lineTo(-p.size * 0.7, p.size * 0.6);
        this.ctx.closePath();
        this.ctx.fill();
      } else if (p.shape === 'circle') {
        this.ctx.beginPath();
        this.ctx.arc(0, 0, p.size * 0.42, 0, Math.PI * 2);
        this.ctx.fill();
      } else {
        this.ctx.fillRect(-p.size / 2, -p.size * 0.34, p.size, p.size * 0.68);
      }

      this.ctx.restore();
    }

    if (this.particles.length > 0) {
      this.rafId = window.requestAnimationFrame(() => this._tick());
    } else {
      this.rafId = null;
      this.ctx.clearRect(0, 0, this.width, this.height);
    }
  }

  destroy() {
    if (this.rafId) window.cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this._handleResize);
  }
}
