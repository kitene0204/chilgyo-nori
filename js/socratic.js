/**
 * ============================================================
 * js/socratic.js - 산파법(사고력 촉진) 코치 발문 생성기
 * ============================================================
 * 초보자(교육자) 안내:
 * 산파법(소크라테스식 대화법)은 정답을 곧바로 알려주지 않고,
 * 아이가 스스로 관찰하고 비교하고 추측하게 만드는 질문법입니다!
 *
 * 이 파일은:
 * 1) 선생님(정중하고 따뜻한 존댓말 "~해 볼까요?")
 * 2) 친구(다정하고 신나는 아이 말투 "~해 볼까?")
 * 두 가지 말투로 상황별 질문을 만들어 줍니다.
 */

/** 배열에서 이전과 겹치지 않게 무작위 문장 하나 고르기 */
function pickRandom(list, lastText = '') {
  if (!list || list.length === 0) return '';
  if (list.length === 1) return list[0];
  const filtered = list.filter((item) => item !== lastText);
  const pool = filtered.length > 0 ? filtered : list;
  return pool[Math.floor(Math.random() * pool.length)];
}

/**
 * 선생님 존댓말 질문을 친구(아이) 반말 질문으로 자연스럽게 다듬는 보조 함수
 * (퍼즐별 socraticQuestions를 친구 모드에서도 자연스럽게 들려주기 위해 사용)
 */
function adaptQuestionForChild(text) {
  return text
    .replace(/보이나요\?/g, '보여?')
    .replace(/될까요\?/g, '될까?')
    .replace(/맞아떨어질까요\?/g, '딱 맞을까?')
    .replace(/볼까요\?/g, '볼까?')
    .replace(/있나요\?/g, '있어?')
    .replace(/있을까요\?/g, '있을까?')
    .replace(/같나요\?/g, '같아?')
    .replace(/어울릴까요\?/g, '어울릴까?')
    .replace(/남나요\?/g, '남아?')
    .replace(/인가요\?/g, '야?')
    .replace(/할까요\?/g, '할까?')
    .replace(/무엇일까요\?/g, '뭘까?')
    .replace(/어디일까요\?/g, '어딜까?')
    .replace(/어느 것일까요\?/g, '어느 걸까?')
    .replace(/않을까요\?/g, '않을까?')
    .replace(/해 봐요!/g, '해 보자!')
    .replace(/생각해 봐요!/g, '생각해 보자!')
    .replace(/맞을까요\?/g, '맞을까?')
    .replace(/않나요\?/g, '않아?')
    .replace(/좋을까요\?/g, '좋을까?')
    .replace(/남죠\?/g, '남지?')
    .replace(/보여요!/g, '보여!')
    .replace(/닮았어요!/g, '닮았어!')
    .replace(/있대요\./g, '있대!');
}

export class SocraticCoach {
  constructor() {
    this.lastMessage = '';
    this.lastTriggerTime = 0;
    this.questionIndex = 0;
  }

  /** 새 퍼즐 시작 시 상태 초기화 */
  reset() {
    this.questionIndex = 0;
    this.lastTriggerTime = 0;
  }

  /**
   * 쿨다운 체크: 너무 자주 말을 걸어 아이의 생각을 방해하지 않도록 합니다.
   */
  canAutoSpeak(minIntervalMs = 11000) {
    return Date.now() - this.lastTriggerTime >= minIntervalMs;
  }

  _remember(text) {
    this.lastMessage = text;
    this.lastTriggerTime = Date.now();
    return text;
  }

  /** 1. 퍼즐 시작 인사 + 첫 관찰 질문 */
  welcome(puzzle, persona) {
    const firstQ = puzzle.socraticQuestions[0] || '가장 먼저 어디를 채워 보면 좋을까요?';
    const text =
      persona === 'child'
        ? `우와, '${puzzle.title}'다! ${adaptQuestionForChild(firstQ)}`
        : `${puzzle.emoji} '${puzzle.title}'을 함께 탐험해 볼까요? ${firstQ}`;
    return { mood: 'happy', text: this._remember(text) };
  }

