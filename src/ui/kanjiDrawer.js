import { sound } from '../audio/soundEngine.js';

export class KanjiDrawer {
  constructor(canvasEl, onComplete) {
    this.canvas = canvasEl;
    this.ctx = canvasEl.getContext('2d');
    this.onComplete = onComplete;

    this.ranger = null;
    this.isDrawing = false;
    this.userPaths = [];
    this.currentPath = [];
    this.particles = [];
    this.checkpoints = [];
    this.animFrame = null;
    this.active = false;
    this.completedTriggered = false;

    this._bindEvents();
  }

  _bindEvents() {
    const getPos = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      return {
        x: (clientX - rect.left) / rect.width,
        y: (clientY - rect.top) / rect.height
      };
    };

    const start = (e) => {
      if (!this.active || this.completedTriggered) return;
      e.preventDefault();
      this.isDrawing = true;
      const pt = getPos(e);
      this.currentPath = [pt];
      this.userPaths.push(this.currentPath);
      this._checkCoverage(pt);
      sound.playKanjiStroke(this.userPaths.length - 1);
    };

    const move = (e) => {
      if (!this.active || !this.isDrawing || this.completedTriggered) return;
      e.preventDefault();
      const pt = getPos(e);
      this.currentPath.push(pt);
      this._spawnSpark(pt.x * this.canvas.width, pt.y * this.canvas.height);
      this._checkCoverage(pt);
    };

    const end = (e) => {
      if (!this.active || !this.isDrawing) return;
      e.preventDefault();
      this.isDrawing = false;
      const pct = this.getProgressPercent();
      if (pct >= 72 && !this.completedTriggered) {
        this.triggerSuccess(Math.max(85, pct));
      }
    };

    this.canvas.addEventListener('pointerdown', start, { passive: false });
    this.canvas.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', end, { passive: false });
  }

  open(ranger) {
    this.ranger = ranger;
    this.active = true;
    this.completedTriggered = false;
    this.userPaths = [];
    this.currentPath = [];
    this.particles = [];
    this._buildCheckpoints(ranger);
    this._updateProgressUI();

    if (!this.animFrame) {
      const loop = () => {
        if (!this.active) {
          this.animFrame = null;
          return;
        }
        this._render();
        this.animFrame = requestAnimationFrame(loop);
      };
      this.animFrame = requestAnimationFrame(loop);
    }
  }

  close() {
    this.active = false;
    if (this.animFrame) {
      cancelAnimationFrame(this.animFrame);
      this.animFrame = null;
    }
  }

  clear() {
    this.userPaths = [];
    this.currentPath = [];
    this.completedTriggered = false;
    if (this.ranger) {
      this._buildCheckpoints(this.ranger);
    }
    this._updateProgressUI();
  }

  autoTrace() {
    if (!this.ranger || this.completedTriggered) return;
    this.userPaths = this.ranger.strokes.map((s) =>
      s.map(([x, y]) => ({ x, y }))
    );
    this.checkpoints.forEach((cp) => {
      cp.hit = true;
    });
    this._updateProgressUI();
    for (let i = 0; i < 28; i++) {
      this._spawnSpark(
        (0.2 + Math.random() * 0.6) * this.canvas.width,
        (0.2 + Math.random() * 0.6) * this.canvas.height
      );
    }
    this.triggerSuccess(100);
  }

  triggerSuccess(accuracy = 100) {
    if (this.completedTriggered) return;
    this.completedTriggered = true;
    sound.playMorphFanfare();
    setTimeout(() => {
      if (this.onComplete) {
        this.onComplete(this.ranger, accuracy);
      }
    }, 320);
  }

  _buildCheckpoints(ranger) {
    this.checkpoints = [];
    ranger.strokes.forEach((stroke, sIdx) => {
      for (let i = 0; i < stroke.length - 1; i++) {
        const [x1, y1] = stroke[i];
        const [x2, y2] = stroke[i + 1];
        const steps = 6;
        for (let k = 0; k <= steps; k++) {
          const t = k / steps;
          this.checkpoints.push({
            x: x1 + (x2 - x1) * t,
            y: y1 + (y2 - y1) * t,
            strokeIndex: sIdx,
            hit: false
          });
        }
      }
    });
  }

  _checkCoverage(pt) {
    const radius = 0.135; // Generous mobile finger hit radius
    let changed = false;
    for (const cp of this.checkpoints) {
      if (!cp.hit) {
        const dx = cp.x - pt.x;
        const dy = cp.y - pt.y;
        if (Math.hypot(dx, dy) <= radius) {
          cp.hit = true;
          changed = true;
        }
      }
    }
    if (changed) {
      this._updateProgressUI();
    }
  }

  getProgressPercent() {
    if (!this.checkpoints.length) return 0;
    const hitCount = this.checkpoints.filter((c) => c.hit).length;
    return Math.min(100, Math.round((hitCount / this.checkpoints.length) * 115));
  }

  _updateProgressUI() {
    const pct = this.getProgressPercent();
    const label = document.getElementById('kanji-progress-label');
    const fill = document.getElementById('kanji-progress-fill');
    if (label) {
      label.textContent = `Symbol Power Resonance: ${pct}%`;
    }
    if (fill) {
      fill.style.width = `${pct}%`;
    }
  }

  _spawnSpark(x, y) {
    for (let i = 0; i < 3; i++) {
      this.particles.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 4.5,
        vy: (Math.random() - 0.5) * 4.5 - 1.0,
        life: 1.0,
        size: 3 + Math.random() * 5
      });
    }
  }

  _render() {
    const w = this.canvas.width;
    const h = this.canvas.height;
    const ctx = this.ctx;

    ctx.clearRect(0, 0, w, h);

    // Dark Samurai Calligraphy Grid Background
    ctx.fillStyle = '#0c0f18';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255, 215, 0, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w / 2, h);
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();
    ctx.setLineDash([]);

    if (!this.ranger) return;

    // Guide Stroke Paths
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    this.ranger.strokes.forEach((stroke, idx) => {
      ctx.beginPath();
      stroke.forEach(([nx, ny], i) => {
        if (i === 0) ctx.moveTo(nx * w, ny * h);
        else ctx.lineTo(nx * w, ny * h);
      });
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.lineWidth = 22;
      ctx.stroke();

      ctx.strokeStyle = this.ranger.color;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.globalAlpha = 1.0;

      // Stroke start number badge
      const [sx, sy] = stroke[0];
      ctx.fillStyle = '#ffd700';
      ctx.beginPath();
      ctx.arc(sx * w, sy * h, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0b0d14';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(idx + 1), sx * w, sy * h);
    });

    // User Drawn Elemental Brush Strokes
    this.userPaths.forEach((path) => {
      if (path.length < 2) return;
      ctx.beginPath();
      path.forEach((pt, i) => {
        if (i === 0) ctx.moveTo(pt.x * w, pt.y * h);
        else ctx.lineTo(pt.x * w, pt.y * h);
      });
      ctx.shadowColor = this.ranger.glow;
      ctx.shadowBlur = 18;
      ctx.strokeStyle = this.ranger.color;
      ctx.lineWidth = 20;
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.shadowBlur = 0;
    });

    // Sparks
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.05;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      ctx.fillStyle = this.ranger.accent;
      ctx.globalAlpha = p.life;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1.0;
    }
  }
}
