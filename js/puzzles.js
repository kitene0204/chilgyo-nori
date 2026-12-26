/**
 * ============================================================
 * js/puzzles.js - 4단계 × 4퍼즐 = 16개 칠교 퍼즐 데이터
 * ============================================================
 * 초보자(교육자) 안내:
 * - 모든 퍼즐의 조각 위치(slots)는 slotFromVertices() 함수로
 *   꼭짓점 좌표에서 정확한 회전/뒤집기를 자동 역산하여 생성합니다.
 * - 따라서 조각이 삐뚤어지거나 크기가 안 맞을 걱정이 없습니다!
 * - socraticQuestions는 답을 직접 알려주지 않고, 아이가 스스로
 *   모양·크기·방향을 관찰하고 생각하도록 돕는 산파법 질문들입니다.
 */

import { S, slotFromVertices } from './geometry.js';

/**
 * 난이도 단계 정보 (초등 1학년 첫걸음부터 7조각 박사까지!)
 */
export const STAGES = [
  {
    id: 'seed',
    name: '1단계 · 첫걸음',
    emoji: '🌱',
    shortDesc: '1학년 입문 · 2~3조각',
    detail: '큰 조각부터 쉽고 재미있게! 보조선이 도와줘요.',
    pieceRange: '2~3조각',
    defaultShowGuides: true,
    snapDist: 0.68,
    accentVar: '--stage-seed',
    accentDarkVar: '--stage-seed-dark',
  },
  {
    id: 'sprout',
    name: '2단계 · 쑥쑥 탐험',
    emoji: '🌿',
    shortDesc: '1~2학년 · 4조각',
    detail: '조각을 빙글빙글 돌려 빈 공간을 채워 봐요.',
    pieceRange: '4조각',
    defaultShowGuides: false,
    snapDist: 0.56,
    accentVar: '--stage-sprout',
    accentDarkVar: '--stage-sprout-dark',
  },
  {
    id: 'bloom',
    name: '3단계 · 반짝 도약',
    emoji: '🌸',
    shortDesc: '2~3학년 · 5~6조각',
    detail: '기울어진 네모 뒤집기도 함께 도전해 볼까요?',
    pieceRange: '5~6조각',
    defaultShowGuides: false,
    snapDist: 0.48,
    accentVar: '--stage-bloom',
    accentDarkVar: '--stage-bloom-dark',
  },
  {
    id: 'fruit',
    name: '4단계 · 칠교 박사',
    emoji: '🌟',
    shortDesc: '칠교 마스터 · 7조각',
    detail: '일곱 조각 모두를 합쳐 멋진 작품을 완성해요!',
    pieceRange: '7조각',
    defaultShowGuides: false,
    snapDist: 0.45,
    accentVar: '--stage-fruit',
    accentDarkVar: '--stage-fruit-dark',
  },
];

/**
 * 전체 16개 퍼즐 정의
 * - pieceIds: 이 퍼즐에서 사용하는 실제 조각 ID 목록 (중복 없음)
 * - anchorPieceType: 힌트 2단계에서 가장 먼저 생각해보기 좋은 대표 조각 타입
 * - socraticQuestions: 답을 숨긴 채 관찰과 사고를 촉진하는 질문 (3개 이상)
 */
