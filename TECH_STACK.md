# Travelog 기술 스택 & API 연동 현황

> `package.json`, `src/` 코드베이스를 기준으로 실제 설치·구현된 내용만 정리합니다.
> 아직 구현되지 않은 기능은 "Backend 연동 현황" 절에 mock으로 명시합니다.

## 1. Frontend 기술 스택

### 프레임워크 / 언어 / 빌드 도구

| 항목 | 버전 |
|---|---|
| React | 19.2.8 |
| TypeScript | 6.0.3 (strict mode) |
| Vite | 8.1.5 |
| @vitejs/plugin-react | 6.0.4 |
| Tailwind CSS | 4.3.3 (`@tailwindcss/vite` 플러그인) |
| oxlint | 1.75.0 (lint) |

빌드: `tsc -b && vite build` (`npm run build`) — 타입 체크 후 프로덕션 번들 생성.

### 주요 라이브러리

| 패키지 | 버전 | 용도 |
|---|---|---|
| `react-router-dom` | 7.18.1 | 라우팅. `BrowserRouter` + `<Routes>` 선언형 방식(data router API 미사용). `useNavigate`/`useParams`/`useSearchParams`/`useLocation` 사용 |
| `exifr` | 7.1.3 | 브라우저에서 업로드된 사진의 EXIF(촬영일시 `DateTimeOriginal`/`CreateDate`, GPS 좌표)를 클라이언트 사이드에서 직접 파싱 (`src/services/uploadService.ts`) |
| `lucide-react` | 1.26.0 | 아이콘 컴포넌트 |
| `@types/google.maps` | 3.65.3 | Google Maps JS API 타입 정의 (devDependency) |

백엔드 통신은 별도 HTTP 라이브러리 없이 `fetch` API만 사용합니다(`src/apis/client.ts`).

## 2. 연동한 외부/공개 API

두 API 모두 `src/hooks/useGoogleMaps.ts`에서 스크립트 태그로 1회 로드합니다.

```
https://maps.googleapis.com/maps/api/js?key={VITE_GOOGLE_MAPS_API_KEY}&language=ko&region=KR&libraries=places
```

### Google Maps JavaScript API

| 사용처 | 기능 |
|---|---|
| `components/map/GlobeMap.tsx` | 홈 화면 지도. `mapTypeId: 'hybrid'`로 시작해 `zoom_changed` 리스너로 특정 줌 임계값(`MAP.MAP_2D_ZOOM_THRESHOLD`) 이상이면 `roadmap`(2D)으로 전환. 여행별 `google.maps.Marker`(방문/예정 색상 구분)와 `google.maps.Polyline`(점선 경로) 렌더링, `panTo`/`setZoom`으로 마커 포커스 이동 |
| `components/map/MiniRouteMap.tsx` | Travel Detail 상단의 여행 경로 미니맵 |
| `components/map/PlaceMap.tsx` | Place Detail 하단의 단일 방문지 지도 |
| `components/map/LocationPickerMap.tsx` | 방문지 수동 추가 시 지도를 탭해 좌표를 직접 지정하는 지도. 클릭 이벤트로 좌표 획득 |

### Google Geocoding API (`google.maps.Geocoder`)

| 사용처 | 기능 |
|---|---|
| `services/uploadService.ts`의 `reverseGeocode()` | 사진 업로드 분석 시, EXIF GPS 좌표 → 방문지명/도시/국가로 역지오코딩(좌표 → 지명 변환). 실패 시 "방문지 N" fallback |
| `components/travel/AddPlaceSheet.tsx` | 장소 검색 자동완성 결과 선택 시 `placeId`로 좌표를 조회(정지오코딩) |

### Google Places API (Autocomplete)

| 사용처 | 기능 |
|---|---|
| `components/travel/AddPlaceSheet.tsx` | `google.maps.places.AutocompleteService`로 장소명 검색 자동완성(디바운스 300ms). 결과 없음/쿼터 초과 시 지도 직접 지정으로 안내 |

