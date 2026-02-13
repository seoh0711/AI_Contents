# Vercel로 배포하기 (Git 저장소 임포트)

이 프로젝트는 **정적 웹 앱**이라 빌드 없이 그대로 배포됩니다. Git 저장소만 연결하면 됩니다.

---

## 1. Git 저장소 준비

프로젝트를 GitHub / GitLab / Bitbucket 중 하나에 올려두세요.

```bash
git init
git add .
git commit -m "Initial commit: AI 콘텐츠 팩토리"
git branch -M main
git remote add origin https://github.com/<사용자명>/<저장소명>.git
git push -u origin main
```

---

## 2. Vercel에서 Git 임포트

1. **https://vercel.com** 접속 후 로그인 (GitHub 등으로 연동 가능)
2. **Add New…** → **Project** 선택
3. **Import Git Repository**에서 사용 중인 Git 호스트 선택 후, 이 프로젝트 **저장소 선택**
4. **Configure Project** 화면에서:
   - **Framework Preset**: `Other` (또는 자동 감지된 그대로)
   - **Root Directory**: 비워 두기 (프로젝트 루트가 루트)
   - **Build Command**: 비워 두기
   - **Output Directory**: 비워 두기
   - **Install Command**: 비워 두기
5. **Deploy** 클릭

---

## 3. 배포 후 확인

- 배포가 끝나면 **Preview URL** (예: `https://ai-contents-xxx.vercel.app`)이 생성됩니다.
- 루트(`/`)로 접속하면 `vercel.json` 설정에 따라 `/apps/index.html`이 열립니다.
- 이후 푸시할 때마다 자동으로 재배포됩니다.

---

## 4. 참고

- **API 키**: OpenAI / Gemini 키는 브라우저에서만 사용합니다. Vercel에 환경 변수로 넣을 필요 없습니다.
- **커스텀 도메인**: Vercel 대시보드 → 프로젝트 → **Settings** → **Domains**에서 설정할 수 있습니다.
