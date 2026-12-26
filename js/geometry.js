/**
 * ============================================================
 * js/geometry.js - 칠교 7조각 기하학 엔진
 * ============================================================
 * 초보자(교육자) 안내:
 * 이 파일은 칠교판 7개 조각의 정확한 수학적 모양(꼭짓점 좌표),
 * 이동·회전·뒤집기 계산, 자석 스냅 판정, 겹침 면적 계산,
 * 그리고 대체 해법(정답 그림과 같은 모양으로 채웠는지) 검사를 담당합니다.
 *
 * 표준 칠교 7조각 비율 (한 변 4짜리 정사각형, 전체 넓이 16 기준):
 * - 큰 삼각형 L1, L2 : 직각변 2√2, 빗변 4, 넓이 4 (각각)
 * - 중간 삼각형 M    : 직각변 2,   빗변 2√2, 넓이 2
 * - 정사각형 SQ      : 한 변 √2,   넓이 2
 * - 평행사변형 P     : 변 2 와 √2, 높이 1, 넓이 2 (유일하게 뒤집기 필요!)
 * - 작은 삼각형 S1,S2: 직각변 √2,  빗변 2, 넓이 1 (각각)
 * 합계: 4 + 4 + 2 + 2 + 2 + 1 + 1 = 16
 */

/** SVG 화면에서 단위 길이 1을 몇 픽셀(px)로 그릴지 정하는 값 */
export const UNIT = 56;

/** 루트 2 (약 1.41421356...) 상수 */
export const S = Math.SQRT2;

/**
 * 칠교 7개 조각의 기본 정의
 * - vertices: 무게중심 (0, 0)을 기준으로 한 로컬 꼭짓점 좌표 [x, y]
 * - label: 초등 1학년 눈높이에 맞춘 친근한 이름
 * - shortLabel: 버튼/배지에 들어갈 짧은 이름
 * - gradientId: index.html <defs>에 정의된 SVG 그라데이션 ID
 * - strokeVar: CSS 테두리 색상 변수 이름
 * - area: 수학적 넓이
 * - flippable: 뒤집기(거울 반전)가 모양에 영향을 주는지 여부
 */
export const PIECE_DEFS = {
  L1: {
    id: 'L1',
    type: 'L',
    label: '큰 세모(분홍)',
    shortLabel: '큰 세모',
    gradientId: 'grad-L1',
    strokeVar: '--piece-L1-stroke',
    colorVar: '--piece-L1',
    area: 4,
    flippable: false,
    vertices: [
      [-2, -2 / 3],
      [2, -2 / 3],
      [0, 4 / 3],
    ],
  },
  L2: {
    id: 'L2',
    type: 'L',
    label: '큰 세모(노랑)',
    shortLabel: '큰 세모',
    gradientId: 'grad-L2',
    strokeVar: '--piece-L2-stroke',
    colorVar: '--piece-L2',
    area: 4,
    flippable: false,
    vertices: [
      [-2, -2 / 3],
      [2, -2 / 3],
      [0, 4 / 3],
    ],
  },
  M: {
    id: 'M',
    type: 'M',
    label: '중간 세모(민트)',
    shortLabel: '중간 세모',
    gradientId: 'grad-M',
    strokeVar: '--piece-M-stroke',
    colorVar: '--piece-M',
    area: 2,
    flippable: false,
    vertices: [
      [-2 / 3, -2 / 3],
      [4 / 3, -2 / 3],
      [-2 / 3, 4 / 3],
    ],
  },
  SQ: {
    id: 'SQ',
    type: 'SQ',
    label: '반듯한 네모(하늘)',
    shortLabel: '네모',
    gradientId: 'grad-SQ',
    strokeVar: '--piece-SQ-stroke',
    colorVar: '--piece-SQ',
    area: 2,
    flippable: false,
    vertices: [
      [-S / 2, -S / 2],
      [S / 2, -S / 2],
      [S / 2, S / 2],
      [-S / 2, S / 2],
    ],
  },
  P: {
    id: 'P',
    type: 'P',
    label: '기울어진 네모(보라)',
    shortLabel: '기울 네모',
    gradientId: 'grad-P',
    strokeVar: '--piece-P-stroke',
    colorVar: '--piece-P',
    area: 2,
    flippable: true,
    vertices: [
      [-1.5, 0.5],
      [0.5, 0.5],
      [1.5, -0.5],
      [-0.5, -0.5],
    ],
  },
  S1: {
    id: 'S1',
    type: 'S',
    label: '작은 세모(살구)',
    shortLabel: '작은 세모',
    gradientId: 'grad-S1',
    strokeVar: '--piece-S1-stroke',
    colorVar: '--piece-S1',
    area: 1,
    flippable: false,
    vertices: [
      [-1, -1 / 3],
      [1, -1 / 3],
      [0, 2 / 3],
    ],
  },
  S2: {
    id: 'S2',
    type: 'S',
    label: '작은 세모(연두)',
    shortLabel: '작은 세모',
    gradientId: 'grad-S2',
    strokeVar: '--piece-S2-stroke',
    colorVar: '--piece-S2',
    area: 1,
    flippable: false,
    vertices: [
      [-1, -1 / 3],
      [1, -1 / 3],
      [0, 2 / 3],
    ],
  },
};