### 그 외

현재 코드베이스에서 실제로 호출하는 외부 API는 위 Google Maps 계열과, 아래 절에 설명하는 자체 FastAPI 백엔드(`VITE_API_BASE_URL`)뿐입니다. 소셜 로그인(카카오/네이버/Apple) 버튼은 UI만 존재하며 실제 OAuth 연동은 되어 있지 않습니다.

## 3. Backend 연동 현황

FastAPI 백엔드(`VITE_API_BASE_URL`, prefix `/api/v1`)와의 통신은 `src/apis/` 폴더에만 위치합니다.

### 실제로 연동된 부분

| 기능 | 엔드포인트 | 파일 |
|---|---|---|
| 로그인 | `POST /api/v1/auth/login` | `apis/auth.ts` → `services/authService.ts` |
| 로그아웃 | `POST /api/v1/auth/logout` | `apis/auth.ts` → `services/authService.ts` (fire-and-forget, 실패해도 로컬 로그아웃은 진행) |
| 토큰 갱신 | `POST /api/v1/auth/refresh` | `apis/client.ts`의 `request()` 내부에서 401 응답 시 자동 호출 |

이 세 기능은 실제 서버 응답을 받아 동작하며, mock 데이터를 거치지 않습니다.

### 아직 mock으로 남아있는 부분

| 기능 | 파일 | 이유 |
|---|---|---|
| 회원가입 | `services/authService.ts`의 `signup()` | 회원가입 엔드포인트가 백엔드에 아직 없음. 성공 시 mock 토큰을 발급해 로그인 상태와 동일하게 취급하도록 임시 구현 |
| 아이디(이메일) 찾기 | `services/authService.ts`의 `findEmail()` | 대응 엔드포인트 없음. in-memory mock 계정 목록과 대조 |
| 비밀번호 찾기 | `services/authService.ts`의 `requestPasswordReset()` | 대응 엔드포인트 없음. 실제 이메일 발송 없이 mock 계정 목록 존재 여부만 확인 |
| 회원 탈퇴 | `services/authService.ts`의 `withdrawAccount()` | 삭제 엔드포인트 없음. mock 계정 목록에서 제거 후 로컬 로그아웃만 수행 |
| 여행(Travel) 전체 CRUD | `services/travelService.ts` | Travel/Place/Photo/Diary 관련 백엔드 엔드포인트가 아직 없음. in-memory 배열로 구현 |
| 사진 업로드·EXIF 분석 | `services/uploadService.ts` | 사진 저장(S3 등)·AI 제목 생성 백엔드가 없어 브라우저에서 EXIF를 직접 파싱하고 로컬 Object URL을 사용 |
| 사용자 프로필 | `services/userService.ts` | 프로필 조회/수정 엔드포인트 없음. 로그인/회원가입 성공 시 받은 이름만 in-memory 프로필에 반영 |

mock 서비스는 모두 모듈 전역 변수로 데이터를 들고 있어 **새로고침하면 초기화**됩니다. `services/mockData.ts`에 초기 시드 데이터(여행/방문지/사진)가 정의되어 있습니다.

## 4. 인증 방식

### JWT 발급/저장

- 로그인 성공 시 백엔드가 `access_token` + `refresh_token`을 발급 (`apis/auth.ts`의 `TokenResponse`).
- 저장은 `src/apis/tokenStore.ts` 한 곳에서만 담당하며, **`localStorage`**를 사용합니다(access 30분 / refresh 14일 수명이라 탭을 닫아도 유지되도록).
- 토큰 접근은 항상 `getAccessToken()`/`getRefreshToken()`/`setTokens()`/`clearTokens()`를 통해서만 이루어집니다.
- 로그인 여부(`getStoredStatus()`)는 refresh 토큰의 존재 여부로 판정하고, 게스트 모드는 별도로 `sessionStorage`(`travelog-auth-status` 키)에 `'guest'` 플래그만 기록합니다.
- 현재 로그인한 사용자의 이메일/이름은 토큰과 별도로 `sessionStorage`(`travelog-current-user` 키)에 저장해, 회원 탈퇴 시 본인 계정을 식별하는 데 사용합니다.

