/**
 * ============================================================
 * js/voice.js - Microsoft Neural 여성 선생님 · 아이 음성 엔진
 * ============================================================
 * 초보자(교육자) 안내:
 * - 기본 모드('ms-neural')에서는 edge-tts(ko-KR-SunHiNeural)로 미리
 *   생성해 앱 안에 내장한 진짜 Microsoft Neural MP3 음성을 재생합니다!
 *   덕분에 Chrome, Edge, Safari, 전자칠판 어디서나 똑같이
 *   맑고 다정한 여성 선생님 · 귀여운 아이 친구 목소리가 들립니다.
 * - 설정 창(🎙️)에서 사용자가 브라우저의 다른 한국어 음성을 직접
 *   선택하면 Web Speech API(speechSynthesis)로 전환할 수도 있습니다.
 */

import { AUDIO_MANIFEST } from './audio-manifest.js';
import { normalizeSpeechKey } from './socratic.js';

const STORAGE_KEY_VOICE = 'chilgyo_voice_settings_v2';

/** 내장 Microsoft Neural 음성 옵션 값 */
export const NEURAL_VOICE_URI = 'ms-neural';

/** 선생님 목소리 우선순위 키워드 (브라우저 폴백용) */
const TEACHER_PRIORITY = ['sunhi', 'yujin', 'jimin', 'heami', 'inseo', 'bongjin'];

/** 아이(친구) 목소리 우선순위 키워드 (브라우저 폴백용) */
const CHILD_PRIORITY = ['seohyeon', 'jimin', 'sunhi', 'heami'];

/** 한국어 음성인지 판별 */
function isKoreanVoice(voice) {
  const lang = (voice.lang || '').toLowerCase();
  const name = (voice.name || '').toLowerCase();
  return lang.startsWith('ko') || name.includes('korean') || name.includes('한국');
}

/** Microsoft 음성인지 판별 */
function isMicrosoftVoice(voice) {
  return (voice.name || '').toLowerCase().includes('microsoft');
}

