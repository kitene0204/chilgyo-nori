/**
 * ============================================================
 * js/app.js - 「반짝 칠교놀이」 메인 애플리케이션 컨트롤러
 * ============================================================
 * 초보자(교육자) 안내:
 * 이 파일은 모든 모듈(기하학, 퍼즐, 음성, 산파법 코치, 효과음, 폭죽)을
 * 하나로 연결하여 화면을 그리고, 전자칠판 터치·마우스 조작을 처리합니다.
 */

import {
  UNIT,
  ALL_PIECE_IDS,
  PIECE_DEFS,
  normalizeAngle,
  getTransformedVertices,
  verticesToSvgPoints,
  getInnerHighlightPoints,
  getBounds,
  matchSlot,
  checkCoverageWin,
} from './geometry.js';
import { STAGES, PUZZLES, getStageById, getPuzzlesByStage, getPuzzleById } from './puzzles.js';
import { VoiceEngine, NEURAL_VOICE_URI } from './voice.js';
import { SocraticCoach, PIECE_TYPE_LABELS, FIXED_UI_LINES } from './socratic.js';
import { SoundEngine } from './sound.js';
import { ConfettiCannon } from './confetti.js';

const STORAGE_KEY_PROGRESS = 'chilgyo_progress_v1';
const STORAGE_KEY_THEME = 'chilgyo_theme_v1';
const SVG_NS = 'http://www.w3.org/2000/svg';

/** 귀여운 부엉이 선생님 / 병아리 친구 마스코트 SVG 생성 */
function getMascotSvg(persona, mood = 'happy') {
  if (persona === 'child') {
    // 친구 또또 (병아리 모자 쓴 귀여운 아이)
    const mouth =
      mood === 'excited'
        ? '<path d="M29 44 Q36 52 43 44 Z" fill="var(--mascot-mouth)" />'
        : mood === 'curious' || mood === 'thinking'
          ? '<circle cx="36" cy="45" r="3.2" fill="var(--mascot-mouth)" />'
          : '<path d="M29 43 Q36 49 43 43" fill="none" stroke="var(--color-ink-deep)" stroke-width="2.6" stroke-linecap="round" />';
    return `
      <svg class="mascot-svg" viewBox="0 0 72 72" aria-hidden="true">
        <circle cx="36" cy="39" r="24" fill="var(--mascot-child-hat)" stroke="var(--color-ink-deep)" stroke-width="2.5" />
        <path d="M36 9 L41 18 L31 18 Z" fill="var(--color-accent)" stroke="var(--color-ink-deep)" stroke-width="2" stroke-linejoin="round" />
        <circle cx="36" cy="41" r="18" fill="var(--mascot-skin)" />
        <path d="M18 33 Q24 22 36 22 Q48 22 54 33 Q46 29 36 29 Q26 29 18 33 Z" fill="var(--mascot-child-hat)" stroke="var(--color-ink-deep)" stroke-width="2" />
        <circle cx="29" cy="38" r="2.8" fill="var(--color-ink-deep)" />
        <circle cx="43" cy="38" r="2.8" fill="var(--color-ink-deep)" />
        <circle cx="30" cy="37" r="1" fill="var(--color-white)" />
        <circle cx="44" cy="37" r="1" fill="var(--color-white)" />
        <ellipse cx="23" cy="43" rx="3.5" ry="2.2" fill="var(--mascot-cheek)" opacity="0.7" />
        <ellipse cx="49" cy="43" rx="3.5" ry="2.2" fill="var(--mascot-cheek)" opacity="0.7" />
        ${mouth}
      </svg>
    `;
  }

  // 부엉이 선생님 (동그란 안경 쓴 따뜻한 선생님)
  const eyes =
    mood === 'excited'
      ? `<path d="M25 36 Q28 32 31 36" fill="none" stroke="var(--color-ink-deep)" stroke-width="2.6" stroke-linecap="round" />
         <path d="M41 36 Q44 32 47 36" fill="none" stroke="var(--color-ink-deep)" stroke-width="2.6" stroke-linecap="round" />`
      : `<circle cx="28" cy="35" r="2.9" fill="var(--color-ink-deep)" />
         <circle cx="44" cy="35" r="2.9" fill="var(--color-ink-deep)" />
         <circle cx="29" cy="34" r="1" fill="var(--color-white)" />
         <circle cx="45" cy="34" r="1" fill="var(--color-white)" />`;
  return `
    <svg class="mascot-svg" viewBox="0 0 72 72" aria-hidden="true">
      <path d="M16 24 L24 14 L29 24 Z" fill="var(--mascot-owl-body)" stroke="var(--color-ink-deep)" stroke-width="2.4" stroke-linejoin="round" />
      <path d="M56 24 L48 14 L43 24 Z" fill="var(--mascot-owl-body)" stroke="var(--color-ink-deep)" stroke-width="2.4" stroke-linejoin="round" />
      <circle cx="36" cy="39" r="23" fill="var(--mascot-owl-body)" stroke="var(--color-ink-deep)" stroke-width="2.5" />
      <ellipse cx="36" cy="48" rx="14" ry="12" fill="var(--mascot-owl-belly)" />
      <circle cx="28" cy="35" r="8.5" fill="var(--color-white)" stroke="var(--color-ink-deep)" stroke-width="2.2" />
      <circle cx="44" cy="35" r="8.5" fill="var(--color-white)" stroke="var(--color-ink-deep)" stroke-width="2.2" />
      <line x1="36.5" y1="35" x2="35.5" y2="35" stroke="var(--color-ink-deep)" stroke-width="2.5" />
      ${eyes}
      <path d="M36 40 L32 46 L40 46 Z" fill="var(--color-accent)" stroke="var(--color-ink-deep)" stroke-width="1.8" stroke-linejoin="round" />
      <path d="M27 16 L36 10 L45 16 L36 22 Z" fill="var(--color-ink-deep)" />
      <line x1="45" y1="16" x2="48" y2="23" stroke="var(--color-accent)" stroke-width="2" stroke-linecap="round" />
    </svg>
  `;
}

/** SVG 요소 생성 도우미 */
function createSvgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

class TangramApp {
  constructor() {
    this.voice = new VoiceEngine();
    this.coach = new SocraticCoach();
    this.sound = new SoundEngine();
    this.confetti = new ConfettiCannon(document.getElementById('confetti-canvas'));

    /** 현재 화면: 'home' | 'play' | 'free' */
    this.screen = 'home';
    /** 현재 선택된 단계 ID (홈 화면 필터용) */
    this.activeStageId = 'seed';
    /** 현재 플레이 중인 퍼즐 */
    this.currentPuzzle = null;
    /** 현재 자유 공방 여부 */
    this.isFreePlay = false;

    /** 보조선(실루엣 안의 선) 표시 여부 */
    this.showGuides = true;
    /** 3초 엿보기 활성 타이머 */
    this.peekTimer = null;
    /** 힌트 단계 (0 → 1 질문 → 2 조각 반짝임 → 3 3초 엿보기) */
    this.hintStep = 0;
    /** 현재 반짝이는 기준 조각 ID */
    this.highlightPieceId = null;

    /** 자유 공방 모눈 격자 표시 여부 */
    this.showFreeGrid = true;

    /** 완료한 퍼즐 ID Set (localStorage 저장) */
    this.completedIds = this._loadProgress();

    /** 퍼즐의 각 조각 현재 상태 목록 */
    this.pieces = [];
    /** 현재 선택된 조각 ID (플로팅 조작 바 표시용) */
    this.selectedPieceId = null;
    /** 현재 드래그 중인 정보 */
    this.dragState = null;
    /** SVG 보드 좌표 범위 (단위: unit) */
    this.boardView = { minX: -1, minY: -1, width: 8, height: 6 };
    /** 미스 카운트 & 평행사변형 회전 카운트 (산파법 유도용) */
    this.missCount = 0;
    this.pRotateCount = 0;
    /** 더블탭 감지용 */
    this.lastTapInfo = { id: null, time: 0 };
    /** 15초 휴식 응원 타이머 */
    this.idleTimer = null;
    /** 코치 말풍선 현재 상태 */
    this.coachMood = 'happy';
    this.coachText = '';
    /** 완료 상태 플래그 */
    this.isCompleted = false;
    /** 7조각 정사각형 등 바로가기에서 넉넉한 스냅 적용 시 */
    this.customSnapDist = null;

    this._cacheDom();
    this._applySavedTheme();
    this._bindEvents();
    this._bindVoiceCallbacks();
    this._renderHome();
    this._syncControlButtons();
    this._updateCoachUI('happy', FIXED_UI_LINES.homeWelcome, false);
  }