  /** 2. 자리는 가까운데 각도만 안 맞을 때: 회전 유도 질문 */
  needsRotate(pieceName, persona) {
    const teacherLines = [
      `오! 자리는 아주 가까워진 것 같아요. ${pieceName}을 살짝 돌려 보면 빈칸 모양이랑 닮아지지 않을까요?`,
      `아주 좋은 도전이에요! ${pieceName}의 뾰족한 곳이 어느 쪽을 바라보면 딱 맞을까요?`,
      `거의 다 왔어요! 손가락으로 빙글 돌려 보면서 빈 공간의 기울기를 비교해 볼까요?`,
    ];
    const childLines = [
      `오! 자리는 엄청 가까워졌어! ${pieceName}을 살짝 돌려 보면 딱 맞지 않을까?`,
      `와, 거의 다 찾았다! ${pieceName}의 뾰족한 데가 어디로 가야 할까?`,
      `조금만 빙글 돌려 볼까? 빈칸이랑 똑같이 생겼는지 찾아보자!`,
    ];
    const text = pickRandom(persona === 'child' ? childLines : teacherLines, this.lastMessage);
    return { mood: 'curious', text: this._remember(text) };
  }

  /** 3. 평행사변형(기울어진 네모) 방향이 거울처럼 반대일 때: 뒤집기 유도 질문 */
  needsFlip(pieceName, persona) {
    const teacherLines = [
      `아무리 돌려도 기울어진 방향이 거울처럼 반대인 것 같지 않나요? 종이를 뒤집듯 '뒤집기'를 해 보면 어떤 모양이 될까요?`,
      `좋은 발견이에요! ${pieceName}은 뒤집으면 다른 방향을 보게 돼요. 한 번 뒤집어 볼까요?`,
    ];
    const childLines = [
      `어? 돌려도 거울처럼 반대 방향인 것 같지 않아? '뒤집기' 버튼을 눌러 보면 어떨까?`,
      `${pieceName}은 휙 뒤집으면 반대쪽으로 기울어져! 한 번 해 볼까?`,
    ];
    const text = pickRandom(persona === 'child' ? childLines : teacherLines, this.lastMessage);
    return { mood: 'thinking', text: this._remember(text) };
  }

  /** 4. 빈 공간 크기와 다른 조각을 가져왔을 때: 크기 비교 질문 */
  sizeMismatch(pieceName, persona) {
    const teacherLines = [
      `${pieceName}이 빈 공간보다 더 클까요, 작을까요? 다른 조각과 크기를 비교해 볼까요?`,
      `좋은 시도예요! 이 자리에 들어갈 조각은 세모일까요, 네모일까요? 변의 길이를 살펴봐요.`,
      `조금 다른 모양인 것 같아요. 남은 조각 중에서 더 잘 어울리는 친구를 찾아볼까요?`,
    ];
    const childLines = [
      `${pieceName}이 빈칸보다 클까, 작을까? 다른 조각이랑 비교해 보자!`,
      `이 자리엔 세모가 어울릴까, 네모가 어울릴까? 한 번 더 찾아볼까?`,
      `조금 다른 친구 같아! 다른 조각도 대 보면 금방 알 수 있어!`,
    ];
    const text = pickRandom(persona === 'child' ? childLines : teacherLines, this.lastMessage);
    return { mood: 'curious', text: this._remember(text) };
  }

  /** 5. 조각을 하나 맞췄을 때: 과정 칭찬 + 다음 빈 공간 관찰 질문 */
  piecePlaced(placedCount, totalCount, persona) {
    const remain = totalCount - placedCount;
    if (remain <= 0) return null;

    if (remain === 1) {
      const text =
        persona === 'child'
          ? `우와! 이제 딱 한 조각만 남았어! 마지막 빈칸은 어떻게 생겼어?`
          : `정말 잘했어요! 이제 마지막 한 조각만 남았네요. 남은 빈 공간은 어떤 모양인가요?`;
      return { mood: 'excited', text: this._remember(text) };
    }

    const teacherLines = [
      `멋져요! 스스로 잘 찾았네요. 이제 남은 빈 공간 중에서 가장 넓은 곳은 어디일까요?`,
      `짝짝짝! ${placedCount}개를 완성했어요. 다음에 넣기 쉬운 자리는 어디처럼 보이나요?`,
      `훌륭해요! 방금 놓은 조각 덕분에 남은 모양이 더 잘 보이지 않나요?`,
    ];
    const childLines = [
      `대단해! 스스로 찾았네! 이제 남은 빈칸 중에 제일 큰 데는 어디야?`,
      `야호! 벌써 ${placedCount}개 맞췄어! 다음엔 어떤 조각을 놓아 볼까?`,
      `최고야! 방금 맞춘 덕분에 빈칸 모양이 더 잘 보이지 않아?`,
    ];
    const text = pickRandom(persona === 'child' ? childLines : teacherLines, this.lastMessage);
    return { mood: 'happy', text: this._remember(text) };
  }