/** 저장된 음성 설정 불러오기 */
function loadSavedSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_VOICE);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export class VoiceEngine {
  constructor() {
    this.supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
    const saved = loadSavedSettings();

    /** 음성 ON/OFF 여부 */
    this.enabled = saved?.enabled ?? true;
    /** 현재 목소리 페르소나: 'teacher' (선생님) | 'child' (친구) */
    this.persona = saved?.persona === 'child' ? 'child' : 'teacher';
    /** 선택된 음성 URI (기본값: 'ms-neural' 내장 Microsoft Neural MP3) */
    this.selectedUri = saved?.selectedUri || NEURAL_VOICE_URI;

    /** 감지된 전체 브라우저 한국어 음성 목록 (폴백/직접 선택용) */
    this.koVoices = [];
    /** 현재 재생 중인 HTMLAudioElement */
    this.currentAudio = null;
    /** 현재 말하고 있는지 여부 */
    this.speaking = false;

    /** 상태 콜백 (UI 애니메이션 연동용) */
    this.onStart = null;
    this.onEnd = null;
    this.onVoicesLoaded = null;

    if (this.supported) {
      this._initVoices();
    }
  }

  _save() {
    try {
      localStorage.setItem(
        STORAGE_KEY_VOICE,
        JSON.stringify({
          enabled: this.enabled,
          persona: this.persona,
          selectedUri: this.selectedUri,
        })
      );
    } catch {
      // 시크릿 모드 등 저장 불가 환경 무시
    }
  }

  _initVoices() {
    const refresh = () => {
      const all = window.speechSynthesis.getVoices() || [];
      const ko = all.filter(isKoreanVoice);

      ko.sort((a, b) => {
        const msA = isMicrosoftVoice(a) ? 0 : 1;
        const msB = isMicrosoftVoice(b) ? 0 : 1;
        if (msA !== msB) return msA - msB;
        return (a.name || '').localeCompare(b.name || '');
      });

      const changed = ko.length !== this.koVoices.length;
      this.koVoices = ko;
      if (changed && typeof this.onVoicesLoaded === 'function') {
        this.onVoicesLoaded(this.koVoices);
      }
      return ko.length > 0;
    };

    refresh();
    if ('onvoiceschanged' in window.speechSynthesis) {
      window.speechSynthesis.addEventListener('voiceschanged', refresh);
    }

    let tries = 0;
    const timer = window.setInterval(() => {
      tries += 1;
      if (refresh() || tries >= 15) {
        window.clearInterval(timer);
      }
    }, 200);
  }

  /** 내장 Microsoft Neural 음성을 사용 중인지 여부 */
  isUsingNeural() {
    return !this.selectedUri || this.selectedUri === NEURAL_VOICE_URI;
  }

  /** 브라우저 폴백용 한국어 음성 선택 */
  pickBrowserVoice(persona = this.persona) {
    if (this.koVoices.length === 0) return null;

    if (!this.isUsingNeural()) {
      const manual = this.koVoices.find((v) => v.voiceURI === this.selectedUri);
      if (manual) return manual;
    }

    const priorityList = persona === 'child' ? CHILD_PRIORITY : TEACHER_PRIORITY;
    for (const key of priorityList) {
      const match = this.koVoices.find(
        (v) => isMicrosoftVoice(v) && (v.name || '').toLowerCase().includes(key)
      );
      if (match) return match;
    }
    const anyMs = this.koVoices.find(isMicrosoftVoice);
    if (anyMs) return anyMs;

    for (const key of priorityList) {
      const match = this.koVoices.find((v) => (v.name || '').toLowerCase().includes(key));
      if (match) return match;
    }
    return this.koVoices[0];
  }

  getProsody(voice, persona = this.persona) {
    const lowerName = (voice?.name || '').toLowerCase();
    if (persona === 'child') {
      if (lowerName.includes('seohyeon')) {
        return { rate: 1.02, pitch: 1.18 };
      }
      return { rate: 1.07, pitch: 1.48 };
    }
    return { rate: 0.95, pitch: 1.04 };
  }

  /**
   * 현재 선택된 음성의 읽기 쉬운 설명 이름을 반환합니다.
   */
  getActiveVoiceLabel(persona = this.persona) {
    if (this.isUsingNeural()) {
      return persona === 'child' ? 'MS Neural · 아이 목소리' : 'MS Neural · SunHi (여성)';
    }
    const v = this.pickBrowserVoice(persona);
    if (!v) return '브라우저 기본 한국어';
    const msTag = isMicrosoftVoice(v) ? 'MS · ' : '';
    const cleanName = v.name
      .replace(/Microsoft\s+/i, '')
      .replace(/Online\s*\(Natural\)\s*-\s*/i, '')
      .replace(/Desktop/i, '')
      .replace(/Korean\s*\(Korea\)/i, '')
      .replace(/[-()]+$/g, '')
      .trim();
    return `${msTag}${cleanName || v.name}`;
  }

  /** 재생 중인 MP3 및 speechSynthesis 모두 중지 */
  stop() {
    if (this.currentAudio) {
      try {
        this.currentAudio.pause();
        this.currentAudio.currentTime = 0;
        this.currentAudio.onplay = null;
        this.currentAudio.onended = null;
        this.currentAudio.onerror = null;
      } catch {
        // 무시
      }
      this.currentAudio = null;
    }
    if (this.supported) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // 무시
      }
    }
    if (this.speaking) {
      this.speaking = false;
      if (typeof this.onEnd === 'function') this.onEnd();
    }
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled) this.stop();
    this._save();
  }

  setPersona(persona) {
    this.persona = persona === 'child' ? 'child' : 'teacher';
    this._save();
  }

  setSelectedUri(uri) {
    this.selectedUri = uri || NEURAL_VOICE_URI;
    this._save();
  }

  /**
   * 주어진 문장을 한국어 음성으로 읽어 줍니다.
   * 1순위: 내장 Microsoft Neural MP3 (선생님/아이)
   * 2순위: 브라우저 Web Speech API 폴백
   */
  speak(text, { force = false, persona = this.persona } = {}) {
    if (!this.enabled && !force) return false;

    const cleanKey = normalizeSpeechKey(text);
    if (!cleanKey) return false;

    this.stop();

    // 1순위: 내장 Microsoft Neural MP3 재생
    if (this.isUsingNeural()) {
      const mp3Url = AUDIO_MANIFEST?.[persona]?.[cleanKey];
      if (mp3Url && typeof Audio !== 'undefined') {
        const audio = new Audio(mp3Url);
        this.currentAudio = audio;

        audio.onplay = () => {
          this.speaking = true;
          if (typeof this.onStart === 'function') this.onStart(persona);
        };
        audio.onended = () => {
          if (this.currentAudio === audio) this.currentAudio = null;
          this.speaking = false;
          if (typeof this.onEnd === 'function') this.onEnd(persona);
        };
        audio.onerror = () => {
          if (this.currentAudio === audio) this.currentAudio = null;
          this.speaking = false;
          if (typeof this.onEnd === 'function') this.onEnd(persona);
          // MP3 로드 실패 시 브라우저 음성으로 자동 폴백
          this._speakWithBrowser(cleanKey, persona);
        };

        const playPromise = audio.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            // 브라우저 자동재생 정책 등으로 막힌 경우 조용히 종료 (다음 클릭 시 재생됨)
            if (this.currentAudio === audio) this.currentAudio = null;
            this.speaking = false;
            if (typeof this.onEnd === 'function') this.onEnd(persona);
          });
        }
        return true;
      }
    }

    // 2순위: 브라우저 speechSynthesis 폴백
    return this._speakWithBrowser(cleanKey, persona);
  }

  _speakWithBrowser(cleanText, persona) {
    if (!this.supported) return false;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(cleanText);
      utter.lang = 'ko-KR';

      const voice = this.pickBrowserVoice(persona);
      if (voice) utter.voice = voice;

      const { rate, pitch } = this.getProsody(voice, persona);
      utter.rate = rate;
      utter.pitch = pitch;
      utter.volume = 1;

      utter.onstart = () => {
        this.speaking = true;
        if (typeof this.onStart === 'function') this.onStart(persona);
      };
      utter.onend = () => {
        this.speaking = false;
        if (typeof this.onEnd === 'function') this.onEnd(persona);
      };
      utter.onerror = () => {
        this.speaking = false;
        if (typeof this.onEnd === 'function') this.onEnd(persona);
      };

      window.speechSynthesis.speak(utter);
      return true;
    } catch {
      this.speaking = false;
      return false;
    }
  }
}
