<div align="center">
  <img src="public/pwa-192x192.png" alt="Atelier Grid 아이콘" width="84" />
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

## 주요 기능 소개

### 1. 도화지 규격 크롭 (`구도 크롭` ↔ `구도 확정`)
<img src="docs/feat_01_crop_paper.jpg" alt="도화지 규격 크롭 모드와 구도 확정 모드 비교" width="760" />

- **`4:3` · `A4` · `B5` · `F4~F10호` 프리셋** 및 `mm / inch` 직접 입력·가로↔세로 스왑을 지원합니다.
- **`구도 크롭`**에서 프레임을 맞춘 뒤 **`구도 확정`**으로 잠그면 작업 중 실수로 구도가 틀어지지 않습니다.

---

### 2. 왜곡 없는 정사각형 그리드 & 보조선
<img src="docs/feat_02_square_grid.jpg" alt="정사각형 그리드, 대각선, 황금비율, 좌표 라벨, 여백 점선" width="760" />

- 도화지 가로 크기($W$)와 칸 수($N_x$)만으로 **실제 자 간격($S = W / N_x$)을 계산해 항상 정사각형 격자**를 그립니다(하단 여분은 점선으로 표시).
- **이중 대비선(외곽선+실선)**, `A1` 좌표 라벨, 칸 대각선(`×`), 황금비율(`φ`), `3×3/4×4` 등분 분할, **좌우·상하 반전(`⇄`/`⇅`)**을 제공합니다.

---

### 3. 그리드 여백 · 테두리 설정 (마스킹 테이프 프레임)
<img src="docs/feat_03_grid_margin.jpg" alt="그리드 여백 테두리 15mm 적용 예시" width="760" />

- 도화지 사방에 **`여백(mm / inch)`** 값을 넣어 실제 마스킹 테이프를 붙인 것과 같은 **테두리 프레임**을 만들 수 있습니다.
- 여백을 제외한 **실제 그림 영역** 기준으로 크롭과 정사각형 한 칸 크기($S$)가 자동 재계산됩니다.

---

### 4. 명암 분석 · 스퀸트 블러 · 노탄(Notan) 분리
<img src="docs/feat_04_value_notan.jpg" alt="원본, 흑백 스퀸트 블러, 노탄 2단계 비교" width="760" />

- **`[ 컬러 | 흑백 ]`** 전환으로 색의 간섭 없이 순수 휘도(Luminance) 기반의 명암만 비교합니다.
- **스퀸트 블러(`0~24px`)**와 **노탄(2~7단계 + 임계값 보정)**으로 복잡한 사진에서 빛과 그림자 덩어리를 즉시 추출합니다.

---

### 5. 돋보기 스포이드 & 제한 팔레트 시뮬레이션
<img src="docs/feat_05_palette_eyedropper.jpg" alt="돋보기 스포이드 보색 분석 및 Zorn 4색 제한 팔레트" width="760" />

- 손가락에 가리지 않는 **확대 돋보기 스포이드**(`1×1 / 3×3 / 5×5`)로 `HEX · RGB · 명도(V%) · 채도(S%) · 보색`을 읽고 최대 8색을 저장합니다.
- **`Zorn 4색` · `3원색+화이트·엄버` · `어반 수채 5색` · `세피아`** 제한 팔레트로 미리 색감을 맞춰볼 수 있습니다.

---

### 6. 트레이싱 라이트박스 · 클린 뷰 · 줌/팬 잠금
<img src="docs/feat_06_lightbox_lock.jpg" alt="트레이싱 라이트박스 터치 잠금 화면" width="760" />

- 화면 위에 종이를 대고 본뜰 때 터치를 완전히 막아주는 **라이트박스 잠금(1.2초 길게 눌러 해제)**을 지원합니다.
- 상단 **`👁` 클린 뷰(UI 숨김)**, **줌·팬 잠금**, **화면 꺼짐 방지(Wake Lock)**로 야외에서도 흔들림 없이 작업할 수 있습니다.

---

### 7. AR 카메라 비교 오버레이
<img src="docs/feat_07_ar_camera.jpg" alt="AR 카메라 반투명 오버레이 비교 예시" width="760" />

- 후면 카메라로 실제 내 스케치북을 비추면서 **반투명 레퍼런스 이미지와 그리드를 겹쳐** 선의 각도와 비율 오차를 바로 점검합니다.

---

## 모바일 앱(PWA)으로 설치하기

- **Android (Chrome / 삼성 인터넷)**: [웹 앱](https://nawoojong.github.io/drawing_assistant/) 접속 → 상단 **앱 설치** 버튼 또는 메뉴(`⋮`) → **홈 화면에 추가**
- **iPhone / iPad (Safari)**: 반드시 **Safari**로 [웹 앱](https://nawoojong.github.io/drawing_assistant/) 접속 → 하단 **공유** 버튼 → **홈 화면에 추가**

> 업로드한 이미지(`IndexedDB`)와 용지·그리드 설정(`localStorage`)은 기기에 자동 저장되며 오프라인에서도 동작합니다.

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