# 강의 노트 변환 도구

JSON 또는 Markdown 형식의 강의 노트를 HTML 및 PDF로 변환하는 Python 스크립트입니다.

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
python lecture_notes_converter.py "lec_data/lecture_notes_2026-01-02.json"

# Markdown 파일 변환
python lecture_notes_converter.py "lec_data/lecture_notes_2026-01-02.md"

# 출력 디렉토리 지정
python lecture_notes_converter.py lecture_notes.json -o ./output

# PDF 생성 없이 HTML만 생성
python lecture_notes_converter.py lecture_notes.json --no-pdf
```

### Python 코드에서 직접 사용

```python
from lecture_notes_converter import process_notes_file

# JSON 파일 변환
process_notes_file('lec_data/lecture_notes_2026-01-02.json', output_dir='./output')

# Markdown 파일 변환
process_notes_file('lec_data/lecture_notes_2026-01-02.md', output_dir='./output', generate_pdf=True)
```

## 지원 형식

### 입력 형식

#### JSON 형식
```json
[
  {
    "title": "강의 노트 제목",
    "html_content": "<div>...</div>",
    "created_at": "2026-01-02T05:35:51.096Z"
  }
]
```

#### Markdown 형식
- 여러 강의 노트가 `---` 구분자로 분리됨
- 각 섹션은 `# 제목` 형식으로 시작

### 출력 형식
- **HTML**: 웹 브라우저에서 열 수 있는 HTML 파일
- **PDF**: 인쇄 및 공유용 PDF 파일

## 출력 파일 예시

입력 파일: `lecture_notes_2026-01-02.json`
- 출력 파일: `lecture_notes_2026-01-02.html`
- 출력 파일: `lecture_notes_2026-01-02.pdf`

## 기능

- ✅ JSON 및 Markdown 형식 지원
- ✅ 여러 강의 노트를 하나의 문서로 통합
- ✅ 깔끔한 HTML 스타일링
- ✅ PDF 변환 (WeasyPrint 사용)
- ✅ 인쇄 최적화 CSS
- ✅ 한글 폰트 지원
- ✅ 페이지 나누기 최적화

## JSON 파일 구조

JSON 파일은 강의 노트 배열을 포함해야 합니다:

```json
[
  {
    "title": "강의 노트 제목",
    "html_content": "HTML 콘텐츠 (이미 스타일이 포함된 경우)",
    "created_at": "ISO 8601 형식의 날짜"
  }
]
```

## Markdown 파일 구조

Markdown 파일은 여러 강의 노트가 `---` 구분자로 분리되어 있습니다:

```markdown
# 첫 번째 강의 노트 제목

강의 노트 내용...

---

# 두 번째 강의 노트 제목

강의 노트 내용...
```

## 문제 해결

### WeasyPrint 설치 오류
시스템 의존성이 설치되지 않은 경우 발생합니다. 위의 "WeasyPrint 시스템 의존성" 섹션을 참고하세요.

### PDF 생성 실패
PDF 생성이 실패해도 HTML 파일은 정상적으로 생성됩니다. `--no-pdf` 옵션을 사용하여 HTML만 생성할 수 있습니다.

### Fontconfig 경고 (Windows)
Windows에서 Fontconfig 관련 경고가 나타날 수 있지만, PDF 생성에는 영향을 주지 않습니다.

