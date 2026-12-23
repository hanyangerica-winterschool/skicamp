# HEWS Ski Camp Survey

React + JSX + Vite로 만든 영어·중국어 병기 스키캠프 설문입니다. 첨부된 네 번째 캐릭터 원본은 `public/images/mascot.png`에 포함되어 있습니다.

## 실행

Node.js 22 이상에서 실행합니다.

```bash
npm install
cp .env.example .env
npm run dev
```

브라우저에서 터미널에 표시된 주소(기본 `http://localhost:5173`)를 엽니다. 환경변수가 없어도 디자인과 입력 화면을 미리 볼 수 있습니다. DB를 연결하기 전에는 제출 버튼이 비활성화되며 저장 성공으로 표시하지 않습니다.

## Supabase 연결

1. Supabase 프로젝트의 **SQL Editor**에서 [`supabase/schema.sql`](supabase/schema.sql) 전체를 실행합니다.
2. 프로젝트의 **Connect / Settings → API Keys**에서 프로젝트 URL과 publishable key를 확인합니다.
3. `.env`를 채웁니다.

```dotenv
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

4. 실행 중인 개발 서버를 재시작합니다.
5. 테스트 응답을 제출한 뒤 Supabase **Table Editor → ski_camp_responses**에서 확인합니다. 실제 참가자의 응답을 임의로 테스트 데이터로 사용하지 마세요.

기존 프로젝트의 legacy anon key도 사용할 수 있으며, 코드에서는 `VITE_SUPABASE_ANON_KEY`도 지원합니다. `VITE_` 환경변수는 브라우저에 공개되므로 **secret / service_role key, DB 비밀번호를 넣으면 안 됩니다**. `.env`는 Git에서 제외되어 있습니다.

공식 문서: [Supabase API 키](https://supabase.com/docs/guides/getting-started/api-keys), [React 연결](https://supabase.com/docs/guides/getting-started/tutorials/with-react).

## 설문 및 일정

- 필수 항목: ERICA 학번, 이메일, 여권과 동일한 영문 이름, 소속 대학(영문), 스키 수준.
- 스키 수준: Beginner / 初级, Intermediate / 中级, Advanced / 高级 중 하나.
- 개인정보 수집·이용 동의 후 제출합니다.
- 행사: **2027년 1월 23일(토), 휘닉스파크(Phoenix Park)**. 프로그램 표기는 기존 저장소에 맞춰 **2026 HEWS**를 사용합니다.
- 일정: 08:30–10:00 도착·대여, 10:00–12:00 오전 강습, 12:00–13:30 점심·휴식, 13:30–15:30 오후 리프트 강습, 15:30–16:30 장비 반납·출발 준비, 17:00 스키장 출발.
- 하계 설문 예시의 6월 18일 학번 조회 문구는 겨울 행사와 무관하여 제외했습니다. 사진의 불명확한 수기 메모는 반영하지 않았습니다.

## 데이터와 권한

`ski_camp_responses`에 응답과 서버 생성 시각을 저장합니다. 학번은 문자열로 저장하여 앞자리 0을 보존하며 영문자는 대문자로 정규화합니다. 같은 행사 날짜·학번 조합은 DB unique 제약으로 중복 제출을 차단합니다.

RLS를 활성화하고 방문자에게 응답 필드의 INSERT 권한을 부여합니다. `supabase/admin.sql`을 추가 적용하면 등록된 관리자 계정만 SELECT로 조회할 수 있습니다. 일반 로그인 계정도 응답을 읽을 수 없으며, 웹앱에서는 응답 수정·삭제 권한을 제공하지 않습니다. 클라이언트 검증 외에 DB에서도 필수 값, 길이, 스키 수준, 동의를 검증합니다. 이 공개 설문은 학번 소유자를 인증하지 않으므로, 인증된 학생만 제출해야 한다면 별도의 학교 로그인 또는 초대 검증이 필요합니다.

## 검증 및 빌드

```bash
npm test
npx playwright install chromium
npm run test:e2e
npm run build
npm run preview
```

E2E 테스트는 Playwright Chromium을 사용합니다. 이미 설치된 Chromium을 사용하려면 `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`에 실행 파일 경로를 지정할 수 있습니다. 테스트용 개발 서버의 Supabase 요청은 모의 응답으로 처리하므로 실제 DB에 테스트 정보를 저장하지 않습니다. 실제 Supabase 연결 검증은 환경변수 입력과 SQL 실행 후 진행해야 합니다.

## 주요 파일

- `src/App.jsx`: 설문, 일정, 원본 캐릭터, 제출 상태 UI
- `src/styles.css`: 반응형 겨울 테마, 키보드 포커스, 모션 최소화
- `src/lib/survey.js`: 검증, 정규화, 저장
- `src/lib/supabase.js`: 환경변수 기반 클라이언트
- `supabase/schema.sql`: 테이블, 제약, RLS, 권한
- `.env.example`: 환경변수 템플릿

글꼴은 Google Fonts에서 가져오며 네트워크가 없어도 시스템 대체 글꼴로 표시됩니다. 캐릭터 이미지는 외부 링크 없이 프로젝트에서 직접 제공합니다.

## GitHub Pages 배포

배포 워크플로는 `.github/workflows/deploy.yml`입니다. `main`에 push하면 테스트 → Vite 빌드 → GitHub Pages 배포를 자동 실행합니다.

1. 저장소 **Settings → Pages → Build and deployment → Source**를 **GitHub Actions**로 설정합니다.
2. **Settings → Secrets and variables → Actions → Secrets → New repository secret**에서 아래 두 개를 추가합니다. 로컬 `.env`의 값은 GitHub로 자동 전달되지 않습니다.

   | Name | Secret 값 |
   | --- | --- |
   | `VITE_SUPABASE_URL` | Supabase 프로젝트 URL (`https://…supabase.co`) |
   | `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key (`sb_publishable_…`) |

   이 배포 워크플로는 publishable key를 사용합니다. 로컬에서 legacy anon key를 사용 중이라면 Supabase Dashboard의 API Keys에서 publishable key를 복사하세요. secret / service_role 키는 사용하지 않습니다. GitHub Secret으로 등록해도 `VITE_` 값은 빌드된 웹사이트에 포함되므로 DB의 RLS 정책이 적용되어 있어야 합니다.

3. 아직 실행하지 않았다면 Supabase SQL Editor에서 `supabase/schema.sql`을 실행합니다.
4. 변경 파일을 커밋하고 `main`으로 push합니다. `.env`는 커밋하지 않습니다.

   ```bash
   git add .github/workflows/deploy.yml vite.config.js src/App.jsx index.html README.md
   git commit -m "Configure GitHub Pages deployment"
   git push origin main
   ```

5. 저장소 **Actions → Deploy ski camp to GitHub Pages**에서 build와 deploy가 모두 초록색인지 확인합니다.
6. 배포 완료 후 `https://hanyangerica-winterschool.github.io/skicamp/`를 엽니다. 실제 설문 제출 후 Supabase Table Editor에서 저장 결과를 확인합니다.

