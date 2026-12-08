<div align="center">
  <img src="public/pwa-192x192.png" alt="Atelier Grid 아이콘" width="88" />
  <h1>Atelier Grid</h1>
  <p><strong>어반 스케치 · 정물화 · 풍경화 아티스트를 위한 사진 기반 드로잉 & 조색 보조 웹앱</strong></p>

  <p>
    <a href="https://nawoojong.github.io/drawing_assistant/">
      <img src="https://img.shields.io/badge/웹_앱_바로_열기-nawoojong.github.io%2Fdrawing__assistant-E06D3B?style=for-the-badge" alt="웹 앱 바로 열기" />
    </a>
  </p>
  <p>
    <sub>👉 <strong><a href="https://nawoojong.github.io/drawing_assistant/">https://nawoojong.github.io/drawing_assistant/</a></strong> · 모바일/태블릿 최적화 · 오프라인 PWA 지원</sub>
  </p>
</div>

---

## 주요 기능 한눈에 보기

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/demo_grid_crop.gif" alt="도화지 규격 크롭, 정사각형 그리드, 좌표 및 좌우 반전" width="100%" />
      <h4>📐 1. 도화지 규격 크롭 & 정사각형 그리드</h4>
      <ul>
        <li><b>실물 규격 프리셋:</b> <code>4:3</code>·<code>A4</code>·<code>B5</code>·<b><code>F4~F10호 캔버스</code></b> 및 <code>mm/inch</code> 직접 입력·가로세로 스왑</li>
        <li><b>왜곡 없는 정사각형 격자:</b> 가로 칸 수(<i>N<sub>x</sub></i>)만으로 실제 자 간격(<i>S = W / N<sub>x</sub></i>) 자동 계산 & 여백 점선 표시</li>
        <li><b><code>구도 크롭</code> ↔ <code>구도 확정</code>:</b> 크롭 잠금, 이중 대비선, <code>A1</code> 좌표, 대각선(<code>×</code>), 황금비율(<code>φ</code>), 좌우·상하 반전</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <img src="docs/demo_value_notan.gif" alt="컬러 흑백 전환, 스퀸트 블러, 노탄 명암 분리" width="100%" />
      <h4>🌗 2. 명암(Value) · 스퀸트 블러 · 노탄 분리</h4>
      <ul>
        <li><b><code>[ 컬러 | 흑백 ]</code> 즉시 전환:</b> 휘도 기반 순수 명암 비교로 색에 속지 않고 밝기 파악</li>
        <li><b>스퀸트 블러 (<code>0~24px</code>):</b> 눈을 가늘게 뜬 것처럼 디테일을 흐려 큰 덩어리만 포착</li>
        <li><b>노탄(Notan) & 단계화:</b> <code>2~7단계</code> 명도 분리 + 임계값 슬라이더로 핵심 그림자 형태 추출</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/demo_palette_eyedropper.gif" alt="돋보기 스포이드, 보색 추출 및 제한 팔레트 시뮬레이션" width="100%" />
      <h4>🎨 3. 돋보기 스포이드 & 제한 팔레트 시뮬레이션</h4>
      <ul>
        <li><b>돋보기 콜아웃 스포이드:</b> 손가락에 가리지 않는 확대 루페 + <code>1×1 / 3×3 / 5×5</code> 평균 색 추출</li>
        <li><b>조색 데이터 & 팔레트 저장:</b> <code>HEX · RGB · 명도(V%) · 채도(S%) · 보색</code> 확인 및 최대 8색 저장</li>
        <li><b>제한 팔레트 4종:</b> <code>Zorn 4색</code> · <code>3원색+화이트·엄버</code> · <code>어반 수채 5색</code> · <code>세피아</code> 미리보기</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <img src="docs/demo_studio_ar.gif" alt="클린 뷰, 줌 팬 잠금, 라이트박스 터치 잠금, AR 카메라 비교" width="100%" />
      <h4>📱 4. 현장 스케치 도구 (AR 비교 · 라이트박스 · 잠금)</h4>
      <ul>
        <li><b>AR 카메라 오버레이:</b> 후면 카메라로 내 종이를 비추며 반투명 사진·그리드를 겹쳐 비율 비교</li>
        <li><b>트레이싱 라이트박스:</b> 화면 위에서 본뜰 때 터치 잠금 (버튼 <b>1.2초 길게 눌러</b> 해제)</li>
        <li><b>클린 뷰(👁) · 줌/팬 잠금 · Wake Lock:</b> UI 숨김, 화면 밀림·꺼짐 방지 및 오프라인 자동 복원</li>
      </ul>
    </td>
  </tr>
</table>

---

## 빠른 사용 흐름 (4 Step)

1. **사진 선택 (`+`)**: 내 사진 촬영/업로드 또는 기본 제공 스튜디오 샘플 3종 선택
2. **규격 & `구도 크롭`**: `비율·크롭`에서 종이 규격 선택 → 드래그/줌으로 구도 잡고 상단 **`구도 확정`** 터치
3. **그리드 & 명암 분석**: `그리드`에서 자 간격(`mm`) 확인, `명암·색상`에서 노탄·스퀸트·스포이드 활용
4. **마무리 점검**: `⇄ 좌우 반전`으로 왜곡 체크, `작업·설정`에서 라이트박스 · AR 비교 활용

---

## 모바일 앱(PWA)으로 설치하기

| 기기 / 브라우저 | 설치 방법 |
| :--- | :--- |
| **Android (Chrome / 삼성 인터넷)** | [웹 앱](https://nawoojong.github.io/drawing_assistant/) 접속 → 상단 **앱 설치** 버튼 또는 메뉴(`⋮`) → **홈 화면에 추가** |
| **iPhone / iPad (Safari)** | 반드시 **Safari**로 [웹 앱](https://nawoojong.github.io/drawing_assistant/) 접속 → 하단 **공유** 버튼 → **홈 화면에 추가** |

---

<details>
<summary>개발 환경 실행 및 빌드</summary>

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # dist/ 프로덕션 빌드
npm run lint     # ESLint + 타입 검사
```

- `main` 브랜치 푸시 시 `.github/workflows/deploy.yml`을 통해 GitHub Pages로 자동 배포됩니다.

</details>