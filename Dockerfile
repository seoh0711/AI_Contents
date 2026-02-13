# AI 콘텐츠 팩토리 - 정적 웹 앱 배포용
FROM python:3.11-slim

WORKDIR /app

# 정적 파일만 복사 (불필요한 파일 제외는 .dockerignore 사용)
COPY . .

# 8000 포트 노출
EXPOSE 8000

# 환경변수: Python이 버퍼링 없이 출력 (로그 즉시 확인)
ENV PYTHONUNBUFFERED=1

# 단순 HTTP 서버 실행 (로컬 run_apps_sequentially.py와 동일한 방식)
CMD ["python", "-m", "http.server", "8000", "--bind", "0.0.0.0"]