환경변수를 나중에 변경했다면 **Actions → Deploy ski camp to GitHub Pages → Run workflow → main → Run workflow**로 다시 빌드·배포합니다.

배포 빌드의 `VITE_BASE_PATH`는 `/skicamp/`, 로컬 기본 경로는 `/`입니다. 커스텀 도메인으로 이전하면 워크플로의 `VITE_BASE_PATH`를 `/`로 바꾸세요. 이미지와 favicon도 이 경로를 따릅니다.

공식 안내: [Vite의 GitHub Pages 배포](https://vite.dev/guide/static-deploy.html#github-pages).

## 비밀의 문 · 관리자 CSV 다운로드

요청한 `@supabase/supabase-js`, `papaparse`, `react-router-dom`을 사용합니다. F12의 Elements에서 `#page-title` 안의 `slopes!` 텍스트를 `hews!`로 바꾸면 **비밀의 문 들어가기** 버튼이 나타납니다. 이 버튼은 관리자 로그인 화면을 여는 이스터에그이며 데이터 조회 권한을 부여하지 않습니다.

관리자 주소: **https://hanyangerica-winterschool.github.io/skicamp/secret/**

### 최초 설정 (한 번)

1. 기존 `schema.sql`을 적용한 프로젝트의 Supabase **SQL Editor**에서 [`supabase/admin.sql`](supabase/admin.sql)을 실행합니다. 기존 응답은 그대로 유지됩니다. 기존 DB에는 `schema.sql`을 다시 실행할 필요가 없습니다. 나중에 `schema.sql`을 다시 실행했다면 반드시 `admin.sql`도 다시 실행하세요.
2. Supabase **Authentication → Users → Add user → Create new user**에서 관리자 이메일과 비밀번호를 지정합니다. 이메일 확인을 완료하거나 **Auto Confirm User** 옵션으로 확인된 계정을 생성하세요. 이 비밀번호는 `.env`, GitHub, 소스코드에 넣지 않습니다.
3. 생성한 사용자의 **User UID(UUID)**를 복사하고 SQL Editor에서 아래 SQL의 UUID를 바꿔 실행합니다.

   ```sql
   insert into public.ski_camp_admins (user_id)
   values ('여기에_관리자_User_UID_UUID')
   on conflict (user_id) do nothing;
   ```

4. 코드 변경을 `main`으로 push하여 GitHub Pages를 배포합니다. 기존 Supabase URL/publishable key만 사용하므로 추가 GitHub Secrets는 필요하지 않습니다.
5. 메인 화면에서 `slopes!`를 `hews!`로 변경 → **비밀의 문 들어가기** → 관리자 이메일·비밀번호로 **문 열기** → **CSV 다운로드**.

### 잠그기와 권한

- **문 잠그기 / 설문으로 돌아가기**: 진행 중인 조회를 취소하고 로그아웃한 후 메인 페이지로 돌아갑니다. 제목도 다시 `slopes!`로 표시됩니다.
- 로그인 상태는 메모리에만 존재합니다. 새로고침·탭 종료 시 다시 로그인해야 합니다. 관리자 화면에서 15분 동안 클릭·키보드 입력이 없으면 자동으로 잠깁니다.
- `/secret/`에 직접 접근하거나 DOM을 수정해도 Supabase 관리자 인증과 DB의 RLS 권한 없이는 응답을 조회할 수 없습니다. `ski_camp_admins`에 등록되지 않은 로그인 사용자는 조회할 수 없고, 사용자가 자기 자신을 관리자로 등록할 수도 없습니다.
- 관리자 해제는 SQL Editor에서 `delete from public.ski_camp_admins where user_id = '관리자_UUID';`를 실행합니다. 이후 조회와 다운로드 권한이 사라집니다. 이미 내려받은 CSV는 별도 파일이므로 문을 잠가도 삭제되지 않습니다.

### CSV 형식과 배포 경로

- CSV: UTF-8 BOM, 한국시간 제출일시, 행사일, 학번, 이메일, 영문 이름, 소속 대학, 스키 수준, 동의 여부, 응답 ID.
- 데이터 API의 행 수 제한과 관계없이 여러 페이지를 조회하며, 조회 중 오류나 권한 해제가 발생하면 부분 파일을 다운로드하지 않습니다. 내보내기 시작 이후 추가된 응답은 다음 다운로드에 포함됩니다. 조회 도중 SQL Editor에서 응답을 수정·삭제하는 작업은 피하세요.
- 한글·중국어, 쉼표, 줄바꿈을 처리하고 설문 입력이 Excel 수식으로 실행되지 않도록 이스케이프합니다. 학번의 앞자리 0을 유지하려면 Excel **데이터 → 텍스트/CSV에서**로 가져와 학번 열을 **텍스트**로 설정하세요.
- React Router의 `/secret` 라우트를 사용합니다. `npm run build` 후 `postbuild`가 `dist/secret/index.html`을 생성하므로 GitHub Pages에서도 `/skicamp/secret/` 직접 방문·새로고침이 가능합니다.
- `npm test`는 CSV·페이지 조회 테스트와 로컬 PostgreSQL(PGlite)의 RLS 테스트를 포함합니다. 운영 Supabase의 실제 응답을 테스트에 사용하지 않습니다.

참고: [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [Papa Parse CSV 옵션](https://www.papaparse.com/docs).
