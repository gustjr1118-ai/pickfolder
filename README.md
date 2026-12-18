# 픽폴더 ♥ (`@pickfolder_`) — 무료 캐릭터 배경화면 링크 허브

`@lovefolder.kr` 스타일의 **무료 배경화면 + TeraBox 제휴 다운로드 링크 허브** 정적 사이트입니다.
빌드 도구 없이 `HTML + CSS + Vanilla JS`만으로 동작하며, 브랜드·안내문은 `data/site.json`,
배경화면 카드 목록은 `data/wallpapers.json` **한 파일씩**에서 관리합니다.

- 브랜드/핸들: **`픽폴더 ♥` / `@pickfolder_`** (임시 이름 — `data/site.json`의 `brand`만 고치면 사이트 전체에 반영)
- 톤: 파스텔 핑크 폴더 · 크레파스 낙서 감성 (Pretendard 900 헤드라인)
- 카드 그리드: 모바일 2열 / 데스크톱 3열 · 실시간 검색 · 카테고리 칩 · 정렬 · 상세 시트
- TeraBox 링크 연결 전에는 버튼을 누르면 `TeraBox 링크 준비 중 (곧 오픈!)` 토스트가 뜹니다.

---

## 1. 폴더 구조

```
pickfolder/
├── index.html                      # 페이지 마크업 (카드가 여기에 없습니다)
├── .nojekyll                       # GitHub Pages Jekyll 비활성화
├── assets/
│   ├── css/styles.css              # 디자인 토큰·레이아웃·컴포넌트 (모바일 퍼스트)
│   ├── js/app.js                   # site.json + wallpapers.json 로드 → 렌더·검색·필터·시트·토스트
│   ├── fonts/PretendardVariable.woff2
│   ├── favicon.svg
│   ├── thumbs/
│   │   ├── vol1-cover.png          # VOL.1 인스타 피드 표지 (1080×1350, 4:5)
│   │   ├── vol1-cover.webp         # 사이트 카드용 (1080×1350)
│   │   └── vol1-cover-540.webp
│   └── wallpapers/vol1/
│       ├── vol1_1_rabbit_quit.png      # 1440×2560 (9:16) 고화질 원본
│       ├── vol1_2_bear_coffee.png
│       ├── vol1_3_cat_luck.png
│       ├── vol1_4_friends_pattern.png
│       ├── web/*.webp                  # 상세 시트용 (720×1280)
│       └── thumbs/*.webp               # 상세 시트 썸네일 (360×640)
├── data/
│   ├── site.json                   # ★ 브랜드·안내문·검색어·필터·정렬·푸터
│   └── wallpapers.json             # ★ 카드 목록 (TeraBox URL·상태·이미지 경로)
├── tools/
│   ├── cover.html                  # 인스타 표지 HTML (폰 목업 3대 + 타이틀)
│   ├── make-cover.py               # cover.html → assets/thumbs/vol1-cover.png
│   └── qa.py                       # Playwright 화면 검수 (스크린샷 + 자동 체크)
└── preview/                        # qa.py 가 찍은 검수 스크린샷
```

---

## 2. 브랜드·문구 바꾸기 — `data/site.json` 한 곳

```json
"brand": { "name": "픽폴더 ♥", "handle": "@pickfolder_" }
```

- `brand.name` / `brand.handle` → 헤더·탭 제목
- `page.title` / `page.description` / `page.ogImage` → SEO·공유 카드
- `search.placeholder` → 검색창 (`콘텐츠명 또는 캐릭터명 검색`)
- `notice.title` / `notice.lines` → 무료·테라박스·제휴 안내 배너
- `filters` → 필터 칩 (`전체`, `캐릭터`, `응원·직장인`, `부적` …)
- `sorts` → 정렬 옵션 (`최신순`, `오래된순`)
- `labels.howTo` → 저장 방법 3단계
- `footer` → 맨 아래 문구

> `index.html`의 기본 텍스트는 JS 미동작 시 폴백일 뿐, 화면 표시는 모두 `site.json`이 덮어씁니다.
> 아직 계정명이 확정 전이라면 `site.json`의 두 값만 바꿔 주세요.

---

## 3. 배경화면 카드 추가 · TeraBox 링크 연결 — `data/wallpapers.json`