/** 7개 조각의 기본 ID 순서 (큰 조각 → 작은 조각) */
export const ALL_PIECE_IDS = ['L1', 'L2', 'M', 'SQ', 'P', 'S1', 'S2'];

/** 조각 타입(type)별 대표 조각 정의 (slotFromVertices 계산용) */
const TYPE_TO_SAMPLE_DEF = {
  L: PIECE_DEFS.L1,
  M: PIECE_DEFS.M,
  SQ: PIECE_DEFS.SQ,
  P: PIECE_DEFS.P,
  S: PIECE_DEFS.S1,
};

/**
 * 각도를 0° 이상 360° 미만으로 정규화합니다.
 */
export function normalizeAngle(deg) {
  let a = deg % 360;
  if (a < 0) a += 360;
  // 부동소수점 오차로 360에 아주 가까운 경우 0으로 정리
  if (Math.abs(a - 360) < 1e-6) return 0;
  return a;
}

/**
 * 다각형 꼭짓점 배열의 산술 무게중심(평균 좌표)을 계산합니다.
 */
export function getCentroid(vertices) {
  let sx = 0;
  let sy = 0;
  for (const [x, y] of vertices) {
    sx += x;
    sy += y;
  }
  return { x: sx / vertices.length, y: sy / vertices.length };
}

/**
 * 로컬 꼭짓점에 뒤집기(x 반전) → 회전(rotDeg) → 평행이동(x, y)을 적용합니다.
 */