export const PUZZLES = [
  // ========================================================
  // 1단계: 첫걸음 (🌱 2~3조각, 기본 보조선 ON)
  // ========================================================
  {
    id: 'seed-square',
    stage: 'seed',
    title: '큰 네모 상자',
    emoji: '🎁',
    story: '반듯한 선물 상자가 비어 있어요. 큰 세모 두 개로 채워 볼까요?',
    pieceIds: ['L1', 'L2'],
    anchorPieceType: 'L',
    slots: [
      slotFromVertices('L', [[0, 0], [2 * S, 0], [0, 2 * S]], 'slot-1'),
      slotFromVertices('L', [[2 * S, 2 * S], [2 * S, 0], [0, 2 * S]], 'slot-2'),
    ],
    socraticQuestions: [
      '이 상자 안에는 어떤 모양이 가장 먼저 들어갈 것처럼 보이나요?',
      '네모 상자를 비스듬하게 반으로 자르면 어떤 모양 두 개가 될까요?',
      '첫 번째 큰 세모를 놓고 나면, 남은 빈 공간은 어떤 모양인가요?',
      '큰 세모의 가장 긴 변이 어디로 향하면 딱 맞아떨어질까요?',
    ],
  },
  {
    id: 'seed-mountain',
    stage: 'seed',
    title: '뾰족한 산',
    emoji: '⛰️',
    story: '높고 뾰족한 산을 큰 세모 두 개로 멋지게 쌓아 볼까요?',
    pieceIds: ['L1', 'L2'],
    anchorPieceType: 'L',
    slots: [
      slotFromVertices('L', [[0, 2 * S], [2 * S, 2 * S], [2 * S, 0]], 'slot-1'),
      slotFromVertices('L', [[2 * S, 2 * S], [4 * S, 2 * S], [2 * S, 0]], 'slot-2'),
    ],
    socraticQuestions: [
      '이 큰 산을 가운데로 똑바로 반으로 나누어 보면 어떤 모양이 보일까요?',
      '산의 꼭대기에 뾰족한 모서리가 모이려면 조각을 어떻게 돌려야 할까요?',
      '두 큰 세모가 서로 등을 맞대면 어떤 모양이 될 것 같나요?',
    ],
  },
  {
    id: 'seed-boat',
    stage: 'seed',
    title: '통통 종이배',
    emoji: '🛶',
    story: '잔잔한 물 위를 떠다니는 귀여운 종이배를 만들어 봐요!',
    pieceIds: ['SQ', 'S1', 'S2'],
    anchorPieceType: 'SQ',
    slots: [
      slotFromVertices('SQ', [[S, S], [2 * S, S], [2 * S, 2 * S], [S, 2 * S]], 'slot-1'),
      slotFromVertices('S', [[0, S], [S, S], [S, 2 * S]], 'slot-2'),
      slotFromVertices('S', [[2 * S, S], [3 * S, S], [2 * S, 2 * S]], 'slot-3'),
    ],
    socraticQuestions: [
      '배의 한가운데 넓고 반듯한 곳에는 어떤 조각이 어울릴까요?',
      '양쪽 끝이 비스듬하게 올라간 부분에는 어떤 모양이 숨어 있나요?',
      '네모 양옆에 작은 세모를 어떻게 기대어 놓으면 배 모양이 될까요?',
    ],
  },
  {
    id: 'seed-tulip',
    stage: 'seed',
    title: '활짝 핀 튤립',
    emoji: '🌷',
    story: '봄바람에 살랑이는 튤립 꽃봉오리를 완성해 볼까요?',
    pieceIds: ['M', 'S1', 'S2'],
    anchorPieceType: 'M',
    slots: [
      slotFromVertices('M', [[0, S], [2 * S, S], [S, 2 * S]], 'slot-1'),
      slotFromVertices('S', [[0, S], [S, S], [0, 0]], 'slot-2'),
      slotFromVertices('S', [[S, S], [2 * S, S], [2 * S, 0]], 'slot-3'),
    ],
    socraticQuestions: [
      '튤립의 아래쪽 둥근 받침은 어떤 크기의 세모처럼 보이나요?',
      '위쪽에 뾰족하게 올라온 꽃잎은 몇 개가 보이나요?',
      '작은 세모 두 개를 어떤 방향으로 돌려 놓으면 꽃잎이 활짝 필까요?',
    ],
  },

  // ========================================================
  // 2단계: 쑥쑥 탐험 (🌿 4조각, 기본 보조선 OFF)
  // ========================================================
  {
    id: 'sprout-house',
    stage: 'sprout',
    title: '아늑한 작은 집',
    emoji: '🏠',
    story: '빗방울을 막아 주는 튼튼한 지붕과 벽을 지어 볼까요?',
    pieceIds: ['M', 'SQ', 'S1', 'S2'],
    anchorPieceType: 'M',
    slots: [
      slotFromVertices('M', [[0, S], [2 * S, S], [S, 0]], 'slot-1'),
      slotFromVertices('SQ', [[0, S], [S, S], [S, 2 * S], [0, 2 * S]], 'slot-2'),
      slotFromVertices('S', [[S, S], [S, 2 * S], [2 * S, 2 * S]], 'slot-3'),
      slotFromVertices('S', [[S, S], [2 * S, S], [2 * S, 2 * S]], 'slot-4'),
    ],
    socraticQuestions: [
      '집 그림자를 위쪽 지붕과 아래쪽 벽으로 나누어 생각해 볼까요?',
      '아래쪽 벽은 네모가 두 개 이어진 모양 같아요. 빈 공간 하나를 먼저 채워 볼까요?',
      '네모 말고 남은 작은 네모 공간을 세모 두 개로 만들 수 있을까요?',
      '지붕의 뾰족한 꼭지점이 위를 보려면 중간 세모를 어떻게 돌려야 할까요?',
    ],
  },
  {
    id: 'sprout-fish',
    stage: 'sprout',
    title: '헤엄치는 물고기',
    emoji: '🐟',
    story: '파란 바닷속을 신나게 헤엄치는 물고기 친구예요!',
    pieceIds: ['L1', 'L2', 'S1', 'S2'],
    anchorPieceType: 'L',
    slots: [
      slotFromVertices('L', [[0, 2], [2, 0], [2, 4]], 'slot-1'),
      slotFromVertices('L', [[2, 0], [4, 2], [2, 4]], 'slot-2'),
      slotFromVertices('S', [[3, 3], [5, 3], [4, 2]], 'slot-3'),
      slotFromVertices('S', [[2, 0], [4, 0], [3, 1]], 'slot-4'),
    ],
    socraticQuestions: [
      '물고기에서 가장 넓고 통통한 곳은 어디인가요?',
      '물고기 몸통을 위아래나 양옆으로 반으로 갈라 보면 어떤 조각이 숨어 있을까요?',
      '꼬리와 등지느러미처럼 작은 부분은 어떤 조각과 크기가 비슷해 보이나요?',
    ],
  },
  {
    id: 'sprout-rocket',
    stage: 'sprout',
    title: '우주 로켓',
    emoji: '🚀',
    story: '별나라로 출발하는 귀여운 미니 로켓을 조립해 봐요!',
    pieceIds: ['M', 'SQ', 'S1', 'S2'],
    anchorPieceType: 'M',
    slots: [
      slotFromVertices('M', [[0.5 * S, S], [2.5 * S, S], [1.5 * S, 0]], 'slot-1'),
      slotFromVertices('SQ', [[S, S], [2 * S, S], [2 * S, 2 * S], [S, 2 * S]], 'slot-2'),
      slotFromVertices('S', [[0, 2 * S], [S, 2 * S], [S, S]], 'slot-3'),
      slotFromVertices('S', [[2 * S, 2 * S], [3 * S, 2 * S], [2 * S, S]], 'slot-4'),
    ],
    socraticQuestions: [
      '로켓의 맨 위 뾰족한 머리는 어떤 세모 조각이 딱 맞을까요?',
      '로켓 몸통 가운데의 반듯한 자리에 들어갈 수 있는 조각은 무엇일까요?',
      '양쪽의 작은 날개를 보면 어떤 방향으로 기울어져 있는지 관찰해 볼까요?',
    ],
  },
  {
    id: 'sprout-sailboat',
    stage: 'sprout',
    title: '바다 돛단배',
    emoji: '⛵',
    story: '시원한 바람을 가득 안은 돛단배예요. 기울어진 네모를 잘 살펴봐요!',
    pieceIds: ['M', 'P', 'S1', 'S2'],
    anchorPieceType: 'M',
    slots: [
      slotFromVertices('S', [[0, 3], [2, 3], [1, 4]], 'slot-1'),
      slotFromVertices('P', [[1, 4], [3, 4], [4, 3], [2, 3]], 'slot-2'),
      slotFromVertices('S', [[0, 3], [2, 3], [1, 2]], 'slot-3'),
      slotFromVertices('M', [[2, 3], [4, 3], [2, 1]], 'slot-4'),
    ],
    socraticQuestions: [
      '물 위에 놓인 배 밑부분과 위로 솟은 돛 부분을 먼저 나누어 볼까요?',
      '배의 아래쪽 오른쪽이 비스듬하게 뻗어 있네요. 어떤 네모 조각과 닮았을까요?',
      '만약 기울어진 네모가 아무리 돌려도 반대로 기울면 어떻게 해 볼 수 있을까요?',
      '크기가 다른 두 개의 돛에는 각각 어떤 세모가 어울릴까요?',
    ],
  },

  // ========================================================
  // 3단계: 반짝 도약 (🌸 5~6조각, 뒤집기 활용 포함)
  // ========================================================
  {
    id: 'bloom-fox',
    stage: 'bloom',
    title: '아기 여우',
    emoji: '🦊',
    story: '쫑긋한 귀와 복슬복슬한 꼬리를 가진 아기 여우를 만나 볼까요?',
    pieceIds: ['M', 'SQ', 'P', 'S1', 'S2'],
    anchorPieceType: 'M',
    slots: [
      slotFromVertices('S', [[1, 0], [1, 2], [2, 1]], 'slot-1'),
      slotFromVertices('S', [[2, 1], [3, 0], [3, 2]], 'slot-2'),
      slotFromVertices('SQ', [[1, 2], [2, 1], [3, 2], [2, 3]], 'slot-3'),
      slotFromVertices('M', [[2, 3], [4, 3], [4, 1]], 'slot-4'),
      slotFromVertices('P', [[4, 1], [4, 3], [5, 2], [5, 0]], 'slot-5'),
    ],
    socraticQuestions: [
      '여우의 얼굴, 쫑긋한 두 귀, 몸통, 꼬리를 손가락으로 하나씩 짚어 볼까요?',
      '얼굴은 반듯한 네모를 살짝 비스듬히 돌려 놓은 모양 같아요. 맞을까요?',
      '오른쪽으로 길게 뻗은 꼬리는 어떤 조각이 들어갈 수 있을까요?',
      '기울어진 네모의 방향이 거울처럼 반대라면, 무엇을 눌러 보면 좋을까요?',
    ],
  },
  {
    id: 'bloom-butterfly',
    stage: 'bloom',
    title: '팔랑 나비',
    emoji: '🦋',
    story: '양쪽 날개가 꼭 닮은 예쁜 나비가 꽃밭을 날고 있어요!',
    pieceIds: ['L1', 'L2', 'SQ', 'S1', 'S2'],
    anchorPieceType: 'L',
    slots: [
      slotFromVertices('SQ', [[2 * S, S], [3 * S, S], [3 * S, 2 * S], [2 * S, 2 * S]], 'slot-1'),
      slotFromVertices('L', [[0, 2 * S], [2 * S, 2 * S], [2 * S, 0]], 'slot-2'),
      slotFromVertices('L', [[3 * S, 2 * S], [5 * S, 2 * S], [3 * S, 0]], 'slot-3'),
      slotFromVertices('S', [[S, 2 * S], [2 * S, 2 * S], [2 * S, 3 * S]], 'slot-4'),
      slotFromVertices('S', [[3 * S, 2 * S], [4 * S, 2 * S], [3 * S, 3 * S]], 'slot-5'),
    ],
    socraticQuestions: [
      '나비의 왼쪽과 오른쪽이 거울처럼 똑같이 생겼는지 살펴볼까요?',
      '가장 넓은 양쪽 날개는 어떤 큰 조각 두 개로 채울 수 있을까요?',
      '두 날개 사이의 작은 한가운데 몸통은 어떤 모양일까요?',
      '아래쪽에 살짝 나온 아랫날개에는 어떤 작은 조각이 숨어 있을까요?',
    ],
  },
  {
    id: 'bloom-castle',
    stage: 'bloom',
    title: '튼튼한 성',
    emoji: '🏰',
    story: '높은 탑과 성벽이 있는 동화 속 성을 만들어 볼까요?',
    pieceIds: ['L1', 'M', 'SQ', 'S1', 'S2'],
    anchorPieceType: 'L',
    slots: [
      slotFromVertices('L', [[0, 2 * S], [2 * S, 2 * S], [2 * S, 0]], 'slot-1'),
      slotFromVertices('SQ', [[2 * S, S], [3 * S, S], [3 * S, 2 * S], [2 * S, 2 * S]], 'slot-2'),
      slotFromVertices('S', [[2 * S, S], [3 * S, S], [3 * S, 0]], 'slot-3'),
      slotFromVertices('S', [[3 * S, S], [4 * S, S], [3 * S, 2 * S]], 'slot-4'),
      slotFromVertices('M', [[3 * S, 2 * S], [5 * S, 2 * S], [4 * S, S]], 'slot-5'),
    ],
    socraticQuestions: [
      '성 그림자에서 가장 높고 커다란 주탑은 어느 쪽에 있나요?',
      '가장 큰 조각 하나를 먼저 자리를 잡아 보면 나머지가 훨씬 잘 보이지 않을까요?',
      '왼쪽의 반듯한 성벽에는 어떤 네모 조각이 어울릴까요?',
      '남은 지붕과 가운데 틈은 세모들의 크기를 비교해서 채워 볼까요?',
    ],
  },
  {
    id: 'bloom-train',
    stage: 'bloom',
    title: '칙칙폭폭 기차',
    emoji: '🚂',
    story: '하얀 연기를 뿜으며 달려가는 멋진 증기 기관차예요!',
    pieceIds: ['L1', 'M', 'SQ', 'P', 'S1', 'S2'],
    anchorPieceType: 'L',
    slots: [
      slotFromVertices('S', [[0, 2 * S], [S, 2 * S], [S, S]], 'slot-1'),
      slotFromVertices('SQ', [[S, S], [2 * S, S], [2 * S, 2 * S], [S, 2 * S]], 'slot-2'),
      slotFromVertices('S', [[S, S], [2 * S, S], [2 * S, 0]], 'slot-3'),
      slotFromVertices('L', [[2 * S, 2 * S], [4 * S, 2 * S], [2 * S, 0]], 'slot-4'),
      slotFromVertices('P', [[3 * S, S], [4 * S, 2 * S], [5 * S, 2 * S], [4 * S, S]], 'slot-5'),
      slotFromVertices('M', [[2 * S, 0], [4 * S, 0], [3 * S, S]], 'slot-6'),
    ],
    socraticQuestions: [
      '기차 그림자에서 가장 커다란 중심 부분은 어디일까요?',
      '위쪽으로 뿜어져 나가는 연기 모양과 비슷한 세모는 어느 것일까요?',
      '오른쪽 앞부분의 비스듬한 범퍼는 어떤 조각을 써야 할까요? 뒤집기도 생각해 봐요!',
      '왼쪽 꼬리와 반듯한 운전실 창문 자리를 비교해 볼까요?',
    ],
  },

  // ========================================================
  // 4단계: 칠교 박사 (🌟 전체 7조각)
  // ========================================================
  {
    id: 'fruit-square',
    stage: 'fruit',
    title: '마법 정사각형',
    emoji: '🧩',
    story: '일곱 조각이 원래 하나였던 마법의 정사각형을 다시 완성해 봐요!',
    pieceIds: ['L1', 'L2', 'M', 'SQ', 'P', 'S1', 'S2'],
    anchorPieceType: 'L',
    slots: [
      slotFromVertices('L', [[0, 0], [4, 0], [2, 2]], 'slot-1'),
      slotFromVertices('L', [[0, 0], [2, 2], [0, 4]], 'slot-2'),
      slotFromVertices('M', [[4, 4], [2, 4], [4, 2]], 'slot-3'),
      slotFromVertices('S', [[2, 2], [3, 1], [3, 3]], 'slot-4'),
      slotFromVertices('SQ', [[2, 2], [3, 3], [2, 4], [1, 3]], 'slot-5'),
      slotFromVertices('S', [[0, 4], [1, 3], [2, 4]], 'slot-6'),
      slotFromVertices('P', [[4, 0], [4, 2], [3, 3], [3, 1]], 'slot-7'),
    ],
    socraticQuestions: [
      '큰 세모 두 개가 만나면 이 정사각형의 절반을 채울 수 있대요. 어떻게 놓아 볼까요?',
      '남은 절반 모서리 구석에 중간 세모가 딱 들어가면 어떤 빈 공간이 남나요?',
      '가운데 남은 공간을 네모와 기울어진 네모, 작은 세모들로 퍼즐처럼 맞춰 볼까요?',
      '혹시 기울어진 네모가 거울처럼 반대라면 뒤집기를 한 번 눌러 볼까요?',
    ],
  },
  {
    id: 'fruit-giant-mountain',
    stage: 'fruit',
    title: '거대한 산',
    emoji: '🏔️',
    story: '일곱 조각 모두가 모여 커다란 산을 만들었어요! 진짜 칠교 박사 도전!',
    pieceIds: ['L1', 'L2', 'M', 'SQ', 'P', 'S1', 'S2'],
    anchorPieceType: 'L',
    slots: [
      slotFromVertices('L', [[0, 4], [4, 4], [2, 2]], 'slot-1'),
      slotFromVertices('L', [[2, 2], [4, 4], [4, 0]], 'slot-2'),
      slotFromVertices('M', [[4, 4], [6, 4], [4, 2]], 'slot-3'),
      slotFromVertices('S', [[6, 2], [5, 1], [5, 3]], 'slot-4'),
      slotFromVertices('SQ', [[6, 2], [5, 3], [6, 4], [7, 3]], 'slot-5'),
      slotFromVertices('S', [[8, 4], [7, 3], [6, 4]], 'slot-6'),
      slotFromVertices('P', [[4, 0], [4, 2], [5, 3], [5, 1]], 'slot-7'),
    ],
    socraticQuestions: [
      '이 거대한 산을 가운데 세로선으로 딱 반으로 나누어 상상해 볼까요?',
      '왼쪽 반은 가장 큰 세모 두 개만으로 꽉 채울 수 있지 않을까요?',
      '오른쪽 반의 넓은 공간은 마법 정사각형의 절반을 맞춘 것과 아주 닮았어요!',
      '꼭대기에 붙는 기울어진 네모는 방향이 맞는지 꼭 확인해 볼까요?',
    ],
  },
  {
    id: 'fruit-big-house',
    stage: 'fruit',
    title: '행복한 큰 집',
    emoji: '🏡',
    story: '커다란 빨간 지붕 아래 일곱 조각 모두가 사이좋게 모여 살아요!',
    pieceIds: ['L1', 'L2', 'M', 'SQ', 'P', 'S1', 'S2'],
    anchorPieceType: 'L',
    slots: [
      slotFromVertices('L', [[0, 2 * S], [2 * S, 0], [2 * S, 2 * S]], 'slot-1'),
      slotFromVertices('L', [[2 * S, 0], [4 * S, 2 * S], [2 * S, 2 * S]], 'slot-2'),
      slotFromVertices('SQ', [[0, 2 * S], [S, 2 * S], [S, 3 * S], [0, 3 * S]], 'slot-3'),
      slotFromVertices('S', [[S, 2 * S], [S, 3 * S], [2 * S, 3 * S]], 'slot-4'),
      slotFromVertices('P', [[S, 2 * S], [2 * S, 2 * S], [3 * S, 3 * S], [2 * S, 3 * S]], 'slot-5'),
      slotFromVertices('M', [[2 * S, 2 * S], [4 * S, 2 * S], [3 * S, 3 * S]], 'slot-6'),
      slotFromVertices('S', [[4 * S, 2 * S], [4 * S, 3 * S], [3 * S, 3 * S]], 'slot-7'),
    ],
    socraticQuestions: [
      '커다란 지붕을 먼저 채운다면 어떤 큰 조각 두 개를 쓰면 좋을까요?',
      '지붕을 채우고 나면 아래에 길쭉한 네모 모양 집 벽이 남죠?',
      '길쭉한 집 벽의 왼쪽 끝을 반듯한 네모로 막고 남은 조각들을 이어 붙여 볼까요?',
      '기울어진 네모의 방향을 살피며 옆에 붙는 세모 모양을 상상해 봐요!',
    ],
  },
  {
    id: 'fruit-spaceship',
    stage: 'fruit',
    title: '멋진 우주선',
    emoji: '🛸',
    story: '은하수를 여행하는 최강 7조각 우주선! 발사 준비 완료할까요?',
    pieceIds: ['L1', 'L2', 'M', 'SQ', 'P', 'S1', 'S2'],
    anchorPieceType: 'L',
    slots: [
      slotFromVertices('M', [[S, S], [3 * S, S], [2 * S, 0]], 'slot-1'),
      slotFromVertices('L', [[S, S], [3 * S, S], [S, 3 * S]], 'slot-2'),
      slotFromVertices('L', [[3 * S, S], [3 * S, 3 * S], [S, 3 * S]], 'slot-3'),
      slotFromVertices('S', [[0, 3 * S], [S, 3 * S], [S, 2 * S]], 'slot-4'),
      slotFromVertices('S', [[3 * S, 2 * S], [3 * S, 3 * S], [4 * S, 3 * S]], 'slot-5'),
      slotFromVertices('SQ', [[S, 3 * S], [2 * S, 3 * S], [2 * S, 4 * S], [S, 4 * S]], 'slot-6'),
      slotFromVertices('P', [[2 * S, 3 * S], [3 * S, 3 * S], [4 * S, 4 * S], [3 * S, 4 * S]], 'slot-7'),
    ],
    socraticQuestions: [
      '우주선 그림자를 앞코, 몸통, 큰 날개, 불꽃으로 나누어 보면 쉬워 보여요!',
      '가장 넓은 가운데 큰 삼각형 두 개는 어디에서 만나고 있나요?',
      '양쪽 끝 위로 뾰족하게 붙은 작은 날개는 어떤 조각으로 만들까요?',
      '맨 아래 뿜어져 나오는 비스듬한 불꽃 모양과 꼭 닮은 조각은 무엇일까요?',
    ],
  },
];

/** stageId로 단계 정보 찾기 */
export function getStageById(stageId) {
  return STAGES.find((st) => st.id === stageId) || STAGES[0];
}

/** stageId에 속한 퍼즐 목록 반환 */
export function getPuzzlesByStage(stageId) {
  return PUZZLES.filter((pz) => pz.stage === stageId);
}

/** puzzleId로 퍼즐 객체 찾기 */
export function getPuzzleById(puzzleId) {
  return PUZZLES.find((pz) => pz.id === puzzleId) || PUZZLES[0];
}