  _cacheDom() {
    this.el = {
      logoBtn: document.getElementById('logo-home-btn'),
      themeToggle: document.getElementById('theme-toggle-btn'),
      sfxToggle: document.getElementById('sfx-toggle-btn'),
      voiceToggle: document.getElementById('voice-toggle-btn'),
      voiceSettingsBtn: document.getElementById('voice-settings-btn'),
      voicePopover: document.getElementById('voice-popover'),
      voiceSelect: document.getElementById('voice-select'),
      voicePreviewTeacher: document.getElementById('preview-teacher-btn'),
      voicePreviewChild: document.getElementById('preview-child-btn'),
      voiceActiveBadge: document.getElementById('voice-active-badge'),
      personaTeacherBtn: document.getElementById('persona-teacher-btn'),
      personaChildBtn: document.getElementById('persona-child-btn'),

      homeScreen: document.getElementById('home-screen'),
      playScreen: document.getElementById('play-screen'),
      stageTabs: document.getElementById('stage-tabs'),
      puzzleGrid: document.getElementById('puzzle-grid'),
      totalProgressText: document.getElementById('total-progress-text'),
      squarePlayBtn: document.getElementById('enter-square-btn'),
      freePlayBtn: document.getElementById('enter-free-play-btn'),

      playStageBadge: document.getElementById('play-stage-badge'),
      playTitle: document.getElementById('play-title'),
      playProgressPill: document.getElementById('play-progress-pill'),
      hintBtn: document.getElementById('hint-btn'),
      guideToggleBtn: document.getElementById('guide-toggle-btn'),
      resetBtn: document.getElementById('reset-btn'),
      gridToggleBtn: document.getElementById('grid-toggle-btn'),
      savePhotoBtn: document.getElementById('save-photo-btn'),
      freeTitleInput: document.getElementById('free-title-input'),
      freeToolsBar: document.getElementById('free-tools-bar'),

      coachBar: document.getElementById('coach-bar'),
      coachAvatar: document.getElementById('coach-avatar'),
      coachRoleLabel: document.getElementById('coach-role-label'),
      coachMessage: document.getElementById('coach-message'),
      coachSpeakBtn: document.getElementById('coach-speak-btn'),

      boardStageWrap: document.getElementById('board-stage-wrap'),
      boardSvg: document.getElementById('board-svg'),
      boardGridLayer: document.getElementById('board-grid-layer'),
      boardSilhouetteLayer: document.getElementById('board-silhouette-layer'),
      boardGuidesLayer: document.getElementById('board-guides-layer'),
      boardPiecesLayer: document.getElementById('board-pieces-layer'),
      boardFxLayer: document.getElementById('board-fx-layer'),
      boardCaption: document.getElementById('board-caption'),

      floatingToolbar: document.getElementById('floating-toolbar'),
      floatPieceLabel: document.getElementById('float-piece-label'),
      floatRotateLeft: document.getElementById('float-rotate-left'),
      floatRotateRight: document.getElementById('float-rotate-right'),
      floatFlip: document.getElementById('float-flip'),
      floatToTray: document.getElementById('float-to-tray'),

      trayWrap: document.getElementById('tray-wrap'),
      trayGrid: document.getElementById('tray-grid'),
      trayHint: document.getElementById('tray-hint'),

      winModal: document.getElementById('win-modal'),
      winEmoji: document.getElementById('win-emoji'),
      winTitle: document.getElementById('win-title'),
      winMessage: document.getElementById('win-message'),
      winAltBadge: document.getElementById('win-alt-badge'),
      winReplayBtn: document.getElementById('win-replay-btn'),
      winNextBtn: document.getElementById('win-next-btn'),
      winHomeBtn: document.getElementById('win-home-btn'),

      toast: document.getElementById('toast-message'),
    };
  }