  /** 6. 15초 동안 조작이 없거나 여러 번 놓쳤을 때 부드러운 질문 */
  idleNudge(puzzle, persona) {
    const qs = puzzle.socraticQuestions;
    const raw = qs[this.questionIndex % qs.length];
    this.questionIndex += 1;

    const text =
      persona === 'child'
        ? `천천히 생각해도 괜찮아! ${adaptQuestionForChild(raw)}`
        : `천천히 살펴보아도 괜찮아요. ${raw}`;
    return { mood: 'thinking', text: this._remember(text) };
  }

  /**
   * 7. 아이가 '생각 힌트' 버튼을 눌렀을 때의 3단계 산파법 도움!
   * - step 1: 퍼즐 맞춤형 산파법 질문 (스스로 발견하도록!)
   * - step 2: 기준 조각 하나만 반짝이게 표시 (정답 위치는 비밀!)
   * - step 3: 숨은 선을 3초만 엿보기 (눈으로 기억해 보기!)
   */
  stuckHint(puzzle, hintStep, anchorPieceName, persona) {
    if (hintStep === 1) {
      const qs = puzzle.socraticQuestions;
      const raw = qs[this.questionIndex % qs.length];
      this.questionIndex += 1;
      const text =
        persona === 'child'
          ? `흠~ 같이 생각해 보자! ${adaptQuestionForChild(raw)}`
          : `함께 생각의 씨앗을 찾아볼까요? ${raw}`;
      return { mood: 'thinking', text: this._remember(text), action: 'question' };
    }

    if (hintStep === 2) {
      const text =
        persona === 'child'
          ? `반짝이는 ${anchorPieceName}부터 먼저 생각해 볼까? 그림자에서 이 조각이 들어갈 만큼 넓은 곳은 어디야?`
          : `반짝이는 ${anchorPieceName}부터 먼저 살펴볼까요? 그림자에서 이 조각이 들어갈 만큼 넓은 곳은 어디일까요?`;
      return { mood: 'curious', text: this._remember(text), action: 'highlight_piece' };
    }

    const text =
      persona === 'child'
        ? `좋아! 숨은 선을 딱 3초만 잠깐 엿볼까? 눈으로 찰칵 기억해 봐!`
        : `좋아요! 숨은 선을 딱 3초만 엿볼까요? 눈으로 찰칵 기억해서 직접 놓아 보세요!`;
    return { mood: 'happy', text: this._remember(text), action: 'peek_guides' };
  }

  /** 8. 퍼즐 완성 축하 메시지 (대체 해법 인정 포함) */
  puzzleComplete(puzzle, usedAltSolution, persona) {
    if (usedAltSolution) {
      const text =
        persona === 'child'
          ? `우와! 진짜 천재다! 나랑 다른 방법으로 '${puzzle.title}'을 완벽하게 만들었어!`
          : `정말 놀라워요! 새로운 방법으로 '${puzzle.title}'을 완벽하게 채웠어요. 생각의 힘이 반짝반짝해요!`;
      return { mood: 'excited', text: this._remember(text) };
    }

    const teacherLines = [
      `정말 자랑스러워요! 스스로 생각해서 '${puzzle.title}'을 멋지게 완성했어요!`,
      `짝짝짝! 관찰하고 돌려 본 덕분에 '${puzzle.title}'이 살아났네요!`,
    ];
    const childLines = [
      `우와아! 해냈다! 네 힘으로 '${puzzle.title}'을 완성했어! 진짜 멋져!`,
      `최고야! 빙글빙글 돌려 보고 생각해서 '${puzzle.title}' 성공!`,
    ];
    const text = pickRandom(persona === 'child' ? childLines : teacherLines, this.lastMessage);
    return { mood: 'excited', text: this._remember(text) };
  }

  /** 9. 자유 상상 공방 안내 */
  freePlayWelcome(persona) {
    const text =
      persona === 'child'
        ? `여기는 자유 상상 공방이야! 일곱 조각으로 무엇을 만들어 볼까?`
        : `자유 상상 공방에 온 걸 환영해요! 오늘은 일곱 조각으로 어떤 멋진 이야기를 만들어 볼까요?`;
    return { mood: 'happy', text: this._remember(text) };
  }

  /** 10. 목소리 모드 전환 시 인사 */
  personaChanged(persona) {
    const text =
      persona === 'child'
        ? `안녕! 나는 네 친구 또또야! 같이 재미있게 생각하며 퍼즐 풀어 보자!`
        : `안녕하세요! 저는 다정한 부엉이 선생님이에요. 함께 천천히 생각하며 풀어 볼까요?`;
    return { mood: 'happy', text: this._remember(text) };
  }
}