export function transformVertices(localVertices, x, y, rotDeg, flipped = false) {
  const rad = (rotDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  return localVertices.map(([vx, vy]) => {
    const fx = flipped ? -vx : vx;
    const rx = fx * cos - vy * sin;
    const ry = fx * sin + vy * cos;
    return [rx + x, ry + y];
  });
}

/**
 * 조각 ID와 현재 상태(x, y, rotDeg, flipped)로 실제 월드 좌표 꼭짓점을 구합니다.
 */
export function getTransformedVertices(pieceId, x, y, rotDeg, flipped = false) {
  const def = PIECE_DEFS[pieceId];
  if (!def) throw new Error(`알 수 없는 조각 ID: ${pieceId}`);
  return transformVertices(def.vertices, x, y, rotDeg, flipped);
}

/**
 * 두 점 사이의 유클리드 거리 계산
 */
export function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/**
 * 꼭짓점 집합 A와 B가 순서와 무관하게 tolerance 이내로 모두 1:1 일치하는지 확인합니다.
 */
export function vertexSetsMatch(vertsA, vertsB, tolerance = 0.06) {
  if (vertsA.length !== vertsB.length) return false;
  const used = new Array(vertsB.length).fill(false);

  for (const [ax, ay] of vertsA) {
    let found = false;
    for (let j = 0; j < vertsB.length; j += 1) {
      if (used[j]) continue;
      const [bx, by] = vertsB[j];
      if (dist(ax, ay, bx, by) <= tolerance) {
        used[j] = true;
        found = true;
        break;
      }
    }
    if (!found) return false;
  }
  return true;
}

/**
 * [퍼즐 데이터 안전장치]
 * 월드 꼭짓점 배열(worldVertices)을 받아 해당 타입의 조각과
 * 100% 수학적으로 합동인 정확한 (x, y, rotDeg, flipped) 슬롯 객체를 역산합니다.
 * 만약 길이나 각도가 조금이라도 틀리면 즉시 Error를 던져 잘못된 퍼즐을 원천 차단합니다.
 */
export function slotFromVertices(type, worldVertices, slotId = '') {
  const def = TYPE_TO_SAMPLE_DEF[type];
  if (!def) throw new Error(`알 수 없는 조각 타입: ${type}`);
  if (worldVertices.length !== def.vertices.length) {
    throw new Error(
      `[${slotId || type}] 꼭짓점 개수가 맞지 않습니다. (필요: ${def.vertices.length}, 입력: ${worldVertices.length})`
    );
  }

  const center = getCentroid(worldVertices);
  const flipChoices = def.flippable ? [false, true] : [false];
  const candidateAngles = [0, 45, 90, 135, 180, 225, 270, 315];

  for (const flipped of flipChoices) {
    for (const rotDeg of candidateAngles) {
      const transformed = transformVertices(def.vertices, center.x, center.y, rotDeg, flipped);
      if (vertexSetsMatch(transformed, worldVertices, 1e-4)) {
        return {
          id: slotId || type,
          type,
          x: center.x,
          y: center.y,
          rotDeg,
          flipped,
          vertices: transformed,
        };
      }
    }
  }

  throw new Error(
    `[${slotId || type}] 입력한 꼭짓점이 표준 칠교 ${type} 조각과 합동이 아닙니다: ${JSON.stringify(worldVertices)}`
  );
}

/**
 * 다각형의 부호 있는 넓이 (CCW면 양수, CW면 음수)
 */
export function polygonSignedArea(poly) {
  let sum = 0;
  for (let i = 0; i < poly.length; i += 1) {
    const [x1, y1] = poly[i];
    const [x2, y2] = poly[(i + 1) % poly.length];
    sum += x1 * y2 - x2 * y1;
  }
  return sum / 2;
}

/**
 * 다각형을 반시계 방향(CCW)으로 정렬합니다. (클리핑 알고리즘용)
 */
function ensureCCW(poly) {
  return polygonSignedArea(poly) < 0 ? [...poly].reverse() : [...poly];
}

/**
 * Sutherland-Hodgman 알고리즘으로 두 볼록 다각형의 교집합 다각형을 구한 뒤
 * 겹치는 면적(양수)을 반환합니다. (칠교 조각은 모두 볼록 다각형입니다!)
 */
export function polygonsOverlapArea(polyA, polyB) {
  let output = ensureCCW(polyA);
  const clip = ensureCCW(polyB);

  for (let i = 0; i < clip.length; i += 1) {
    const [cx1, cy1] = clip[i];
    const [cx2, cy2] = clip[(i + 1) % clip.length];
    const input = output;
    output = [];
    if (input.length === 0) break;

    const isInside = (p) => (cx2 - cx1) * (p[1] - cy1) - (cy2 - cy1) * (p[0] - cx1) >= -1e-9;

    const intersect = (p1, p2) => {
      const a1 = p2[1] - p1[1];
      const b1 = p1[0] - p2[0];
      const c1 = a1 * p1[0] + b1 * p1[1];

      const a2 = cy2 - cy1;
      const b2 = cx1 - cx2;
      const c2 = a2 * cx1 + b2 * cy1;

      const det = a1 * b2 - a2 * b1;
      if (Math.abs(det) < 1e-12) return p1;
      return [(b2 * c1 - b1 * c2) / det, (a1 * c2 - a2 * c1) / det];
    };

    let s = input[input.length - 1];
    for (const e of input) {
      if (isInside(e)) {
        if (!isInside(s)) output.push(intersect(s, e));
        output.push(e);
      } else if (isInside(s)) {
        output.push(intersect(s, e));
      }
      s = e;
    }
  }

  if (output.length < 3) return 0;
  return Math.abs(polygonSignedArea(output));
}

/**
 * 조각 꼭짓점을 SVG <polygon points="..."> 문자열로 변환합니다.
 */
export function verticesToSvgPoints(vertices, scale = UNIT) {
  return vertices.map(([x, y]) => `${(x * scale).toFixed(2)},${(y * scale).toFixed(2)}`).join(' ');
}

/**
 * 여러 다각형(슬롯들)을 감싸는 전체 경계 상자(Bounding Box)를 계산합니다.
 */
export function getBounds(polygons) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const poly of polygons) {
    for (const [x, y] of poly) {
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
  }

  return {
    minX,
    minY,
    maxX,
    maxY,
    width: maxX - minX,
    height: maxY - minY,
    cx: (minX + maxX) / 2,
    cy: (minY + maxY) / 2,
  };
}

