# HTML 애플리케이션 순차 실행 도구

지정된 HTML 애플리케이션들을 순차적으로 웹 서버에서 실행하고 브라우저로 여는 Python 스크립트입니다.

## 주요 기능

- ✅ 로컬 웹 서버 자동 시작
- ✅ HTML 애플리케이션을 브라우저에서 순차적으로 열기
- ✅ 대화형 모드 (작업 완료 확인 후 다음 진행)
- ✅ 자동 진행 모드 (지정된 시간 간격으로 자동 진행)
- ✅ 특정 애플리케이션만 선택 실행 가능
- ✅ 포트 번호 사용자 지정 가능

## 사용 방법

### 기본 사용법 (대화형 모드)

```bash
python run_apps_sequentially.py
```

기본적으로 다음 애플리케이션들이 순차적으로 실행됩니다:
1. `07_note_template.html` - 학습자용 필기 노트 자동 생성
2. `08_quiz_generator.html` - 강의 기반 자동 퀴즈 생성
3. `09_glossary_generator.html` - 강의 전문 용어 사전 생성
4. `06_faq_generator.html` - 강의 기반 FAQ 추출 도구
5. `19_ebook_generator.html` - 강의→전자책 워크플로 생성기
6. `21_workbook_generator.html` - 실습형 워크북 자동 생성

각 애플리케이션이 브라우저에서 열리면, 작업을 완료한 후:
- **Enter**: 다음 애플리케이션으로 진행
- **'q'**: 프로그램 종료
- **'s'**: 현재 애플리케이션 건너뛰기

### 자동 진행 모드

```bash
# 5초 간격으로 자동 진행
python run_apps_sequentially.py --auto --delay 5
```

### 특정 애플리케이션만 실행

```bash
# 필요한 애플리케이션만 선택하여 실행
python run_apps_sequentially.py --apps 07_note_template.html 08_quiz_generator.html
```

### 다른 포트 사용

```bash
# 포트 8080에서 실행
python run_apps_sequentially.py --port 8080
```

## 명령줄 옵션

```
--apps APP [APP ...]   실행할 HTML 파일명 (여러 개 지정 가능)
--port PORT            웹 서버 포트 번호 (기본값: 8000)
--delay DELAY          자동 진행 모드에서 대기 시간(초) (기본값: 2)
--auto                 자동 진행 모드 활성화 (대화형 프롬프트 없음)
-h, --help            도움말 표시
```

## 사용 예시

### 예시 1: 기본 실행
```bash
python run_apps_sequentially.py
```
- 기본 애플리케이션 목록 실행
- 각 애플리케이션 완료 후 Enter로 다음 진행
- 포트 8000 사용

### 예시 2: 자동 진행 (10초 간격)
```bash
python run_apps_sequentially.py --auto --delay 10
```
- 10초마다 자동으로 다음 애플리케이션으로 이동
- 사용자 입력 없이 자동 진행

### 예시 3: 특정 도구만 실행
```bash
python run_apps_sequentially.py --apps 08_quiz_generator.html 09_glossary_generator.html
```
- 퀴즈 생성기와 용어집 생성기만 실행

### 예시 4: 포트 충돌 시
```bash
python run_apps_sequentially.py --port 9000
```
- 포트 8000이 사용 중일 때 포트 9000 사용

## 주의사항

1. **포트 사용 중 오류**: 포트가 이미 사용 중이면 다른 포트를 지정하거나 기존 서버를 종료하세요.
2. **파일 경로**: 스크립트는 `apps/` 디렉토리 내의 HTML 파일을 찾습니다.
3. **서버 종료**: Ctrl+C를 누르면 서버가 종료됩니다.
4. **브라우저**: 기본 시스템 브라우저가 자동으로 열립니다.

## 실행 흐름

1. 웹 서버 시작 (`http://localhost:8000`)
2. 첫 번째 애플리케이션을 브라우저에서 열기
3. 사용자 작업 완료 대기 (또는 자동 진행)
4. 다음 애플리케이션으로 이동
5. 모든 애플리케이션 완료 후 결과 요약 표시
6. 서버 유지 (Ctrl+C로 종료)

## 결과 예시

```
🚀 HTML 애플리케이션 순차 실행 도구
📂 작업 디렉토리: C:\Users\user\Documents\AI_Contents
🔢 실행할 애플리케이션 수: 6

🌐 웹 서버가 시작되었습니다: http://localhost:8000

============================================================
📋 실행 예정 애플리케이션 목록:
  1. 07_note_template.html
  2. 08_quiz_generator.html
  3. 09_glossary_generator.html
  4. 06_faq_generator.html
  5. 19_ebook_generator.html
  6. 21_workbook_generator.html
============================================================

============================================================
📱 [1/6] 07_note_template.html 실행 중...
🌐 URL: http://localhost:8000/apps/07_note_template.html
============================================================

✅ '07_note_template.html' 작업을 완료하셨나요? (Enter: 다음, 'q': 종료, 's': 건너뛰기):
```

## 문제 해결

### 포트가 이미 사용 중인 경우
```bash
# 다른 포트 사용
python run_apps_sequentially.py --port 9000
```

### 파일을 찾을 수 없는 경우
- `apps/` 디렉토리에 HTML 파일이 있는지 확인
- 파일명이 정확한지 확인

### 브라우저가 열리지 않는 경우
- 시스템의 기본 브라우저 설정 확인
- URL을 직접 복사하여 브라우저에서 열기