  _loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_PROGRESS);
      if (!raw) return new Set();
      const arr = JSON.parse(raw);
      return new Set(Array.isArray(arr) ? arr : []);
    } catch {
      return new Set();
    }
  }

  _saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY_PROGRESS, JSON.stringify([...this.completedIds]));
    } catch {
      // 무시
    }
  }

  _applySavedTheme() {
    let saved = 'light';
    try {
      saved = localStorage.getItem(STORAGE_KEY_THEME) || 'light';
    } catch {
      saved = 'light';
    }
    document.documentElement.setAttribute('data-theme', saved);
    this.el.themeToggle.textContent = saved === 'dark' ? '☀️' : '🌙';
    this.el.themeToggle.title = saved === 'dark' ? '밝은 화면으로 바꾸기' : '어두운 화면으로 바꾸기';
  }

  _bindVoiceCallbacks() {
    this.voice.onStart = () => {
      this.el.coachBar.classList.add('is-speaking');
    };
    this.voice.onEnd = () => {
      this.el.coachBar.classList.remove('is-speaking');
    };
    this.voice.onVoicesLoaded = () => {
      this._populateVoiceList();
    };
    this._populateVoiceList();
  }

  _populateVoiceList() {
    const select = this.el.voiceSelect;
    select.innerHTML = '';

    const autoOpt = document.createElement('option');
    autoOpt.value = NEURAL_VOICE_URI;
    autoOpt.textContent = '✨ Microsoft Neural 내장 (SunHi 여성 / 아이)';
    if (this.voice.isUsingNeural()) autoOpt.selected = true;
    select.appendChild(autoOpt);

    for (const v of this.voice.koVoices) {
      const opt = document.createElement('option');
      opt.value = v.voiceURI;
      const isMs = (v.name || '').toLowerCase().includes('microsoft');
      opt.textContent = `${isMs ? '[MS] ' : ''}${v.name}`;
      if (!this.voice.isUsingNeural() && v.voiceURI === this.voice.selectedUri) opt.selected = true;
      select.appendChild(opt);
    }

    const label = this.voice.getActiveVoiceLabel();
    this.el.voiceActiveBadge.textContent = `사용 중: ${label}`;
  }

  _bindEvents() {
    // 좌상단 로고 → 언제든 첫 화면으로 이동
    this.el.logoBtn.addEventListener('click', () => {
      this.sound.click();
      this.goHome();
    });

    // 라이트/다크 전환
    this.el.themeToggle.addEventListener('click', () => {
      this.sound.click();
      const cur = document.documentElement.getAttribute('data-theme') || 'light';
      const next = cur === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try {
        localStorage.setItem(STORAGE_KEY_THEME, next);
      } catch {
        // 무시
      }
      this.el.themeToggle.textContent = next === 'dark' ? '☀️' : '🌙';
      this.el.themeToggle.title = next === 'dark' ? '밝은 화면으로 바꾸기' : '어두운 화면으로 바꾸기';
    });

    // 효과음 ON/OFF
    this.el.sfxToggle.addEventListener('click', () => {
      this.sound.setEnabled(!this.sound.enabled);
      if (this.sound.enabled) this.sound.click();
      this._syncControlButtons();
      this._showToast(this.sound.enabled ? '효과음을 켰어요 🎵' : '효과음을 껐어요 🔇');
    });

    // 음성 ON/OFF
    this.el.voiceToggle.addEventListener('click', () => {
      this.sound.click();
      this.voice.setEnabled(!this.voice.enabled);
      this._syncControlButtons();
      this._showToast(this.voice.enabled ? '목소리 안내를 켰어요 🗣️' : '목소리 안내를 껐어요 🤐');
    });

    // 음성 설정 팝오버 열기/닫기
    this.el.voiceSettingsBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.sound.click();
      this._populateVoiceList();
      this.el.voicePopover.hidden = !this.el.voicePopover.hidden;
    });

    document.addEventListener('click', (e) => {
      if (!this.el.voicePopover.hidden && !this.el.voicePopover.contains(e.target) && e.target !== this.el.voiceSettingsBtn) {
        this.el.voicePopover.hidden = true;
      }
    });

    this.el.voiceSelect.addEventListener('change', () => {
      this.voice.setSelectedUri(this.el.voiceSelect.value);
      this._populateVoiceList();
      const preview =
        this.voice.persona === 'child'
          ? FIXED_UI_LINES.previewChild
          : FIXED_UI_LINES.previewTeacher;
      this.voice.speak(preview, { force: true });
    });

    this.el.voicePreviewTeacher.addEventListener('click', () => {
      this.voice.speak(FIXED_UI_LINES.previewTeacher, {
        force: true,
        persona: 'teacher',
      });
    });
    this.el.voicePreviewChild.addEventListener('click', () => {
      this.voice.speak(FIXED_UI_LINES.previewChild, {
        force: true,
        persona: 'child',
      });
    });

    // 페르소나 전환 (선생님 ↔ 친구)
    this.el.personaTeacherBtn.addEventListener('click', () => this._switchPersona('teacher'));
    this.el.personaChildBtn.addEventListener('click', () => this._switchPersona('child'));

    // 7조각 정사각형 맞추기 바로가기 (보조선 ON + 넉넉한 스냅으로 쉽게 시작!)
    if (this.el.squarePlayBtn) {
      this.el.squarePlayBtn.addEventListener('click', () => {
        this.sound.click();
        this.startPuzzle('fruit-square', { guidedEasy: true });
      });
    }

    // 자유 상상 공방 입장
    this.el.freePlayBtn.addEventListener('click', () => {
      this.sound.click();
      this.startFreePlay();
    });

    // 놀이 중 도구 버튼
    this.el.hintBtn.addEventListener('click', () => this._handleHintClick());
    this.el.guideToggleBtn.addEventListener('click', () => {
      this.sound.click();
      this.showGuides = !this.showGuides;
      this._syncPlayToolbar();
      this._renderGuides();
    });
    this.el.resetBtn.addEventListener('click', () => {
      this.sound.click();
      if (this.isFreePlay) this.startFreePlay();
      else if (this.currentPuzzle) this.startPuzzle(this.currentPuzzle.id);
    });
    this.el.gridToggleBtn.addEventListener('click', () => {
      this.sound.click();
      this.showFreeGrid = !this.showFreeGrid;
      this._syncPlayToolbar();
      this._renderFreeGrid();
    });
    this.el.savePhotoBtn.addEventListener('click', () => this._saveArtworkPng());

    // 코치 말풍선 다시 듣기
    this.el.coachSpeakBtn.addEventListener('click', () => {
      if (this.coachText) this.voice.speak(this.coachText, { force: true });
    });

    // 플로팅 조작 바
    this.el.floatRotateLeft.addEventListener('click', (e) => {
      e.stopPropagation();
      this._rotateSelected(-45);
    });
    this.el.floatRotateRight.addEventListener('click', (e) => {
      e.stopPropagation();
      this._rotateSelected(45);
    });
    this.el.floatFlip.addEventListener('click', (e) => {
      e.stopPropagation();
      this._flipSelected();
    });
    this.el.floatToTray.addEventListener('click', (e) => {
      e.stopPropagation();
      this._returnSelectedToTray();
    });

    // 보드 빈 곳 클릭 시 조각 선택 해제 & 우클릭 기본 메뉴 차단
    this.el.boardSvg.addEventListener('contextmenu', (e) => {
      e.preventDefault();
    });
    this.el.boardSvg.addEventListener('pointerdown', (e) => {
      if (e.button === 2) return;
      if (e.target === this.el.boardSvg || e.target.closest('#board-silhouette-layer') || e.target.closest('#board-grid-layer')) {
        this._selectPiece(null);
      }
    });

    // 전역 Pointer 이동/종료 (보드 위 드래그 & 트레이에서 끌어내기)
    window.addEventListener('pointermove', (e) => this._onPointerMove(e));
    window.addEventListener('pointerup', (e) => this._onPointerUp(e));
    window.addEventListener('pointercancel', (e) => this._onPointerUp(e));

    // 키보드 단축키 (선생님/컴퓨터 사용 시 편리)
    window.addEventListener('keydown', (e) => {
      if (this.screen === 'home' || !this.selectedPieceId) return;
      if (document.activeElement === this.el.freeTitleInput) return;
      if (e.key === 'ArrowRight' || e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        this._rotateSelected(45);
      } else if (e.key === 'ArrowLeft' || e.key === 'q' || e.key === 'Q') {
        e.preventDefault();
        this._rotateSelected(-45);
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        this._flipSelected();
      } else if (e.key === 'Escape') {
        this._selectPiece(null);
      }
    });

    // 창 크기 변경 시 플로팅 조작 바 위치 재조정
    window.addEventListener('resize', () => {
      if (this.selectedPieceId) this._positionFloatingToolbar();
    });

    // 완료 모달 버튼
    this.el.winReplayBtn.addEventListener('click', () => {
      this.sound.click();
      this._hideWinModal();
      if (this.currentPuzzle) this.startPuzzle(this.currentPuzzle.id);
    });
    this.el.winNextBtn.addEventListener('click', () => {
      this.sound.click();
      this._hideWinModal();
      this._goNextPuzzle();
    });
    this.el.winHomeBtn.addEventListener('click', () => {
      this.sound.click();
      this._hideWinModal();
      this.goHome();
    });
  }

  _switchPersona(persona) {
    if (this.voice.persona === persona) return;
    this.sound.click();
    this.voice.setPersona(persona);
    this._syncControlButtons();
    this._populateVoiceList();
    const res = this.coach.personaChanged(persona);
    this._updateCoachUI(res.mood, res.text, true);
  }

  _syncControlButtons() {
    this.el.sfxToggle.textContent = this.sound.enabled ? '🎵' : '🔇';
    this.el.sfxToggle.classList.toggle('is-off', !this.sound.enabled);

    this.el.voiceToggle.textContent = this.voice.enabled ? '🗣️' : '🤐';
    this.el.voiceToggle.classList.toggle('is-off', !this.voice.enabled);

    const isChild = this.voice.persona === 'child';
    this.el.personaTeacherBtn.classList.toggle('is-active', !isChild);
    this.el.personaChildBtn.classList.toggle('is-active', isChild);
    this.el.coachRoleLabel.textContent = isChild ? '친구 또또' : '부엉이 선생님';
    this.el.coachAvatar.innerHTML = getMascotSvg(this.voice.persona, this.coachMood);
  }

  _syncPlayToolbar() {
    this.el.hintBtn.hidden = this.isFreePlay;
    this.el.guideToggleBtn.hidden = this.isFreePlay;
    this.el.playProgressPill.hidden = this.isFreePlay;
    this.el.freeToolsBar.hidden = !this.isFreePlay;

    this.el.guideToggleBtn.classList.toggle('is-active', this.showGuides);
    this.el.guideToggleBtn.textContent = this.showGuides ? '📏 보조선 ON' : '📏 보조선 OFF';
    this.el.gridToggleBtn.classList.toggle('is-active', this.showFreeGrid);
    this.el.gridToggleBtn.textContent = this.showFreeGrid ? '▦ 모눈 ON' : '▦ 모눈 OFF';
  }

  // ========================================================
  // 화면 전환
  // ========================================================
  goHome() {
    this._clearTimers();
    this.voice.stop();
    this._hideWinModal();
    this.screen = 'home';
    this.isFreePlay = false;
    this.currentPuzzle = null;
    this.selectedPieceId = null;
    this.el.floatingToolbar.hidden = true;
    this.el.homeScreen.hidden = false;
    this.el.playScreen.hidden = true;
    this._renderHome();
  }

  _renderHome() {
    // 전체 진행률 배지
    this.el.totalProgressText.textContent = `${this.completedIds.size} / ${PUZZLES.length} 완성`;

    // 단계 탭
    this.el.stageTabs.innerHTML = '';
    for (const stage of STAGES) {
      const stagePuzzles = getPuzzlesByStage(stage.id);
      const doneCount = stagePuzzles.filter((p) => this.completedIds.has(p.id)).length;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `stage-tab ${stage.id === this.activeStageId ? 'is-active' : ''}`;
      btn.dataset.stage = stage.id;
      btn.innerHTML = `
        <span class="stage-tab-emoji">${stage.emoji}</span>
        <span class="stage-tab-text">
          <strong>${stage.name}</strong>
          <small>${stage.shortDesc} · ⭐ ${doneCount}/${stagePuzzles.length}</small>
        </span>
      `;
      btn.addEventListener('click', () => {
        this.sound.click();
        this.activeStageId = stage.id;
        this._renderHome();
      });
      this.el.stageTabs.appendChild(btn);
    }

    // 현재 단계 퍼즐 카드 목록
    const puzzles = getPuzzlesByStage(this.activeStageId);
    const stageInfo = getStageById(this.activeStageId);
    this.el.puzzleGrid.innerHTML = '';

    for (const pz of puzzles) {
      const done = this.completedIds.has(pz.id);
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `puzzle-card ${done ? 'is-done' : ''}`;
      card.innerHTML = `
        <div class="puzzle-card-preview">${this._buildMiniPreviewSvg(pz)}</div>
        <div class="puzzle-card-info">
          <div class="puzzle-card-title">${pz.emoji} ${pz.title}</div>
          <div class="puzzle-card-meta">
            <span class="piece-count-badge">${pz.pieceIds.length}조각</span>
            ${done ? '<span class="done-badge">⭐ 완성!</span>' : `<span class="try-badge">${stageInfo.id === 'seed' ? '보조선 도움' : '도전하기'}</span>`}
          </div>
        </div>
      `;
      card.addEventListener('click', () => {
        this.sound.click();
        this.startPuzzle(pz.id);
      });
      this.el.puzzleGrid.appendChild(card);
    }
  }

  /** 홈 화면 카드 안에 들어갈 미니 칠교 실루엣(또는 완성 컬러) 미리보기 SVG */
  _buildMiniPreviewSvg(puzzle) {
    const done = this.completedIds.has(puzzle.id);
    const b = getBounds(puzzle.slots.map((s) => s.vertices));
    const pad = 0.55;
    const vb = `${(b.minX - pad) * UNIT} ${(b.minY - pad) * UNIT} ${(b.width + pad * 2) * UNIT} ${(b.height + pad * 2) * UNIT}`;

    const polys = puzzle.slots
      .map((slot, idx) => {
        const pts = verticesToSvgPoints(slot.vertices);
        const pieceId = puzzle.pieceIds[idx] || 'L1';
        if (done) {
          return `<polygon points="${pts}" fill="url(#${PIECE_DEFS[pieceId].gradientId})" stroke="var(${PIECE_DEFS[pieceId].strokeVar})" stroke-width="3.5" stroke-linejoin="round" />`;
        }
        return `<polygon points="${pts}" fill="var(--silhouette-fill)" stroke="var(--silhouette-fill)" stroke-width="3" stroke-linejoin="round" />`;
      })
      .join('');

    return `<svg viewBox="${vb}" class="mini-preview-svg" aria-hidden="true">${polys}</svg>`;
  }

  // ========================================================
  // 퍼즐 시작 / 자유 공방 시작
  // ========================================================
  startPuzzle(puzzleId, { guidedEasy = false } = {}) {
    this._clearTimers();
    this.isFreePlay = false;
    this.isCompleted = false;
    this.currentPuzzle = getPuzzleById(puzzleId);
    const stage = getStageById(this.currentPuzzle.stage);

    this.screen = 'play';
    this.showGuides = guidedEasy ? true : stage.defaultShowGuides;
    this.customSnapDist = guidedEasy ? 0.6 : null;
    this.hintStep = 0;
    this.highlightPieceId = null;
    this.selectedPieceId = null;
    this.missCount = 0;
    this.pRotateCount = 0;
    this.coach.reset();

    // 퍼즐에 필요한 조각들을 트레이 상태로 초기화
    this.pieces = this.currentPuzzle.pieceIds.map((id, idx) => ({
      id,
      onBoard: false,
      locked: false,
      matchedSlotId: null,
      x: 0,
      y: 0,
      rotDeg: this._getInitialTrayAngle(id, idx),
      flipped: false,
    }));

    // 보드 viewBox 계산 (실루엣 주변에 여유 공간 확보해 꺼낸 조각이 겹치지 않게!)
    const b = getBounds(this.currentPuzzle.slots.map((s) => s.vertices));
    const padX = Math.max(2.8, b.width * 0.45);
    const padY = Math.max(1.8, b.height * 0.34);
    this.boardView = {
      minX: b.minX - padX,
      minY: b.minY - padY,
      width: b.width + padX * 2,
      height: b.height + padY * 2,
    };

    this.el.homeScreen.hidden = true;
    this.el.playScreen.hidden = false;
    this.el.floatingToolbar.hidden = true;
    this.el.playStageBadge.textContent = `${stage.emoji} ${stage.name}`;
    this.el.playTitle.textContent = `${this.currentPuzzle.emoji} ${this.currentPuzzle.title}`;
    this.el.boardCaption.textContent = this.currentPuzzle.story;
    this.el.trayHint.textContent = '조각을 끌어 놓아 봐요! (좌클릭 ↻ 오른쪽 · 우클릭 ↺ 왼쪽 회전)';

    this._syncPlayToolbar();
    this._setupBoardSvg();
    this._renderAll();
    this._resetIdleTimer();

    const greet = this.coach.welcome(this.currentPuzzle, this.voice.persona);
    this._updateCoachUI(greet.mood, greet.text, true);
  }

  startFreePlay() {
    this._clearTimers();
    this.isFreePlay = true;
    this.isCompleted = false;
    this.currentPuzzle = null;
    this.showGuides = false;
    this.highlightPieceId = null;
    this.selectedPieceId = null;

    this.pieces = ALL_PIECE_IDS.map((id, idx) => ({
      id,
      onBoard: false,
      locked: false,
      matchedSlotId: null,
      x: 0,
      y: 0,
      rotDeg: this._getInitialTrayAngle(id, idx),
      flipped: false,
    }));

    this.boardView = { minX: 0, minY: 0, width: 10, height: 6.5 };

    this.el.homeScreen.hidden = true;
    this.el.playScreen.hidden = false;
    this.el.floatingToolbar.hidden = true;
    this.el.playStageBadge.textContent = '🎨 상상 가득';
    this.el.playTitle.textContent = '자유 상상 공방';
    this.el.boardCaption.textContent = '일곱 조각으로 동물, 집, 자동차 무엇이든 자유롭게 만들어 보세요!';
    this.el.trayHint.textContent = '조각을 끌어 자유롭게 꾸며 보세요! (좌클릭 ↻ · 우클릭 ↺ 회전)';

    this._syncPlayToolbar();
    this._setupBoardSvg();
    this._renderAll();

    const greet = this.coach.freePlayWelcome(this.voice.persona);
    this._updateCoachUI(greet.mood, greet.text, true);
  }

  /** 트레이에 처음 놓일 때 조금씩 보기 좋은 각도로 세팅 (너무 답을 바로 주지 않게!) */
  _getInitialTrayAngle(pieceId, idx) {
    if (pieceId === 'SQ') return 0;
    if (pieceId === 'P') return 0;
    return [0, 45, 90, 135][idx % 4];
  }

  _setupBoardSvg() {
    const { minX, minY, width, height } = this.boardView;
    this.el.boardSvg.setAttribute(
      'viewBox',
      `${(minX * UNIT).toFixed(1)} ${(minY * UNIT).toFixed(1)} ${(width * UNIT).toFixed(1)} ${(height * UNIT).toFixed(1)}`
    );
  }

  // ========================================================
  // 렌더링
  // ========================================================
  _renderAll() {
    this._renderFreeGrid();
    this._renderSilhouette();
    this._renderGuides();
    this._renderBoardPieces();
    this._renderTray();
    this._updateProgressPill();
    this._positionFloatingToolbar();
  }

  _updateProgressPill() {
    if (this.isFreePlay || !this.currentPuzzle) return;
    const lockedCount = this.pieces.filter((p) => p.locked).length;
    this.el.playProgressPill.textContent = `맞춘 조각 ${lockedCount} / ${this.currentPuzzle.slots.length}`;
  }

  _renderFreeGrid() {
    this.el.boardGridLayer.innerHTML = '';
    if (!this.isFreePlay || !this.showFreeGrid) return;

    // 와이드 전자칠판 좌우 여백까지 시원하게 모눈을 채웁니다!
    const { minX, minY, width, height } = this.boardView;
    const gxMin = minX - 8;
    const gxMax = minX + width + 8;
    const gyMin = minY - 4;
    const gyMax = minY + height + 4;
    const step = 0.5;
    for (let x = Math.ceil(gxMin / step) * step; x <= gxMax; x += step) {
      const major = Math.abs(x - Math.round(x)) < 0.01;
      this.el.boardGridLayer.appendChild(
        createSvgEl('line', {
          x1: x * UNIT,
          y1: gyMin * UNIT,
          x2: x * UNIT,
          y2: gyMax * UNIT,
          stroke: 'var(--grid-line)',
          'stroke-width': major ? 1.5 : 0.8,
          opacity: major ? 0.85 : 0.45,
        })
      );
    }
    for (let y = Math.ceil(gyMin / step) * step; y <= gyMax; y += step) {
      const major = Math.abs(y - Math.round(y)) < 0.01;
      this.el.boardGridLayer.appendChild(
        createSvgEl('line', {
          x1: gxMin * UNIT,
          y1: y * UNIT,
          x2: gxMax * UNIT,
          y2: y * UNIT,
          stroke: 'var(--grid-line)',
          'stroke-width': major ? 1.5 : 0.8,
          opacity: major ? 0.85 : 0.45,
        })
      );
    }
  }

  _renderSilhouette() {
    this.el.boardSilhouetteLayer.innerHTML = '';
    if (this.isFreePlay || !this.currentPuzzle) return;

    // 7조각 원목 칠교판(fruit-square)일 때는 둥근 이중 원목 액자 틀을 함께 그려 줍니다!
    if (this.currentPuzzle.id === 'fruit-square') {
      const b = getBounds(this.currentPuzzle.slots.map((s) => s.vertices));
      const padOuter = 0.72 * UNIT;
      const padInner = 0.34 * UNIT;
      this.el.boardSilhouetteLayer.appendChild(
        createSvgEl('rect', {
          x: b.minX * UNIT - padOuter,
          y: b.minY * UNIT - padOuter,
          width: b.width * UNIT + padOuter * 2,
          height: b.height * UNIT + padOuter * 2,
          rx: 38,
          fill: 'var(--color-tray-bg)',
          stroke: 'var(--color-tray-border)',
          'stroke-width': 8,
        })
      );
      this.el.boardSilhouetteLayer.appendChild(
        createSvgEl('rect', {
          x: b.minX * UNIT - padInner,
          y: b.minY * UNIT - padInner,
          width: b.width * UNIT + padInner * 2,
          height: b.height * UNIT + padInner * 2,
          rx: 20,
          fill: 'var(--color-surface)',
          stroke: 'var(--color-border-strong)',
          'stroke-width': 3.5,
        })
      );
    }

    // 2겹 통짜 실루엣 기법:
    // 1층(아래)에 두꺼운 테두리를 그리고, 2층(위)을 채움색으로 덮으면
    // 보조선 OFF 시 조각 사이의 안쪽 경계선이 1px도 보이지 않고 바깥 윤곽선만 매끈하게 남습니다!
    const outlineGroup = createSvgEl('g', { class: 'silhouette-outline-group' });
    const fillGroup = createSvgEl('g', { class: 'silhouette-fill-group' });

    for (const slot of this.currentPuzzle.slots) {
      const pts = verticesToSvgPoints(slot.vertices);
      outlineGroup.appendChild(
        createSvgEl('polygon', {
          points: pts,
          fill: 'var(--silhouette-stroke)',
          stroke: 'var(--silhouette-stroke)',
          'stroke-width': 6,
          'stroke-linejoin': 'round',
        })
      );
      fillGroup.appendChild(
        createSvgEl('polygon', {
          points: pts,
          fill: 'var(--silhouette-fill)',
          // 안티앨리어싱으로 생길 수 있는 0.5px 실선 틈까지 완벽하게 메웁니다.
          stroke: 'var(--silhouette-fill)',
          'stroke-width': 1,
          'stroke-linejoin': 'round',
        })
      );
    }

    this.el.boardSilhouetteLayer.appendChild(outlineGroup);
    this.el.boardSilhouetteLayer.appendChild(fillGroup);
  }

  _renderGuides() {
    this.el.boardGuidesLayer.innerHTML = '';
    if (this.isFreePlay || !this.currentPuzzle || !this.showGuides) return;

    for (const slot of this.currentPuzzle.slots) {
      const pts = verticesToSvgPoints(slot.vertices);
      this.el.boardGuidesLayer.appendChild(
        createSvgEl('polygon', {
          points: pts,
          fill: 'none',
          stroke: 'var(--guide-line)',
          'stroke-width': 2.2,
          'stroke-dasharray': '8 7',
          'stroke-linejoin': 'round',
        })
      );
    }
  }

  _renderBoardPieces() {
    this.el.boardPiecesLayer.innerHTML = '';

    // 고정된 조각 → 일반 조각 → 선택/드래그 중인 조각 순서로 맨 위에 그리기
    const onBoard = this.pieces.filter((p) => p.onBoard);
    onBoard.sort((a, b) => {
      if (a.id === this.dragState?.pieceId) return 1;
      if (b.id === this.dragState?.pieceId) return -1;
      if (a.id === this.selectedPieceId) return 1;
      if (b.id === this.selectedPieceId) return -1;
      if (a.locked && !b.locked) return -1;
      if (!a.locked && b.locked) return 1;
      return 0;
    });

    for (const p of onBoard) {
      const def = PIECE_DEFS[p.id];
      const verts = getTransformedVertices(p.id, p.x, p.y, p.rotDeg, p.flipped);
      const pts = verticesToSvgPoints(verts);
      const innerPts = getInnerHighlightPoints(verts, 0.8);

      const isSelected = p.id === this.selectedPieceId;
      const isDragging = p.id === this.dragState?.pieceId;
      const isHighlighted = p.id === this.highlightPieceId;

      const g = createSvgEl('g', {
        class: [
          'tangram-piece',
          p.locked ? 'is-locked' : '',
          isSelected ? 'is-selected' : '',
          isDragging ? 'is-dragging' : '',
          isHighlighted ? 'is-hint-pulse' : '',
        ]
          .filter(Boolean)
          .join(' '),
        'data-piece-id': p.id,
      });

      // 본체 조각 (그라데이션 + 둥근 모서리)
      g.appendChild(
        createSvgEl('polygon', {
          points: pts,
          fill: `url(#${def.gradientId})`,
          stroke: isSelected ? 'var(--color-ink-deep)' : `var(${def.strokeVar})`,
          'stroke-width': isSelected ? 4 : 2.6,
          'stroke-linejoin': 'round',
        })
      );

      // 안쪽 반짝임(원목/젤리 광택 효과)
      g.appendChild(
        createSvgEl('polygon', {
          points: innerPts,
          fill: 'var(--piece-highlight)',
          opacity: '0.26',
          'pointer-events': 'none',
        })
      );

      if (!p.locked) {
        g.addEventListener('pointerdown', (e) => this._startPieceDragFromBoard(e, p.id));
      }

      this.el.boardPiecesLayer.appendChild(g);
    }
  }

  _renderTray() {
    this.el.trayGrid.innerHTML = '';

    for (const p of this.pieces) {
      const def = PIECE_DEFS[p.id];
      const slot = document.createElement('button');
      slot.type = 'button';
      slot.className = [
        'tray-piece-btn',
        p.onBoard ? 'is-used' : '',
        p.id === this.highlightPieceId ? 'is-hint-pulse' : '',
      ]
        .filter(Boolean)
        .join(' ');
      slot.dataset.pieceId = p.id;
      slot.disabled = p.onBoard;
      slot.setAttribute('aria-label', `${def.label} 조각`);

      // 트레이 안 작은 SVG 미리보기
      const localVerts = getTransformedVertices(p.id, 0, 0, p.rotDeg, p.flipped);
      const b = getBounds([localVerts]);
      const pad = 0.45;
      const vb = `${(b.minX - pad) * 40} ${(b.minY - pad) * 40} ${(b.width + pad * 2) * 40} ${(b.height + pad * 2) * 40}`;
      const pts = verticesToSvgPoints(localVerts, 40);

      slot.innerHTML = `
        <svg viewBox="${vb}" class="tray-piece-svg" aria-hidden="true">
          <polygon points="${pts}" fill="url(#${def.gradientId})" stroke="var(${def.strokeVar})" stroke-width="4" stroke-linejoin="round" />
        </svg>
        <span class="tray-piece-name">${def.shortLabel}${def.flippable ? ' ⇄' : ''}</span>
      `;

      if (!p.onBoard) {
        slot.addEventListener('pointerdown', (e) => this._startPieceDragFromTray(e, p.id));
      }

      this.el.trayGrid.appendChild(slot);
    }
  }

  // ========================================================
  // 드래그 앤 드롭 (Pointer Events + 정확한 SVG 역행렬 변환)
  // ========================================================
  _clientToBoardUnits(clientX, clientY) {
    const svg = this.el.boardSvg;
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const ctm = svg.getScreenCTM();
    if (!ctm) return { x: 0, y: 0 };
    const local = pt.matrixTransform(ctm.inverse());
    return { x: local.x / UNIT, y: local.y / UNIT };
  }

  _startPieceDragFromTray(e, pieceId) {
    e.preventDefault();
    if (this.isCompleted) return;
    this.sound.pick();
    this._resetIdleTimer();

    const p = this.pieces.find((item) => item.id === pieceId);
    if (!p) return;

    const boardPos = this._clientToBoardUnits(e.clientX, e.clientY);
    p.onBoard = true;
    p.x = boardPos.x;
    p.y = boardPos.y;
    this.selectedPieceId = pieceId;
    if (this.highlightPieceId === pieceId) this.highlightPieceId = null;

    this.dragState = {
      pieceId,
      offsetX: 0,
      offsetY: 0,
      startClientX: e.clientX,
      startClientY: e.clientY,
      moved: false,
      fromTray: true,
    };

    this._renderTray();
    this._renderBoardPieces();
    this.el.floatingToolbar.hidden = true;
  }

  _startPieceDragFromBoard(e, pieceId) {
    e.preventDefault();
    e.stopPropagation();
    if (this.isCompleted) return;

    const p = this.pieces.find((item) => item.id === pieceId);
    if (!p || p.locked) return;

    // 우클릭 → 반시계 방향(-45°) 즉시 회전!
    if (e.button === 2) {
      this._resetIdleTimer();
      this.selectedPieceId = pieceId;
      if (this.highlightPieceId === pieceId) this.highlightPieceId = null;
      this._rotateSelected(-45);
      return;
    }

    // 마우스 휠 클릭 등 보조 버튼은 무시
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    this.sound.pick();
    this._resetIdleTimer();
    this.selectedPieceId = pieceId;
    if (this.highlightPieceId === pieceId) this.highlightPieceId = null;

    const boardPos = this._clientToBoardUnits(e.clientX, e.clientY);
    this.dragState = {
      pieceId,
      offsetX: p.x - boardPos.x,
      offsetY: p.y - boardPos.y,
      startClientX: e.clientX,
      startClientY: e.clientY,
      moved: false,
      fromTray: false,
    };

    this._renderBoardPieces();
    this.el.floatingToolbar.hidden = true;
  }

  _onPointerMove(e) {
    if (!this.dragState) return;
    const p = this.pieces.find((item) => item.id === this.dragState.pieceId);
    if (!p) return;

    const distMoved = Math.hypot(e.clientX - this.dragState.startClientX, e.clientY - this.dragState.startClientY);
    if (distMoved > 6) this.dragState.moved = true;

    const boardPos = this._clientToBoardUnits(e.clientX, e.clientY);
    p.x = boardPos.x + this.dragState.offsetX;
    p.y = boardPos.y + this.dragState.offsetY;
    this._renderBoardPieces();
  }

  _onPointerUp(e) {
    if (!this.dragState) return;
    const ds = this.dragState;
    this.dragState = null;

    const p = this.pieces.find((item) => item.id === ds.pieceId);
    if (!p) return;

    // 트레이에서 눌렀는데 보드 밖에서 바로 떼면 실루엣·캡션을 가리지 않는 빈 공간에 예쁘게 놓아 줍니다!
    if (ds.fromTray && !ds.moved) {
      const idx = this.pieces.filter((item) => item.onBoard).length;
      const side = idx % 2 === 1 ? -1 : 1;
      p.x = this.boardView.minX + this.boardView.width * (0.5 + side * 0.43);
      p.y = this.boardView.minY + this.boardView.height * 0.46;
      this._clampPieceToBoard(p);
      this._renderBoardPieces();
      this._positionFloatingToolbar();
      return;
    }

    // 보드 위 조각을 좌클릭(제자리 클릭/탭) → 시계 방향(+45°) 즉시 회전!
    if (!ds.fromTray && !ds.moved) {
      this._rotateSelected(45);
      return;
    }

    // 자유 공방이면 보드 안에 클램핑만 하고 끝
    if (this.isFreePlay) {
      this._clampPieceToBoard(p);
      this._renderBoardPieces();
      this._positionFloatingToolbar();
      return;
    }

    // 보드 바깥으로 멀리 버렸으면 트레이로 되돌려 주기
    const margin = 0.6;
    if (
      p.x < this.boardView.minX - margin ||
      p.x > this.boardView.minX + this.boardView.width + margin ||
      p.y < this.boardView.minY - margin ||
      p.y > this.boardView.minY + this.boardView.height + margin
    ) {
      p.onBoard = false;
      this.selectedPieceId = null;
      this._renderAll();
      return;
    }

    this._clampPieceToBoard(p);
    this._checkSnapAndCoach(p);
    this._renderAll();
  }

  _clampPieceToBoard(p) {
    const pad = 0.45;
    p.x = Math.max(this.boardView.minX + pad, Math.min(this.boardView.minX + this.boardView.width - pad, p.x));
    p.y = Math.max(this.boardView.minY + pad, Math.min(this.boardView.minY + this.boardView.height - pad, p.y));
  }

  // ========================================================
  // 조작 바 (회전 · 뒤집기 · 트레이로)
  // ========================================================
  _selectPiece(pieceId) {
    this.selectedPieceId = pieceId;
    this._renderBoardPieces();
    this._positionFloatingToolbar();
  }

  _rotateSelected(deltaDeg) {
    if (!this.selectedPieceId || this.isCompleted) return;
    const p = this.pieces.find((item) => item.id === this.selectedPieceId);
    if (!p || p.locked) return;

    this.sound.rotate();
    this._resetIdleTimer();
    p.rotDeg = normalizeAngle(p.rotDeg + deltaDeg);

    if (p.id === 'P') {
      this.pRotateCount += 1;
    }

    if (!this.isFreePlay && this.currentPuzzle) {
      // 돌린 순간 딱 맞으면 바로 자석 스냅!
      const stage = getStageById(this.currentPuzzle.stage);
      const snapDist = this.customSnapDist ?? stage.snapDist;
      const openSlots = this._getOpenSlots();
      const result = matchSlot(p, openSlots, snapDist * 0.9);
      if (result.matched) {
        this._snapPieceToSlot(p, result.slot);
        this._renderAll();
        return;
      }

      // 평행사변형을 3번 이상 돌렸는데도 flipped가 반대면 산파법 뒤집기 질문!
      if (p.id === 'P' && this.pRotateCount >= 3 && this.coach.canAutoSpeak(12000)) {
        const needFlip = openSlots.some((s) => s.type === 'P' && s.flipped !== p.flipped);
        if (needFlip) {
          const msg = this.coach.needsFlip(PIECE_DEFS[p.id].label, this.voice.persona);
          this._updateCoachUI(msg.mood, msg.text, true);
        }
      }
    }

    this._renderBoardPieces();
    this._positionFloatingToolbar();
  }

  _flipSelected() {
    if (!this.selectedPieceId || this.isCompleted) return;
    const p = this.pieces.find((item) => item.id === this.selectedPieceId);
    if (!p || p.locked) return;
    if (!PIECE_DEFS[p.id].flippable) return;

    this.sound.flip();
    this._resetIdleTimer();
    p.flipped = !p.flipped;
    this.pRotateCount = 0;

    if (!this.isFreePlay && this.currentPuzzle) {
      const stage = getStageById(this.currentPuzzle.stage);
      const snapDist = this.customSnapDist ?? stage.snapDist;
      const openSlots = this._getOpenSlots();
      const result = matchSlot(p, openSlots, snapDist * 0.9);
      if (result.matched) {
        this._snapPieceToSlot(p, result.slot);
        this._renderAll();
        return;
      }
    }

    this._renderBoardPieces();
    this._positionFloatingToolbar();
  }

  _returnSelectedToTray() {
    if (!this.selectedPieceId) return;
    const p = this.pieces.find((item) => item.id === this.selectedPieceId);
    if (!p || p.locked) return;
    this.sound.click();
    p.onBoard = false;
    this.selectedPieceId = null;
    this._renderAll();
  }

  _positionFloatingToolbar() {
    const bar = this.el.floatingToolbar;
    if (!this.selectedPieceId || this.isCompleted) {
      bar.hidden = true;
      return;
    }

    const p = this.pieces.find((item) => item.id === this.selectedPieceId);
    if (!p || !p.onBoard || p.locked) {
      bar.hidden = true;
      return;
    }

    const def = PIECE_DEFS[p.id];
    this.el.floatPieceLabel.textContent = def.shortLabel;
    this.el.floatFlip.hidden = !def.flippable;

    // SVG 좌표 → wrap 기준 화면 px 좌표 계산
    const svg = this.el.boardSvg;
    const ctm = svg.getScreenCTM();
    if (!ctm) {
      bar.hidden = true;
      return;
    }
    const ptTop = svg.createSVGPoint();
    const verts = getTransformedVertices(p.id, p.x, p.y, p.rotDeg, p.flipped);
    const pb = getBounds([verts]);
    ptTop.x = p.x * UNIT;
    ptTop.y = pb.minY * UNIT;
    const screenTop = ptTop.matrixTransform(ctm);

    const ptBot = svg.createSVGPoint();
    ptBot.x = p.x * UNIT;
    ptBot.y = pb.maxY * UNIT;
    const screenBot = ptBot.matrixTransform(ctm);
    const wrapRect = this.el.boardStageWrap.getBoundingClientRect();

    bar.hidden = false;
    const barW = bar.offsetWidth || 240;
    const barH = bar.offsetHeight || 48;

    let left = screenTop.x - wrapRect.left - barW / 2;
    let top = screenTop.y - wrapRect.top - barH - 12;

    // 화면 위쪽이 부족하면 조각 아래쪽 바깥으로 내려서 조각이 100% 보이게 유지
    if (top < 8) {
      top = screenBot.y - wrapRect.top + 12;
    }
    left = Math.max(8, Math.min(wrapRect.width - barW - 8, left));
    top = Math.max(8, Math.min(wrapRect.height - barH - 42, top));

    bar.style.left = `${left}px`;
    bar.style.top = `${top}px`;
  }

  // ========================================================
  // 자석 스냅 · 산파법 유도 · 완료 판정
  // ========================================================
  _getOpenSlots() {
    if (!this.currentPuzzle) return [];
    const filled = new Set(this.pieces.filter((p) => p.locked && p.matchedSlotId).map((p) => p.matchedSlotId));
    return this.currentPuzzle.slots.filter((s) => !filled.has(s.id));
  }

  _checkSnapAndCoach(p) {
    if (!this.currentPuzzle) return;
    const stage = getStageById(this.currentPuzzle.stage);
    const snapDist = this.customSnapDist ?? stage.snapDist;
    const openSlots = this._getOpenSlots();
    const res = matchSlot(p, openSlots, snapDist);

    if (res.matched) {
      this._snapPieceToSlot(p, res.slot);
      return;
    }

    // 아직 안 맞았을 때 부드러운 뾱! 소리
    this.sound.softBounce();
    this.missCount += 1;

    // 대체 해법 체크 (모든 조각이 보드 위에 놓여 있을 때만)
    if (this.pieces.every((item) => item.onBoard) && checkCoverageWin(this.currentPuzzle, this.pieces)) {
      this._triggerComplete(true);
      return;
    }

    // 산파법 코치 상황별 질문 (쿨다운 지켜서 너무 수다스럽지 않게!)
    if (!this.coach.canAutoSpeak(10000)) return;
    const label = PIECE_DEFS[p.id].label;

    if (res.reason === 'needs_flip') {
      const msg = this.coach.needsFlip(label, this.voice.persona);
      this._updateCoachUI(msg.mood, msg.text, true);
    } else if (res.reason === 'needs_rotate') {
      const msg = this.coach.needsRotate(label, this.voice.persona);
      this._updateCoachUI(msg.mood, msg.text, true);
    } else if (res.reason === 'size_mismatch') {
      const msg = this.coach.sizeMismatch(label, this.voice.persona);
      this._updateCoachUI(msg.mood, msg.text, true);
    } else if (this.missCount >= 3) {
      this.missCount = 0;
      const msg = this.coach.idleNudge(this.currentPuzzle, this.voice.persona);
      this._updateCoachUI(msg.mood, msg.text, true);
    }
  }

  _snapPieceToSlot(p, slot) {
    p.x = slot.x;
    p.y = slot.y;
    p.rotDeg = slot.rotDeg;
    p.flipped = slot.flipped;
    p.locked = true;
    p.matchedSlotId = slot.id;
    this.selectedPieceId = null;
    this.highlightPieceId = null;
    this.hintStep = 0;
    this.missCount = 0;

    this.sound.snap();
    this._spawnSparkleBurst(slot.x * UNIT, slot.y * UNIT);

    const lockedCount = this.pieces.filter((item) => item.locked).length;
    const totalCount = this.currentPuzzle.slots.length;

    if (lockedCount >= totalCount) {
      this._triggerComplete(false);
    } else {
      const msg = this.coach.piecePlaced(lockedCount, totalCount, this.voice.persona);
      if (msg) this._updateCoachUI(msg.mood, msg.text, true);
    }
  }

  _spawnSparkleBurst(cx, cy) {
    const colors = ['var(--piece-L2)', 'var(--piece-L1)', 'var(--piece-M)', 'var(--color-white)'];
    for (let i = 0; i < 8; i += 1) {
      const angle = (Math.PI * 2 * i) / 8;
      const distPx = 38 + Math.random() * 18;
      const star = createSvgEl('circle', {
        cx,
        cy,
        r: 5 + Math.random() * 3,
        fill: colors[i % colors.length],
        class: 'sparkle-dot',
      });
      star.style.setProperty('--dx', `${(Math.cos(angle) * distPx).toFixed(1)}px`);
      star.style.setProperty('--dy', `${(Math.sin(angle) * distPx).toFixed(1)}px`);
      this.el.boardFxLayer.appendChild(star);
      window.setTimeout(() => star.remove(), 680);
    }
  }

  _triggerComplete(usedAltSolution = false) {
    if (this.isCompleted || !this.currentPuzzle) return;
    this.isCompleted = true;
    this._clearTimers();
    this.selectedPieceId = null;
    this.el.floatingToolbar.hidden = true;

    this.completedIds.add(this.currentPuzzle.id);
    this._saveProgress();

    // 모든 조각을 잠금 상태로 연출
    this.pieces.forEach((p) => {
      p.locked = true;
    });
    this._renderAll();

    this.sound.fanfare();
    this.confetti.burst(110);

    const msg = this.coach.puzzleComplete(this.currentPuzzle, usedAltSolution, this.voice.persona);
    this._updateCoachUI(msg.mood, msg.text, true);

    // 축하 모달 잠시 후 표시 (완성 그림 감상 시간 0.55초 부여)
    window.setTimeout(() => {
      if (!this.isCompleted || !this.currentPuzzle) return;
      this.el.winEmoji.textContent = this.currentPuzzle.emoji;
      this.el.winTitle.textContent = `'${this.currentPuzzle.title}' 완성!`;
      this.el.winMessage.textContent = msg.text;
      this.el.winAltBadge.hidden = !usedAltSolution;
      this.el.winModal.hidden = false;
    }, 550);
  }

  _hideWinModal() {
    this.el.winModal.hidden = true;
  }

  _goNextPuzzle() {
    if (!this.currentPuzzle) {
      this.goHome();
      return;
    }
    const idx = PUZZLES.findIndex((p) => p.id === this.currentPuzzle.id);
    const next = PUZZLES[(idx + 1) % PUZZLES.length];
    this.activeStageId = next.stage;
    this.startPuzzle(next.id);
  }

  // ========================================================
  // 3단계 산파법 생각 힌트
  // ========================================================
  _handleHintClick() {
    if (!this.currentPuzzle || this.isCompleted) return;
    this.sound.hint();
    this._resetIdleTimer();

    this.hintStep = (this.hintStep % 3) + 1;

    // 2단계 기준 조각 찾기 (아직 못 맞춘 조각 중 anchorPieceType 우선, 아니면 가장 넓은 조각)
    const remaining = this.pieces.filter((p) => !p.locked);
    let anchor =
      remaining.find((p) => PIECE_DEFS[p.id].type === this.currentPuzzle.anchorPieceType) ||
      remaining.sort((a, b) => PIECE_DEFS[b.id].area - PIECE_DEFS[a.id].area)[0];
    const anchorType = anchor ? PIECE_DEFS[anchor.id].type : 'L';
    const anchorName = PIECE_TYPE_LABELS[anchorType] || '큰 세모';

    const res = this.coach.stuckHint(this.currentPuzzle, this.hintStep, anchorName, this.voice.persona);
    this._updateCoachUI(res.mood, res.text, true);

    if (res.action === 'highlight_piece' && anchor) {
      this.highlightPieceId = anchor.id;
      this._renderAll();
      window.setTimeout(() => {
        if (this.highlightPieceId === anchor.id) {
          this.highlightPieceId = null;
          this._renderAll();
        }
      }, 4500);
    } else if (res.action === 'peek_guides') {
      // 이미 보조선이 켜져 있으면 3초간 은은하게 강조만, 꺼져 있으면 3초간 잠깐 엿보기!
      const wasOn = this.showGuides;
      this.showGuides = true;
      this._renderGuides();
      this._syncPlayToolbar();
      if (this.peekTimer) window.clearTimeout(this.peekTimer);
      this.peekTimer = window.setTimeout(() => {
        if (!wasOn) {
          this.showGuides = false;
          this._renderGuides();
          this._syncPlayToolbar();
        }
      }, 3000);
    }
  }

  // ========================================================
  // 자유 상상 공방 PNG 사진 저장
  // ========================================================
  _saveArtworkPng() {
    this.sound.click();
    const title = (this.el.freeTitleInput.value || '나의 칠교 작품').trim();
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 800;
    const ctx = canvas.getContext('2d');
    const styles = getComputedStyle(document.documentElement);

    // 따뜻한 배경
    ctx.fillStyle = styles.getPropertyValue('--color-bg').trim() || '#FFF9EE';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 둥근 도화지 테두리
    ctx.fillStyle = styles.getPropertyValue('--color-surface').trim() || '#FFFFFF';
    ctx.strokeStyle = styles.getPropertyValue('--color-border').trim() || '#EBD9C1';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(48, 96, 1104, 656, 36);
    ctx.fill();
    ctx.stroke();

    // 제목
    ctx.fillStyle = styles.getPropertyValue('--color-ink-deep').trim() || '#3E2F23';
    ctx.font = 'bold 44px "Malgun Gothic", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`🎨 ${title}`, 600, 68);

    // 조각 그리기
    const { minX, minY, width, height } = this.boardView;
    const scale = Math.min(1020 / width, 580 / height);
    const offsetX = 600 - (minX + width / 2) * scale;
    const offsetY = 424 - (minY + height / 2) * scale;

    for (const p of this.pieces) {
      if (!p.onBoard) continue;
      const def = PIECE_DEFS[p.id];
      const verts = getTransformedVertices(p.id, p.x, p.y, p.rotDeg, p.flipped);
      ctx.fillStyle = styles.getPropertyValue(def.colorVar).trim() || '#FF6B81';
      ctx.strokeStyle = styles.getPropertyValue(def.strokeVar).trim() || '#C94458';
      ctx.lineWidth = 4;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      verts.forEach(([x, y], idx) => {
        const px = offsetX + x * scale;
        const py = offsetY + y * scale;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // 워터마크
    ctx.fillStyle = styles.getPropertyValue('--color-ink-sub').trim() || '#7A6755';
    ctx.font = '24px "Malgun Gothic", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('반짝 칠교놀이 자유 상상 공방', 1126, 730);

    const a = document.createElement('a');
    a.download = `${title.replace(/[\\/:*?"<>|]/g, '_')}.png`;
    a.href = canvas.toDataURL('image/png');
    a.click();
    this._showToast('멋진 작품을 사진으로 저장했어요! 📸');
  }

  // ========================================================
  // 코치 말풍선 · 토스트 · 타이머
  // ========================================================
  _updateCoachUI(mood, text, speakNow = false) {
    this.coachMood = mood;
    this.coachText = text;
    this.el.coachAvatar.innerHTML = getMascotSvg(this.voice.persona, mood);
    this.el.coachMessage.textContent = text;
    this.el.coachBar.classList.remove('pop-in');
    void this.el.coachBar.offsetWidth;
    this.el.coachBar.classList.add('pop-in');

    if (speakNow) {
      this.voice.speak(text);
    }
  }

  _showToast(message) {
    this.el.toast.textContent = message;
    this.el.toast.hidden = false;
    this.el.toast.classList.remove('is-show');
    void this.el.toast.offsetWidth;
    this.el.toast.classList.add('is-show');
    window.clearTimeout(this._toastTimer);
    this._toastTimer = window.setTimeout(() => {
      this.el.toast.hidden = true;
    }, 2200);
  }

  _resetIdleTimer() {
    if (this.idleTimer) window.clearTimeout(this.idleTimer);
    if (this.isFreePlay || this.isCompleted || !this.currentPuzzle) return;

    this.idleTimer = window.setTimeout(() => {
      if (this.screen !== 'play' || this.isFreePlay || this.isCompleted || !this.currentPuzzle) return;
      if (this.coach.canAutoSpeak(14000)) {
        const msg = this.coach.idleNudge(this.currentPuzzle, this.voice.persona);
        this._updateCoachUI(msg.mood, msg.text, true);
      }
    }, 15000);
  }

  _clearTimers() {
    if (this.idleTimer) window.clearTimeout(this.idleTimer);
    if (this.peekTimer) window.clearTimeout(this.peekTimer);
    this.idleTimer = null;
    this.peekTimer = null;
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new TangramApp();
});
