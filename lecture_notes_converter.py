"""
강의 노트 변환 도구
JSON 또는 Markdown 형식의 강의 노트를 HTML 및 PDF로 변환합니다.
"""

import json
import os
import re
from pathlib import Path
from typing import List, Dict, Any, Optional
from datetime import datetime

try:
    import markdown
    from markdown.extensions import codehilite, tables, fenced_code
except ImportError:
    markdown = None
    print("경고: markdown 라이브러리가 설치되지 않았습니다. pip install markdown으로 설치해주세요.")

try:
    from weasyprint import HTML
except ImportError:
    HTML = None
    print("경고: weasyprint 라이브러리가 설치되지 않았습니다. pip install weasyprint으로 설치해주세요.")


def read_json_notes(file_path: str) -> List[Dict[str, Any]]:
    """
    JSON 형식의 강의 노트 파일을 읽어서 파싱합니다.
    
    Args:
        file_path: JSON 파일 경로
        
    Returns:
        강의 노트 목록 (리스트)
    """
    with open(file_path, 'r', encoding='utf-8') as f:
        data = json.load(f)
    return data if isinstance(data, list) else [data]


def read_markdown_notes(file_path: str) -> List[Dict[str, str]]:
    """
    Markdown 형식의 강의 노트 파일을 읽어서 섹션별로 분리합니다.
    
    Args:
        file_path: Markdown 파일 경로
        
    Returns:
        강의 노트 목록 (각 노트는 title과 content를 포함)
    """
    with open(file_path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # '---' 구분자로 섹션 분리
    sections = re.split(r'\n---\n', content)
    notes = []
    
    for section in sections:
        section = section.strip()
        if not section:
            continue
        
        # 첫 번째 헤더를 제목으로 추출
        lines = section.split('\n')
        title = "강의 노트"
        
        for line in lines:
            if line.startswith('# '):
                title = line[2:].strip()
                # Cache: 로 시작하는 경우 다음 헤더 찾기
                if title.startswith('Cache:'):
                    continue
                break
        
        notes.append({
            'title': title,
            'content': section
        })
    
    return notes


def convert_json_to_html(notes_data: List[Dict[str, Any]], title: str = "강의 노트 모음") -> str:
    """
    JSON 데이터를 HTML 형식으로 변환합니다.
    
    Args:
        notes_data: 강의 노트 데이터 리스트
        title: 문서 제목
        
    Returns:
        HTML 문자열
    """
    html_parts = [
        f"""<!DOCTYPE html>
<html lang="ko">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{title}</title>
    <style>
        * {{
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }}
        body {{
            font-family: 'Malgun Gothic', '맑은 고딕', 'Apple SD Gothic Neo', sans-serif;
            line-height: 1.6;
            color: #333;
            background: #f5f5f5;
            padding: 20px;
        }}
        .container {{
            max-width: 1000px;
            margin: 0 auto;
            background: white;
            padding: 50px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            border-radius: 8px;
        }}
        h1 {{
            color: #2c3e50;
            border-bottom: 3px solid #3498db;
            padding-bottom: 15px;
            margin-bottom: 40px;
            font-size: 2.2em;
        }}
        .note-item {{
            margin-bottom: 60px;
            page-break-inside: avoid;
        }}
        .note-item:not(:last-child) {{
            border-bottom: 2px dashed #ddd;
            padding-bottom: 40px;
        }}
        .note-header {{
            background: #ecf0f1;
            padding: 15px 20px;
            border-left: 5px solid #3498db;
            margin-bottom: 20px;
            border-radius: 4px;
        }}
        .note-header h2 {{
            color: #2c3e50;
            font-size: 1.5em;
            margin-bottom: 5px;
        }}
        .note-meta {{
            color: #7f8c8d;
            font-size: 0.9em;
        }}
        .note-content {{
            line-height: 1.8;
        }}
        .note-content h1, .note-content h2, .note-content h3 {{
            color: #2c3e50;
            margin-top: 20px;
            margin-bottom: 10px;
        }}
        .note-content ul, .note-content ol {{
            margin-left: 20px;
            margin-bottom: 15px;
        }}
        .note-content li {{
            margin-bottom: 8px;
        }}
        .note-content code {{
            background: #f4f4f4;
            padding: 2px 6px;
            border-radius: 3px;
            font-family: 'Courier New', monospace;
            font-size: 0.9em;
        }}
        .footer {{
            margin-top: 50px;
            padding-top: 20px;
            border-top: 1px solid #ddd;
            text-align: center;
            color: #7f8c8d;
            font-size: 0.9em;
        }}
        @media print {{
            body {{
                background: white;
                padding: 0;
            }}
            .container {{
                box-shadow: none;
                padding: 20px;
            }}
            .note-item {{
                page-break-after: auto;
            }}
        }}
    </style>
</head>
<body>
    <div class="container">
        <h1>{title}</h1>
"""
    ]
    
    for idx, note in enumerate(notes_data, 1):
        note_title = note.get('title', f'강의 노트 {idx}')
        html_content = note.get('html_content', '')
        created_at = note.get('created_at', '')
        
        # 날짜 포맷팅
        date_str = ''
        if created_at:
            try:
                dt = datetime.fromisoformat(created_at.replace('Z', '+00:00'))
                date_str = dt.strftime('%Y년 %m월 %d일')
            except:
                date_str = created_at
        
        html_parts.append('        <div class="note-item">\n')
        html_parts.append('            <div class="note-header">\n')
        html_parts.append(f'                <h2>{note_title}</h2>\n')
        if date_str:
            html_parts.append(f'                <div class="note-meta">작성일: {date_str}</div>\n')
        html_parts.append('            </div>\n')
        html_parts.append('            <div class="note-content">\n')
        html_parts.append(f'                {html_content}\n')
        html_parts.append('            </div>\n')
        html_parts.append('        </div>\n')
    
    html_parts.append(f"""        <div class="footer">
            <p>생성일: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}</p>
            <p>총 {len(notes_data)}개의 강의 노트</p>
        </div>
    </div>
</body>
</html>""")
    
    return ''.join(html_parts)


def convert_markdown_to_html(notes_data: List[Dict[str, str]], title: str = "강의 노트 모음") -> str:
    """
    Markdown 내용을 HTML로 변환합니다.
    
    Args:
        notes_data: 강의 노트 데이터 리스트 (title, content 포함)
        title: 문서 제목
        
    Returns:
        HTML 문자열
    """
    if markdown is None:
        raise ImportError("markdown 라이브러리가 필요합니다. pip install markdown으로 설치해주세요.")
    
    html_parts = [
        f"""<!DOCTYPE html>
<html lang="ko">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{title}</title>
    <style>
        * {{
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }}
        body {{
            font-family: 'Malgun Gothic', '맑은 고딕', 'Apple SD Gothic Neo', sans-serif;
            line-height: 1.8;
            color: #333;
            background: #f5f5f5;
            padding: 20px;
        }}
        .container {{
            max-width: 1000px;
            margin: 0 auto;
            background: white;
            padding: 50px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            border-radius: 8px;
        }}
        h1 {{
            color: #2c3e50;
            border-bottom: 3px solid #3498db;
            padding-bottom: 15px;
            margin-bottom: 40px;
            font-size: 2.2em;
        }}
        .note-item {{
            margin-bottom: 60px;
            page-break-inside: avoid;
        }}
        .note-item:not(:last-child) {{
            border-bottom: 2px dashed #ddd;
            padding-bottom: 40px;
        }}
        .note-header {{
            background: #ecf0f1;
            padding: 15px 20px;
            border-left: 5px solid #3498db;
            margin-bottom: 20px;
            border-radius: 4px;
        }}
        .note-header h2 {{
            color: #2c3e50;
            font-size: 1.5em;
        }}
        .note-content {{
            line-height: 1.8;
        }}
        .note-content h1, .note-content h2, .note-content h3 {{
            color: #2c3e50;
            margin-top: 20px;
            margin-bottom: 10px;
        }}
        .note-content ul, .note-content ol {{
            margin-left: 20px;
            margin-bottom: 15px;
        }}
        .note-content li {{
            margin-bottom: 8px;
        }}
        .note-content code {{
            background: #f4f4f4;
            padding: 2px 6px;
            border-radius: 3px;
            font-family: 'Courier New', monospace;
            font-size: 0.9em;
        }}
        .footer {{
            margin-top: 50px;
            padding-top: 20px;
            border-top: 1px solid #ddd;
            text-align: center;
            color: #7f8c8d;
            font-size: 0.9em;
        }}
        @media print {{
            body {{
                background: white;
                padding: 0;
            }}
            .container {{
                box-shadow: none;
                padding: 20px;
            }}
        }}
    </style>
</head>
<body>
    <div class="container">
        <h1>{title}</h1>
"""
    ]
    
    md_extensions = ['codehilite', 'tables', 'fenced_code']
    
    for idx, note in enumerate(notes_data, 1):
        note_title = note.get('title', f'강의 노트 {idx}')
        md_content = note.get('content', '')
        
        # 마크다운을 HTML로 변환
        html_body = markdown.markdown(md_content, extensions=md_extensions)
        
        html_parts.append('        <div class="note-item">\n')
        html_parts.append('            <div class="note-header">\n')
        html_parts.append(f'                <h2>{note_title}</h2>\n')
        html_parts.append('            </div>\n')
        html_parts.append('            <div class="note-content">\n')
        html_parts.append(f'                {html_body}\n')
        html_parts.append('            </div>\n')
        html_parts.append('        </div>\n')
    
    html_parts.append(f"""        <div class="footer">
            <p>생성일: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}</p>
            <p>총 {len(notes_data)}개의 강의 노트</p>
        </div>
    </div>
</body>
</html>""")
    
    return ''.join(html_parts)


def save_html(html_content: str, output_path: str) -> None:
    """
    HTML 내용을 파일로 저장합니다.
    
    Args:
        html_content: HTML 문자열
        output_path: 출력 파일 경로
    """
    with open(output_path, 'w', encoding='utf-8') as f:
        f.write(html_content)
    print(f"✓ HTML 파일이 생성되었습니다: {output_path}")


def convert_html_to_pdf(html_content: str, output_path: str) -> None:
    """
    HTML 내용을 PDF로 변환합니다.
    
    Args:
        html_content: HTML 문자열
        output_path: 출력 PDF 파일 경로
    """
    if HTML is None:
        raise ImportError("weasyprint 라이브러리가 필요합니다. pip install weasyprint으로 설치해주세요.")
    
    # Windows에서 Fontconfig 경고 줄이기
    if os.name == 'nt':  # Windows
        if 'FONTCONFIG_FILE' not in os.environ:
            os.environ['FONTCONFIG_FILE'] = ''
        if 'FONTCONFIG_PATH' not in os.environ:
            os.environ['FONTCONFIG_PATH'] = ''
    
    try:
        # HTML 문서 생성 (base_url은 선택적)
        try:
            html_doc = HTML(string=html_content, base_url=str(Path.cwd()))
        except TypeError:
            # base_url 파라미터를 지원하지 않는 버전
            html_doc = HTML(string=html_content)
        
        # PDF 생성: 파일 경로를 문자열로 전달
        html_doc.write_pdf(output_path)
        
        print(f"✓ PDF 파일이 생성되었습니다: {output_path}")
    except (TypeError, AttributeError) as e:
        # 일부 WeasyPrint 버전에서는 파일 객체를 사용해야 할 수 있음
        try:
            try:
                html_doc = HTML(string=html_content, base_url=str(Path.cwd()))
            except TypeError:
                html_doc = HTML(string=html_content)
            
            with open(output_path, 'wb') as f:
                html_doc.write_pdf(f)
            print(f"✓ PDF 파일이 생성되었습니다: {output_path}")
        except Exception as e2:
            raise Exception(f"PDF 생성 실패 (대안 방법도 실패): {e2}")
    except Exception as e:
        raise Exception(f"PDF 생성 실패: {e}")


def process_notes_file(input_path: str, output_dir: Optional[str] = None, 
                      generate_pdf: bool = True) -> None:
    """
    강의 노트 파일을 읽어서 HTML과 PDF로 변환합니다.
    
    Args:
        input_path: 입력 파일 경로 (JSON 또는 Markdown)
        output_dir: 출력 디렉토리 (None이면 입력 파일과 같은 디렉토리)
        generate_pdf: PDF 생성 여부
    """
    input_path = Path(input_path)
    
    if not input_path.exists():
        raise FileNotFoundError(f"파일을 찾을 수 없습니다: {input_path}")
    
    # 출력 디렉토리 설정
    if output_dir is None:
        output_dir = input_path.parent
    else:
        output_dir = Path(output_dir)
        output_dir.mkdir(parents=True, exist_ok=True)
    
    # 파일 확장자에 따라 처리
    file_ext = input_path.suffix.lower()
    base_name = input_path.stem
    
    if file_ext == '.json':
        # JSON 파일 처리
        notes_data = read_json_notes(str(input_path))
        html_content = convert_json_to_html(notes_data)
        print(f"✓ JSON 파일을 읽었습니다: {len(notes_data)}개의 강의 노트")
        
    elif file_ext in ['.md', '.markdown']:
        # Markdown 파일 처리
        notes_data = read_markdown_notes(str(input_path))
        html_content = convert_markdown_to_html(notes_data)
        print(f"✓ Markdown 파일을 읽었습니다: {len(notes_data)}개의 강의 노트")
        
    else:
        raise ValueError(f"지원하지 않는 파일 형식입니다: {file_ext}")
    
    # HTML 저장
    html_path = output_dir / f"{base_name}.html"
    save_html(html_content, str(html_path))
    
    # PDF 생성 (옵션)
    if generate_pdf:
        try:
            pdf_path = output_dir / f"{base_name}.pdf"
            convert_html_to_pdf(html_content, str(pdf_path))
        except ImportError as e:
            print(f"⚠ PDF 생성 실패: {e}")
        except Exception as e:
            print(f"⚠ PDF 생성 중 오류 발생: {e}")


def main():
    """메인 함수: 명령줄 인터페이스"""
    import argparse
    
    parser = argparse.ArgumentParser(
        description='강의 노트 파일을 HTML 및 PDF로 변환합니다.',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
사용 예시:
  python lecture_notes_converter.py lecture_notes.json
  python lecture_notes_converter.py lecture_notes.md --output ./output
  python lecture_notes_converter.py lecture_notes.json --no-pdf
        """
    )
    
    parser.add_argument('input_file', type=str, help='입력 파일 경로 (JSON 또는 Markdown)')
    parser.add_argument('-o', '--output', type=str, default=None, 
                       help='출력 디렉토리 (기본값: 입력 파일과 같은 디렉토리)')
    parser.add_argument('--no-pdf', action='store_true', 
                       help='PDF 생성을 건너뜁니다 (HTML만 생성)')
    
    args = parser.parse_args()
    
    try:
        process_notes_file(
            input_path=args.input_file,
            output_dir=args.output,
            generate_pdf=not args.no_pdf
        )
        print("\n✅ 변환 완료!")
    except Exception as e:
        print(f"\n❌ 오류 발생: {e}")
        return 1
    
    return 0


if __name__ == '__main__':
    exit(main())