/**
 * 조각의 현재 방향이 슬롯의 방향과 (대칭 포함) 일치하는지 확인합니다.
 * 예: 정사각형 90° 회전 대칭, 평행사변형 180° 회전 대칭을 모두 자동 인정합니다!
 */
export function isSameOrientation(pieceId, rotDeg, flipped, slot, tolerance = 0.08) {
  const def = PIECE_DEFS[pieceId];
  if (!def || def.type !== slot.type) return false;
  const testVerts = transformVertices(def.vertices, slot.x, slot.y, rotDeg, flipped);
  return vertexSetsMatch(testVerts, slot.vertices, tolerance);
}

/**
 * 조각을 놓았을 때 어떤 슬롯과 맞물리는지 상세 분석합니다.
 * 산파법 코치가 정확한 상황별 질문을 던질 수 있도록 힌트 정보도 함께 돌려줍니다!
 */
export function matchSlot(pieceState, slots, snapDistUnits = 0.55) {
  const def = PIECE_DEFS[pieceState.id];
  if (!def) return { matched: false, slot: null, reason: 'none' };

  let bestExact = null;
  let bestExactDist = Infinity;
  let bestSameTypeNear = null;
  let bestSameTypeNearDist = Infinity;
  let bestOtherTypeNear = null;
  let bestOtherTypeNearDist = Infinity;

  for (const slot of slots) {
    const d = dist(pieceState.x, pieceState.y, slot.x, slot.y);

    if (slot.type === def.type) {
      if (d <= snapDistUnits && isSameOrientation(pieceState.id, pieceState.rotDeg, pieceState.flipped, slot, 0.14)) {
        if (d < bestExactDist) {
          bestExactDist = d;
          bestExact = slot;
        }
      } else if (d <= snapDistUnits * 1.65 && d < bestSameTypeNearDist) {
        bestSameTypeNearDist = d;
        bestSameTypeNear = slot;
      }
    } else if (d <= snapDistUnits * 1.15 && d < bestOtherTypeNearDist) {
      bestOtherTypeNearDist = d;
      bestOtherTypeNear = slot;
    }
  }

  if (bestExact) {
    return {
      matched: true,
      slot: bestExact,
      reason: 'exact',
      distance: bestExactDist,
    };
  }

  if (bestSameTypeNear) {
    // 같은 종류 조각인데 방향만 안 맞는 경우, 뒤집기가 필요한지 회전이 필요한지 파악!
    const needsFlip = def.flippable && bestSameTypeNear.flipped !== pieceState.flipped;
    return {
      matched: false,
      slot: bestSameTypeNear,
      reason: needsFlip ? 'needs_flip' : 'needs_rotate',
      needsFlip,
      needsRotate: true,
      distance: bestSameTypeNearDist,
    };
  }

  if (bestOtherTypeNear) {
    return {
      matched: false,
      slot: bestOtherTypeNear,
      reason: 'size_mismatch',
      distance: bestOtherTypeNearDist,
    };
  }

  return { matched: false, slot: null, reason: 'none' };
}

/**
 * [대체 해법 인정 엔진]
 * 오프스크린 캔버스(240×240)에 퍼즐 실루엣과 사용자가 배치한 모든 조각을 그려서
 * 겹침 < 5%, 실루엣 채움 >= 94%, 바깥 삐져나옴 < 5%이면 정답으로 인정합니다!
 */