### 요청 시 인증 헤더 부착

`src/apis/client.ts`의 `request()`가 모든 백엔드 호출의 단일 창구입니다.

- 기본적으로 `Authorization: Bearer {accessToken}` 헤더를 자동으로 붙입니다(`auth: false` 옵션을 주면 생략 — 로그인/갱신 요청에 사용).

### 401 처리 및 자동 갱신 로직

1. 요청이 **401**을 받으면(그리고 `auth: true`인 경우), `POST /auth/refresh`로 갱신을 1회 시도합니다.
2. 여러 요청이 동시에 401을 받아도 진행 중인 갱신 요청은 하나로 합쳐집니다(`refreshInFlight` 프로미스 공유) — 중복 갱신 요청 방지.
3. 갱신 성공 시 새 access/refresh 토큰으로 교체(백엔드가 refresh 토큰 rotation을 하므로 기존 토큰은 폐기)한 뒤, 원래 요청을 **1회 재시도**합니다.
4. 갱신에 실패했거나 재시도에서도 401이면 토큰을 전부 지우고(`clearTokens()`) `ApiError(401, '다시 로그인해주세요')`를 던져 상위(라우트 가드 `RequireAuth`)에서 로그인 화면으로 리다이렉트되게 합니다.

## 5. 프로젝트 구조

```
src/
├── App.tsx              # 라우트 정의, 인증 가드(RequireAuth), 전체 화면 레이아웃 래퍼
├── main.tsx              # 앱 진입점 (BrowserRouter 마운트)
├── index.css              # 전역 스타일, Tailwind import
│
├── apis/                 # FastAPI 백엔드 호출 전용 계층 (fetch 래퍼, 토큰 저장, 인증 엔드포인트)
├── components/            # 재사용 UI 컴포넌트 (도메인별 하위 폴더로 구성)
│   ├── common/            #   토스트, 상태 뱃지 등 범용 컴포넌트
│   ├── home/              #   홈 화면 전용 (여행 요약 카드, 마커 바텀시트)
│   ├── map/                #   Google Maps 관련 컴포넌트 (지구본/미니맵/장소 지도/위치 선택)
│   ├── navigation/         #   하단 탭 내비게이션
│   ├── travel/             #   여행 상세 관련 (카드, 방문지 리스트, 수정/추가 시트)
│   └── upload/             #   업로드 플로우 (시트, 분석 오버레이, 위치 누락 모달)
├── constants/             # 매직 넘버·API 키 등 상수 (뷰포트, 줌 임계값, 국기 이모지 매핑 등)
├── contexts/              # React Context (AuthContext — 로그인 상태 전역 관리)
├── hooks/                 # 커스텀 훅 (Google Maps 로드, 홈 지도 상태, 업로드 플로우, 토스트 등)
├── layouts/               # 페이지 레이아웃 (하단 탭이 있는 AppLayout)
├── pages/                 # 라우트에 매핑되는 화면 컴포넌트
├── services/              # 비즈니스 로직 계층. 페이지는 이 계층을 통해서만 데이터에 접근
│                          #   (현재 대부분 mock in-memory 구현, apis/ 로 점진 대체 예정)
├── types/                 # 도메인 타입 정의 (Travel/Place/Photo/Diary 등) + 전역 타입 선언
└── utils/                 # 순수 유틸 함수 (거리 계산, 날짜 포맷, 여행 상태 판정 등)
```

컴포넌트에서 API를 직접 호출하지 않고 `services/`를 거치도록 강제하는 구조이므로, 위 "Backend 연동 현황"에서 mock으로 표시된 서비스 함수의 내부 구현만 교체하면 화면 코드 변경 없이 실제 백엔드로 전환할 수 있습니다.
