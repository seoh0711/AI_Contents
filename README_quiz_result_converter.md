# 퀴즈 결과 변환 도구

JSON 또는 Markdown 형식의 퀴즈 결과를 HTML 및 PDF로 변환하는 Python 스크립트입니다.

## 설치 방법

### 1. 필수 라이브러리 설치

```bash
pip install markdown weasyprint
```

또는 기존 requirements 파일 사용:

```bash
pip install -r requirements_glossary.txt
```

### 2. WeasyPrint 시스템 의존성 (PDF 생성용)

**Windows:**
```bash
pip install weasyprint
```

**macOS:**
```bash
brew install cairo pango gdk-pixbuf libffi
pip install weasyprint
```

**Linux (Ubuntu/Debian):**
```bash
sudo apt-get install python3-cffi python3-brotli libpango-1.0-0 libpangoft2-1.0-0
pip install weasyprint
```

## 사용 방법

### 기본 사용법

```bash
# JSON 파일 변환
python quiz_result_converter.py "lec_data/quiz_result_1767332495468.json"

# Markdown 파일 변환
python quiz_result_converter.py "lec_data/quiz_result_1767332494613.md"

# 출력 디렉토리 지정
python quiz_result_converter.py quiz_result.json -o ./output

# PDF 생성 없이 HTML만 생성
python quiz_result_converter.py quiz_result.json --no-pdf
```

### Python 코드에서 직접 사용

```python
from quiz_result_converter import process_quiz_file

# JSON 파일 변환
process_quiz_file('lec_data/quiz_result_1767332495468.json', output_dir='./output')

# Markdown 파일 변환
process_quiz_file('lec_data/quiz_result_1767332494613.md', output_dir='./output', generate_pdf=True)
```

## 지원 형식

### 입력 형식

#### JSON 형식
```json
[
  {
    "sourceName": "Cache: ...",
    "quizzes": [
      {
        "id": 1,
        "level": "초급",
        "question": "질문 내용",
        "options": ["선택지1", "선택지2", "선택지3", "선택지4"],
        "correctIndex": 1,
        "explanation": "해설 내용"
      }
    ]
  }
]
```

#### Markdown 형식
- 여러 캐시별로 퀴즈가 구분됨
- 각 퀴즈는 `### Q1. 질문 [난이도]` 형식으로 시작
- 선택지는 `- [x]` (정답) 또는 `- [ ]` (오답) 형식
- 정답과 해설은 `> **정답:**`, `> **해설:**` 형식

### 출력 형식
- **HTML**: 웹 브라우저에서 열 수 있는 HTML 파일
- **PDF**: 인쇄 및 공유용 PDF 파일

## 출력 파일 예시

입력 파일: `quiz_result_1767332495468.json`
- 출력 파일: `quiz_result_1767332495468.html`
- 출력 파일: `quiz_result_1767332495468.pdf`

## 기능

- ✅ JSON 및 Markdown 형식 지원
- ✅ 여러 소스별 퀴즈 그룹 통합
- ✅ 정답/오답 시각적 구분 (색상)
- ✅ 난이도 레벨 표시
- ✅ 깔끔한 HTML 스타일링
- ✅ PDF 변환 (WeasyPrint 사용)
- ✅ 인쇄 최적화 CSS
- ✅ 한글 폰트 지원
- ✅ 페이지 나누기 최적화

## HTML 출력 특징

- **정답 표시**: 정답 선택지는 초록색 배경으로 강조
- **오답 표시**: 오답 선택지는 빨간색 배경으로 표시
- **난이도 배지**: 각 퀴즈에 난이도(초급/중급/고급) 배지 표시
- **해설 박스**: 각 퀴즈 하단에 해설이 파란색 박스로 표시
- **소스별 그룹화**: 캐시별로 퀴즈가 그룹화되어 표시

## 문제 해결

### WeasyPrint 설치 오류
시스템 의존성이 설치되지 않은 경우 발생합니다. 위의 "WeasyPrint 시스템 의존성" 섹션을 참고하세요.

### PDF 생성 실패
PDF 생성이 실패해도 HTML 파일은 정상적으로 생성됩니다. `--no-pdf` 옵션을 사용하여 HTML만 생성할 수 있습니다.

### Fontconfig 경고 (Windows)
Windows에서 Fontconfig 관련 경고가 나타날 수 있지만, PDF 생성에는 영향을 주지 않습니다.

### Markdown 파싱 오류
Markdown 파일의 형식이 예상과 다를 경우 파싱이 실패할 수 있습니다. JSON 형식 사용을 권장합니다.

