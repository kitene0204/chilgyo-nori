/**
 * ============================================================
 * js/sound.js - Web Audio API 효과음 합성기
 * ============================================================
 * 초보자(교육자) 안내:
 * - 별도의 mp3 파일 없이 브라우저 자체 소리로 따뜻하고 귀여운
 *   나무 블록 효과음과 실로폰 팡파레를 만들어 들려줍니다!
 * - 틀렸을 때도 무섭거나 불쾌한 '삐~' 소리 대신, 부드러운 '뾱~' 소리로
 *   아이가 부담 없이 다시 도전할 수 있게 배려했습니다.
 */

const STORAGE_KEY_SFX = 'chilgyo_sfx_enabled_v1';

export class SoundEngine {
  constructor() {
    this.ctx = null;
    try {
      const saved = localStorage.getItem(STORAGE_KEY_SFX);
      this.enabled = saved === null ? true : saved === '1';
    } catch {
      this.enabled = true;
    }
  }

  /** 첫 사용자 클릭/터치 시 AudioContext를 깨웁니다. */
  _ensureContext() {
    if (!this.enabled) return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    try {
      localStorage.setItem(STORAGE_KEY_SFX, this.enabled ? '1' : '0');
    } catch {
      // 무시
    }
  }

  /** 짧은 톤 하나 재생하는 공통 도우미 */
  _tone({ freq, endFreq = null, type = 'sine', duration = 0.12, gain = 0.14, delay = 0 }) {
    const ctx = this._ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const vol = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }

    vol.gain.setValueAtTime(0.0001, now);
    vol.gain.linearRampToValueAtTime(gain, now + 0.012);
    vol.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(vol);
    vol.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  /** 버튼 클릭 (가볍고 맑은 똑!) */
  click() {
    this._tone({ freq: 520, endFreq: 660, type: 'triangle', duration: 0.06, gain: 0.09 });
  }

  /** 나무 조각을 집었을 때 */
  pick() {
    this._tone({ freq: 320, endFreq: 480, type: 'sine', duration: 0.08, gain: 0.1 });
  }

  /** 조각을 돌렸을 때 (경쾌한 딸깍!) */
  rotate() {
    this._tone({ freq: 440, endFreq: 620, type: 'triangle', duration: 0.075, gain: 0.1 });
  }

  /** 조각을 뒤집었을 때 (휙~) */
  flip() {
    this._tone({ freq: 340, endFreq: 680, type: 'sine', duration: 0.09, gain: 0.1 });
    this._tone({ freq: 680, endFreq: 520, type: 'sine', duration: 0.09, gain: 0.08, delay: 0.06 });
  }

  /** 조각이 자석처럼 착! 들어맞았을 때 (반짝이는 마림바 화음) */
  snap() {
    this._tone({ freq: 523.25, type: 'triangle', duration: 0.14, gain: 0.14, delay: 0 });
    this._tone({ freq: 659.25, type: 'triangle', duration: 0.18, gain: 0.14, delay: 0.055 });
    this._tone({ freq: 783.99, type: 'sine', duration: 0.24, gain: 0.11, delay: 0.11 });
  }

  /** 아직 맞지 않았을 때 부드러운 뾱! (전혀 불쾌하지 않은 소리) */
  softBounce() {
    this._tone({ freq: 300, endFreq: 210, type: 'sine', duration: 0.11, gain: 0.09 });
  }

  /** 힌트 버튼 반짝임 소리 */
  hint() {
    this._tone({ freq: 660, type: 'sine', duration: 0.14, gain: 0.11, delay: 0 });
    this._tone({ freq: 880, type: 'sine', duration: 0.22, gain: 0.1, delay: 0.08 });
  }

  /** 퍼즐 완성! 신나는 실로폰 팡파레 */
  fanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const delays = [0, 0.09, 0.18, 0.27, 0.42, 0.51];
    const durations = [0.16, 0.16, 0.16, 0.26, 0.14, 0.45];

    notes.forEach((freq, i) => {
      this._tone({ freq, type: 'triangle', duration: durations[i], gain: 0.15, delay: delays[i] });
      this._tone({ freq: freq * 2, type: 'sine', duration: durations[i] * 0.7, gain: 0.05, delay: delays[i] });
    });
  }
}
