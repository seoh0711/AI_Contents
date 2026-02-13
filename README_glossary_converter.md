# 용어집 변환 도구

JSON 또는 Markdown 형식의 용어집을 HTML 및 PDF로 변환하는 Python 스크립트입니다.

## 설치 방법

### 1. 필수 라이브러리 설치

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
python glossary_converter.py glossary.json

# Markdown 파일 변환
python glossary_converter.py glossary.md

# 출력 디렉토리 지정
python glossary_converter.py glossary.json -o ./output

# PDF 생성 없이 HTML만 생성
python glossary_converter.py glossary.json --no-pdf
```

### Python 코드에서 직접 사용

```python
from glossary_converter import process_glossary_file

# JSON 파일 변환
process_glossary_file('lec_data/glossary (3).json', output_dir='./output')

# Markdown 파일 변환
process_glossary_file('lec_data/glossary (3).md', output_dir='./output', generate_pdf=True)
```

## 지원 형식

### 입력 형식
- **JSON**: 용어 배열 형식
  ```json
  [
    {
      "term": "용어",
      "term_en": "English Term",
      "definition": "정의",
      "example": "예시 문장"
    }
  ]
  ```

- **Markdown**: 표준 마크다운 형식

### 출력 형식
- **HTML**: 웹 브라우저에서 열 수 있는 HTML 파일
- **PDF**: 인쇄 및 공유용 PDF 파일

## 출력 파일 예시

입력 파일: `glossary (3).json`
- 출력 파일: `glossary (3).html`
- 출력 파일: `glossary (3).pdf`

## 기능

- ✅ JSON 및 Markdown 형식 지원
- ✅ 깔끔한 HTML 스타일링
- ✅ PDF 변환 (WeasyPrint 사용)
- ✅ 인쇄 최적화 CSS
- ✅ 한글 폰트 지원
- ✅ 반응형 디자인

## 문제 해결

### WeasyPrint 설치 오류
시스템 의존성이 설치되지 않은 경우 발생합니다. 위의 "WeasyPrint 시스템 의존성" 섹션을 참고하세요.

### PDF 생성 실패
PDF 생성이 실패해도 HTML 파일은 정상적으로 생성됩니다. `--no-pdf` 옵션을 사용하여 HTML만 생성할 수 있습니다.