```json
{
  "id": "vol1-doodle",
  "order": 1,
  "date": "2026-12-18",
  "vol": "VOL.1",
  "title": "삐뚤빼뚤 낙서 배경화면 4종",
  "subtitle": "일 그만할래! · 토끼 · 곰돌이 · 뚱냥이 · 친구들 패턴",
  "category": "캐릭터",
  "tags": ["캐릭터", "응원·직장인", "부적"],
  "keywords": ["낙서", "토끼", "곰돌이", "뚱냥이", "패턴"],
  "badge": "NEW",
  "status": "pending",
  "pendingMessage": "TeraBox 링크 준비 중 (곧 오픈!)",
  "teraboxUrl": "",
  "cta": "낙서 배경 받기 ♡",
  "cover": "assets/thumbs/vol1-cover.webp",
  "count": "4종",
  "items": [ { "name": "…", "desc": "…", "thumb": "…", "web": "…", "file": "…" } ]
}
```

- **TeraBox 링크 연결**: 해당 카드의 `"teraboxUrl"`에 링크를 넣으면 버튼이 새 탭으로 그 링크를 엽니다.
  (비워 두면 `"pending"` 상태로 두고, 클릭 시 `pendingMessage` 토스트만 띄웁니다.)
- **상태**: `"status": "pending"` → 링크 대기 · `"status": "soon"` → `곧 공개 ♡` 예고 카드(커버 없이 파스텔 타일)
- **필터 매칭**: `tags`에 칩 id(`캐릭터`, `응원·직장인`, `부적`)를 넣으면 해당 칩에 노출됩니다.
- **검색 매칭**: `title`·`subtitle`·`tags`·`keywords`·`items[].name/desc`의 문자열을 공백 무시하고 찾습니다.
- 공개 카드(`pending`/링크 있음)가 항상 예고 카드(`soon`)보다 먼저 정렬됩니다.

---

## 4. 1호 배경화면 · 인스타 표지 다시 만들기

```bash
# 1) 인스타 표지 (1080×1350) — tools/cover.html → assets/thumbs/vol1-cover.png
LD_LIBRARY_PATH=/workspace/.libs/usr/lib/x86_64-linux-gnu python3 tools/make-cover.py

# 2) 화면 검수 + 스크린샷 (데스크톱 1280×900 / 모바일 390×844)
LD_LIBRARY_PATH=/workspace/.libs/usr/lib/x86_64-linux-gnu python3 tools/qa.py
#    라이브 URL로도 검수 가능
LD_LIBRARY_PATH=/workspace/.libs/usr/lib/x86_64-linux-gnu python3 tools/qa.py --url https://<주소> --tag live
```

- 배경화면 4종: 1440×2560 PNG, **상단 30% 여백**(잠금화면 시계 자리)
- 인스타 표지: 아이폰 3대 목업(잠금화면 `12월 18일 금요일 4:19`) + 하단 타이틀
  `일 그만할래! 삐뚤빼뚤 낙서 배경화면 무료 공유🖍️`
- TeraBox 업로드용 묶음: `/workspace/downloads/pickfolder_vol1_doodle.zip` (4종 PNG + 사용안내.txt)

---

## 5. 배포

### GitHub Pages (현재 운영 · 활성화됨)
- 저장소: `https://github.com/gustjr1118-ai/pickfolder`
- 라이브: `https://gustjr1118-ai.github.io/pickfolder/` (2026-12-18 `built` 확인)
- Settings → Pages 가 `main / (root)` 로 설정되어 있어 `git push` 만으로 1분 내 반영됩니다.
- ※ Pickle GitHub 앱에는 Pages 권한이 없어 `gh api ... /pages` 는 403 (`Resource not accessible by integration`)입니다. Pages 설정은 저장소 Settings 화면에서 한 번 켜 두면 끝입니다.
- 검수: `LD_LIBRARY_PATH=/workspace/.libs/usr/lib/x86_64-linux-gnu python3 tools/qa.py --url https://gustjr1118-ai.github.io/pickfolder/ --tag live`

### Cloudflare Pages (`.pages.dev`) 연결 — 둘 중 하나
1. **Git 연결 (권장 · 자동 배포)**
   - Cloudflare 대시보드 → Workers & Pages → Create → Pages → **Connect to Git** → `gustjr1118-ai/pickfolder` 선택
   - Framework preset: `None`, Build command: *(비움)*, Build output directory: `/`
   - 배포 후 `https://pickfolder.pages.dev` 주소 획득. `main`에 푸시할 때마다 자동 재배포
2. **Direct Upload (CLI)**
   ```bash
   cd projects/pickfolder
   npx wrangler pages deploy . --project-name=pickfolder
   ```

---

## 6. 운영 체크리스트

- [ ] 계정명 확정 → `data/site.json` `brand.name` / `brand.handle` 수정 (+ `page.title`, `og:title`)
- [ ] TeraBox에 `pickfolder_vol1_doodle.zip` 업로드 → 공유 링크를 `wallpapers.json` `teraboxUrl` 에 입력
- [ ] `preview/` 스크린샷은 검수용이라 배포에 영향 없음 (필요 없으면 삭제해도 됨)
