# AI 콘텐츠 팩토리 배포 가이드

이 프로젝트는 **정적 웹 앱**입니다. 서버 측 렌더링이 없으며, API 키는 브라우저에서만 사용됩니다. 아래 방법 중 하나로 배포할 수 있습니다.

---

## 1. Docker로 배포

### 이미지 빌드 및 실행

```bash
# 이미지 빌드
docker build -t ai-contents-factory .

# 컨테이너 실행 (포트 8000)
docker run -p 8000:8000 ai-contents-factory
```

브라우저에서 **http://localhost:8000** 접속 시 `apps/index.html`로 자동 이동합니다.

### Docker Compose 예시

`docker-compose.yml`:

```yaml
version: "3"
services:
  web:
    build: .
    ports:
      - "8000:8000"
    restart: unless-stopped
```

실행: `docker-compose up -d`

---

## 2. Netlify 배포

1. [Netlify](https://www.netlify.com/)에 로그인 후 **Add new site** → **Import an existing project** 선택
2. Git 저장소 연결 (GitHub/GitLab 등)
3. 설정:
   - **Build command**: 비워 두기
   - **Publish directory**: `.` (프로젝트 루트)
4. **Deploy** 클릭

루트(`/`) 접속 시 `netlify.toml`에 의해 `/apps/index.html`로 연결됩니다.

---

## 3. Vercel 배포 (Git 저장소 임포트)

자세한 단계는 **[VERCEL.md](./VERCEL.md)**를 참고하세요.

1. [Vercel](https://vercel.com/) 로그인 후 **Add New** → **Project**
2. **Import Git Repository**에서 GitHub/GitLab/Bitbucket 저장소 선택
3. **Configure Project**:
   - **Framework Preset**: `Other`
   - **Root Directory** / **Build Command** / **Output Directory** / **Install Command**: 모두 비워 두기
4. **Deploy** 클릭

`vercel.json`에서 루트(`/`) 요청을 `/apps/index.html`로 보냅니다. 저장소에 푸시할 때마다 자동 재배포됩니다.

---

## 4. GitHub Pages 배포

1. 저장소 **Settings** → **Pages**
2. **Source**: GitHub Actions 또는 **Deploy from a branch**
3. **Branch**: `main` (또는 사용 중인 브랜치), 폴더: `/ (root)` 또는 **GitHub Actions** 사용

**브랜치로 배포하는 경우**  
- 저장소 이름이 `AI_Contents`이면 URL은 `https://<username>.github.io/AI_Contents/`  
- 루트의 `index.html`이 `/apps/index.html`로 리다이렉트하므로, `https://<username>.github.io/AI_Contents/apps/index.html`로 접속하면 됩니다.

**GitHub Actions로 배포하는 경우**  
- `.github/workflows/deploy.yml`을 추가해 `actions/upload-pages-artifact`와 `actions/deploy-pages`를 사용할 수 있습니다. (필요 시 별도 작성)

---

## 5. 기타 정적 호스팅 (AWS S3, Cloudflare Pages 등)

- **문서 루트**: 프로젝트 루트 전체 업로드
- **진입 URL**: `https://<도메인>/apps/index.html`  
  또는 루트에 `index.html`이 있으면 `https://<도메인>/` 접속 시 앱으로 리다이렉트됩니다.

---

## 주의사항

- **API 키**: OpenAI / Gemini API 키는 브라우저에서만 사용되며, 배포 서버에 키를 넣을 필요 없습니다. 사용자가 각자 설정 화면에서 입력합니다.
- **HTTPS**: Netlify, Vercel, GitHub Pages는 기본 HTTPS를 제공합니다. Docker나 자체 서버는 역프록시(nginx 등)에서 HTTPS를 설정하는 것을 권장합니다.
- **CORS**: API 호출은 브라우저에서 OpenAI/Gemini로 직접 나가므로, 별도 CORS 설정은 필요 없습니다.

이 가이드만으로 배포가 완료되며, 추가로 필요한 설정이 있으면 각 플랫폼 문서를 참고하면 됩니다.