export function checkCoverageWin(puzzle, pieceStates) {
  if (typeof document === 'undefined') return false;
  if (pieceStates.length !== puzzle.slots.length) return false;
  if (pieceStates.some((p) => !p.onBoard)) return false;

  // 조각끼리 겹치는 넓이 합 검사 (수학적 볼록 다각형 교집합)
  const polys = pieceStates.map((p) => getTransformedVertices(p.id, p.x, p.y, p.rotDeg, p.flipped));
  const totalPieceArea = pieceStates.reduce((acc, p) => acc + PIECE_DEFS[p.id].area, 0);

  let overlapArea = 0;
  for (let i = 0; i < polys.length; i += 1) {
    for (let j = i + 1; j < polys.length; j += 1) {
      overlapArea += polygonsOverlapArea(polys[i], polys[j]);
    }
  }
  if (overlapArea / totalPieceArea > 0.05) return false;

  // 오프스크린 캔버스 실루엣 커버리지 비교
  const SIZE = 240;
  const PADDING = 20;
  const bounds = getBounds(puzzle.slots.map((s) => s.vertices));
  const scale = Math.min((SIZE - PADDING * 2) / bounds.width, (SIZE - PADDING * 2) / bounds.height);
  const toCanvas = (x, y) => [
    SIZE / 2 + (x - bounds.cx) * scale,
    SIZE / 2 + (y - bounds.cy) * scale,
  ];

  const drawPolys = (list) => {
    const canvas = document.createElement('canvas');
    canvas.width = SIZE;
    canvas.height = SIZE;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#000000';
    for (const poly of list) {
      ctx.beginPath();
      poly.forEach(([x, y], idx) => {
        const [cx, cy] = toCanvas(x, y);
        if (idx === 0) ctx.moveTo(cx, cy);
        else ctx.lineTo(cx, cy);
      });
      ctx.closePath();
      ctx.fill();
    }
    return ctx.getImageData(0, 0, SIZE, SIZE).data;
  };

  const targetData = drawPolys(puzzle.slots.map((s) => s.vertices));
  const userData = drawPolys(polys);

  let targetPixels = 0;
  let coveredPixels = 0;
  let outsidePixels = 0;

  for (let i = 3; i < targetData.length; i += 4) {
    const inTarget = targetData[i] > 128;
    const inUser = userData[i] > 128;
    if (inTarget) {
      targetPixels += 1;
      if (inUser) coveredPixels += 1;
    } else if (inUser) {
      outsidePixels += 1;
    }
  }

  if (targetPixels === 0) return false;
  const coverage = coveredPixels / targetPixels;
  const overflow = outsidePixels / targetPixels;

  return coverage >= 0.94 && overflow < 0.05;
}

/**
 * 조각 중심에서 뻗어 나오는 안쪽 하이라이트 폴리곤(살짝 축소한 모습)을 계산해
 * 나무 블록에 햇살이 비친 듯한 입체 광택을 연출합니다.
 */
export function getInnerHighlightPoints(vertices, insetRatio = 0.84, scale = UNIT) {
  const c = getCentroid(vertices);
  const inner = vertices.map(([x, y]) => [
    c.x + (x - c.x) * insetRatio,
    c.y + (y - c.y) * insetRatio,
  ]);
  return verticesToSvgPoints(inner, scale);
}

/**
 * 두 다각형이 변(또는 꼭짓점 2개 이상)을 공유하여 서로 닿아 있는지 검사합니다.
 * (Node 무결성 검증 스크립트에서 모든 퍼즐이 하나로 연결되어 있는지 확인할 때 사용)
 */
export function polygonsShareEdge(polyA, polyB, tol = 0.02) {
  const edgeLen = (a, b) => dist(a[0], a[1], b[0], b[1]);
  const pointOnSegment = (p, a, b) => {
    const ab = edgeLen(a, b);
    const ap = edgeLen(a, p);
    const pb = edgeLen(p, b);
    return Math.abs(ap + pb - ab) <= tol;
  };

  let touchPoints = 0;
  const seen = [];
  const addPoint = (p) => {
    if (!seen.some((q) => dist(p[0], p[1], q[0], q[1]) <= tol)) {
      seen.push(p);
      touchPoints += 1;
    }
  };

  for (let i = 0; i < polyA.length; i += 1) {
    const a1 = polyA[i];
    const a2 = polyA[(i + 1) % polyA.length];
    for (let j = 0; j < polyB.length; j += 1) {
      const b1 = polyB[j];
      const b2 = polyB[(j + 1) % polyB.length];
      if (pointOnSegment(a1, b1, b2)) addPoint(a1);
      if (pointOnSegment(a2, b1, b2)) addPoint(a2);
      if (pointOnSegment(b1, a1, a2)) addPoint(b1);
      if (pointOnSegment(b2, a1, a2)) addPoint(b2);
    }
  }
  return touchPoints >= 2;
}
