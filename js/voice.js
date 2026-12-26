/**
 * ============================================================
 * js/voice.js - Microsoft 여성 선생님 · 아이 한국어 음성(TTS) 엔진
 * ============================================================
 * 초보자(교육자) 안내:
 * - 브라우저에 내장된 Web Speech API (speechSynthesis)를 사용합니다.
 * - Windows / Edge 환경의 자연스러운 Microsoft 한국어 음성
 *   (SunHi, YuJin, JiMin, SeoHyeon, Heami 등)을 자동으로 찾아 우선 사용합니다!
 * - 'teacher' 모드: 따뜻하고 또렷한 Microsoft 여성 선생님 목소리
 * - 'child' 모드: 밝고 귀여운 초등학생 친구(아이) 목소리
 *   (Microsoft SeoHyeon이 있으면 가장 자연스럽고, 없으면 여성 음성의
 *    높이(pitch)와 속도(rate)를 조절해 사랑스러운 아이 음성으로 들려줍니다.)
 */

const STORAGE_KEY_VOICE = 'chilgyo_voice_settings_v1';

/** 선생님 목소리 우선순위 키워드 */
const TEACHER_PRIORITY = ['sunhi', 'yujin', 'jimin', 'heami', 'inseo', 'bongjin'];

/** 아이(친구) 목소리 우선순위 키워드 */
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

/**
 * 저장된 음성 설정 불러오기 (없으면 기본값 사용)
 */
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
    /** 사용자가 수동 선택한 음성 URI (빈 문자열이면 자동 우선선택) */
    this.selectedUri = saved?.selectedUri || '';

    /** 감지된 전체 한국어 음성 목록 */
    this.koVoices = [];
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

  /**
   * 설정을 브라우저 localStorage에 저장합니다.
   */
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

  /**
   * Edge/Chrome은 음성 목록이 비동기로 늦게 로드되므로
   * voiceschanged 이벤트와 짧은 폴링으로 안정적으로 확보합니다.
   */
  _initVoices() {
    const refresh = () => {
      const all = window.speechSynthesis.getVoices() || [];
      const ko = all.filter(isKoreanVoice);

      // Microsoft 음성을 상단에 정렬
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

    // 일부 브라우저에서 이벤트가 늦게 오므로 최대 3초간 200ms 간격 재확인
    let tries = 0;
    const timer = window.setInterval(() => {
      tries += 1;
      if (refresh() || tries >= 15) {
        window.clearInterval(timer);
      }
    }, 200);
  }

  /**
   * 현재 페르소나에 가장 잘 맞는 한국어 음성을 고릅니다.
   */
  pickVoice(persona = this.persona) {
    if (this.koVoices.length === 0) return null;

    // 사용자가 설정 창에서 직접 선택한 음성이 있으면 최우선 적용
    if (this.selectedUri) {
      const manual = this.koVoices.find((v) => v.voiceURI === this.selectedUri);
      if (manual) return manual;
    }

    const priorityList = persona === 'child' ? CHILD_PRIORITY : TEACHER_PRIORITY;

    // 1순위: Microsoft + 우선 이름 키워드
    for (const key of priorityList) {
      const match = this.koVoices.find(
        (v) => isMicrosoftVoice(v) && (v.name || '').toLowerCase().includes(key)
      );
      if (match) return match;
    }

    // 2순위: 아무 Microsoft 한국어 음성
    const anyMs = this.koVoices.find(isMicrosoftVoice);
    if (anyMs) return anyMs;

    // 3순위: 우선 이름 키워드 포함 일반 한국어 음성
    for (const key of priorityList) {
      const match = this.koVoices.find((v) => (v.name || '').toLowerCase().includes(key));
      if (match) return match;
    }

    // 4순위: 첫 번째 한국어 음성
    return this.koVoices[0];
  }

  /**
   * 음성 이름과 페르소나에 맞춰 가장 자연스러운 속도(rate)·높낮이(pitch)를 계산합니다.
   */
  getProsody(voice, persona = this.persona) {
    const lowerName = (voice?.name || '').toLowerCase();

    if (persona === 'child') {
      // SeoHyeon 같은 원래 어린/밝은 음성은 살짝만 올리고,
      // 성인 여성 음성(Heami, SunHi 등)일 때는 귀여운 아이 음역으로 높입니다.
      if (lowerName.includes('seohyeon')) {
        return { rate: 1.02, pitch: 1.18 };
      }
      return { rate: 1.07, pitch: 1.48 };
    }

    // 선생님 모드: 초등 1학년도 또박또박 잘 들리는 따뜻한 여성 목소리
    return { rate: 0.95, pitch: 1.04 };
  }

  /**
   * 현재 선택된 음성의 읽기 쉬운 설명 이름을 반환합니다.
   */
  getActiveVoiceLabel(persona = this.persona) {
    const v = this.pickVoice(persona);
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

  /**
   * 말하기 중지
   */
  stop() {
    if (!this.supported) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // 무시
    }
    if (this.speaking) {
      this.speaking = false;
      if (typeof this.onEnd === 'function') this.onEnd();
    }
  }

  /**
   * 음성 ON/OFF 변경
   */
  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled) this.stop();
    this._save();
  }

  /**
   * 페르소나 변경 ('teacher' | 'child')
   */
  setPersona(persona) {
    this.persona = persona === 'child' ? 'child' : 'teacher';
    this._save();
  }

  /**
   * 사용자가 특정 음성을 직접 지정 (빈 문자열이면 자동 선택)
   */
  setSelectedUri(uri) {
    this.selectedUri = uri || '';
    this._save();
  }

  /**
   * 주어진 문장을 한국어 음성으로 읽어 줍니다.
   * - force가 true면 음성 OFF 상태여도 '미리 듣기'를 위해 재생합니다.
   */
  speak(text, { force = false, persona = this.persona } = {}) {
    if (!this.supported) return false;
    if (!this.enabled && !force) return false;

    const cleanText = String(text || '')
      .replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!cleanText) return false;

    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(cleanText);
      utter.lang = 'ko-KR';

      const voice = this.pickVoice(persona);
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
