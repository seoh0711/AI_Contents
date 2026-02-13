"""
퀴즈 결과 변환 도구
JSON 또는 Markdown 형식의 퀴즈 결과를 HTML 및 PDF로 변환합니다.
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


def read_json_quiz(file_path: str) -> List[Dict[str, Any]]:
    """
    JSON 형식의 퀴즈 결과 파일을 읽어서 파싱합니다.
    
    Args:
        file_path: JSON 파일 경로
        
    Returns:
        퀴즈 그룹 목록 (리스트)
    """
    with open(file_path, 'r', encoding='utf-8') as f:
        data = json.load(f)
    return data if isinstance(data, list) else [data]


def read_markdown_quiz(file_path: str) -> List[Dict[str, Any]]:
    """
    Markdown 형식의 퀴즈 결과 파일을 읽어서 파싱합니다.
    
    Args:
        file_path: Markdown 파일 경로
        
    Returns:
        퀴즈 그룹 목록 (각 그룹은 sourceName과 quizzes를 포함)
    """
    with open(file_path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # '## 📄 Cache:' 패턴으로 그룹 분리
    sections = re.split(r'## 📄 Cache:', content)
    quiz_groups = []
    
    for section in sections:
        section = section.strip()
        if not section:
            continue
        
        # 첫 줄에서 캐시 이름 추출
        lines = section.split('\n')
        cache_name = lines[0].strip() if lines else "Unknown"
        
        # 퀴즈 추출 (### Q로 시작하는 질문들)
        quizzes = []
        current_quiz = None
        
        for line in lines:
            # 질문 시작
            if line.startswith('### Q'):
                if current_quiz:
                    quizzes.append(current_quiz)
                
                # Q1. 질문 내용 [난이도] 형식 파싱
                match = re.match(r'### Q(\d+)\.\s*(.+?)\s*\[(.+?)\]', line)
                if match:
                    q_id, question, level = match.groups()
                    current_quiz = {
                        'id': int(q_id),
                        'level': level,
                        'question': question,
                        'options': [],
                        'correctIndex': -1,
                        'explanation': ''
                    }
                else:
                    # 형식이 다른 경우
                    match = re.match(r'### Q(\d+)\.\s*(.+?)$', line)
                    if match:
                        q_id, question = match.groups()
                        current_quiz = {
                            'id': int(q_id),
                            'level': '중급',
                            'question': question,
                            'options': [],
                            'correctIndex': -1,
                            'explanation': ''
                        }
            
            # 선택지 (- [x] 또는 - [ ])
            elif current_quiz and line.strip().startswith('- ['):
                option_match = re.match(r'-\s*\[([ x])\]\s*(.+)', line)
                if option_match:
                    is_correct, option_text = option_match.groups()
                    current_quiz['options'].append(option_text)
                    if is_correct == 'x':
                        current_quiz['correctIndex'] = len(current_quiz['options']) - 1
            
            # 정답/해설 블록
            elif current_quiz and line.strip().startswith('> **정답:**'):
                answer_match = re.search(r'> \*\*정답:\*\*\s*(.+)', line)
                if answer_match:
                    # 정답 텍스트는 이미 correctIndex로 처리됨
                    pass
            
            elif current_quiz and line.strip().startswith('> **해설:**'):
                explanation_match = re.search(r'> \*\*해설:\*\*\s*(.+)', line)
                if explanation_match:
                    current_quiz['explanation'] = explanation_match.group(1)
            
            elif current_quiz and line.strip().startswith('>') and '정답' not in line and '해설' not in line:
                # 해설이 여러 줄일 수 있음
                if current_quiz['explanation']:
                    current_quiz['explanation'] += ' ' + line.strip().lstrip('>').strip()
        
        if current_quiz:
            quizzes.append(current_quiz)
        
        if quizzes:
            quiz_groups.append({
                'sourceName': f"Cache: {cache_name}",
                'quizzes': quizzes
            })
    
    return quiz_groups


def convert_json_to_html(quiz_data: List[Dict[str, Any]], title: str = "강의 기반 자동 퀴즈") -> str:
    """
    JSON 데이터를 HTML 형식으로 변환합니다.
    
    Args:
        quiz_data: 퀴즈 그룹 데이터 리스트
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
        .quiz-group {{
            margin-bottom: 60px;
            page-break-inside: avoid;
        }}
        .quiz-group:not(:last-child) {{
            border-bottom: 2px dashed #ddd;
            padding-bottom: 40px;
        }}
        .group-header {{
            background: #ecf0f1;
            padding: 15px 20px;
            border-left: 5px solid #3498db;
            margin-bottom: 30px;
            border-radius: 4px;
        }}
        .group-header h2 {{
            color: #2c3e50;
            font-size: 1.5em;
            margin-bottom: 5px;
        }}
        .quiz-item {{
            margin-bottom: 40px;
            padding: 25px;
            background: #fafafa;
            border-left: 4px solid #3498db;
            border-radius: 4px;
        }}
        .quiz-header {{
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 15px;
        }}
        .quiz-question {{
            font-size: 1.2em;
            font-weight: bold;
            color: #2c3e50;
            margin-bottom: 15px;
        }}
        .quiz-level {{
            background: #3498db;
            color: white;
            padding: 4px 12px;
            border-radius: 12px;
            font-size: 0.85em;
            font-weight: normal;
        }}
        .quiz-options {{
            margin: 15px 0;
        }}
        .option-item {{
            padding: 10px 15px;
            margin: 8px 0;
            background: white;
            border: 2px solid #e5e7eb;
            border-radius: 4px;
            transition: all 0.2s;
        }}
        .option-item.correct {{
            background: #d1fae5;
            border-color: #10b981;
            font-weight: bold;
        }}
        .option-item.incorrect {{
            background: #fee2e2;
            border-color: #ef4444;
        }}
        .option-label {{
            display: inline-block;
            width: 25px;
            height: 25px;
            background: #e5e7eb;
            border-radius: 50%;
            text-align: center;
            line-height: 25px;
            margin-right: 10px;
            font-weight: bold;
            color: #6b7280;
        }}
        .option-item.correct .option-label {{
            background: #10b981;
            color: white;
        }}
        .quiz-explanation {{
            margin-top: 20px;
            padding: 15px;
            background: #f0f9ff;
            border-left: 4px solid #3b82f6;
            border-radius: 4px;
        }}
        .explanation-title {{
            font-weight: bold;
            color: #1e40af;
            margin-bottom: 8px;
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
            .quiz-item {{
                page-break-inside: avoid;
            }}
        }}
    </style>
</head>
<body>
    <div class="container">
        <h1>{title}</h1>
"""
    ]
    
    total_quizzes = 0
    for group in quiz_data:
        source_name = group.get('sourceName', 'Unknown Source')
        quizzes = group.get('quizzes', [])
        total_quizzes += len(quizzes)
        
        html_parts.append('        <div class="quiz-group">\n')
        html_parts.append('            <div class="group-header">\n')
        html_parts.append(f'                <h2>{source_name}</h2>\n')
        html_parts.append(f'                <div style="color: #7f8c8d; font-size: 0.9em;">총 {len(quizzes)}개의 퀴즈</div>\n')
        html_parts.append('            </div>\n')
        
        for quiz in quizzes:
            q_id = quiz.get('id', 0)
            level = quiz.get('level', '중급')
            question = quiz.get('question', '')
            options = quiz.get('options', [])
            correct_index = quiz.get('correctIndex', -1)
            explanation = quiz.get('explanation', '')
            
            html_parts.append('            <div class="quiz-item">\n')
            html_parts.append('                <div class="quiz-header">\n')
            html_parts.append(f'                    <div class="quiz-question">Q{q_id}. {question}</div>\n')
            html_parts.append(f'                    <span class="quiz-level">{level}</span>\n')
            html_parts.append('                </div>\n')
            
            html_parts.append('                <div class="quiz-options">\n')
            for idx, option in enumerate(options):
                is_correct = idx == correct_index
                option_class = 'correct' if is_correct else 'incorrect'
                option_label = chr(65 + idx)  # A, B, C, D
                
                html_parts.append(f'                    <div class="option-item {option_class}">\n')
                html_parts.append(f'                        <span class="option-label">{option_label}</span>\n')
                html_parts.append(f'                        {option}\n')
                html_parts.append('                    </div>\n')
            html_parts.append('                </div>\n')
            
            if explanation:
                html_parts.append('                <div class="quiz-explanation">\n')
                html_parts.append('                    <div class="explanation-title">💡 해설:</div>\n')
                html_parts.append(f'                    <div>{explanation}</div>\n')
                html_parts.append('                </div>\n')
            
            html_parts.append('            </div>\n')
        
        html_parts.append('        </div>\n')
    
    html_parts.append(f"""        <div class="footer">
            <p>생성일: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}</p>
            <p>총 {len(quiz_data)}개의 그룹, {total_quizzes}개의 퀴즈</p>
        </div>
    </div>
</body>
</html>""")
    
    return ''.join(html_parts)


def convert_markdown_to_html(quiz_data: List[Dict[str, Any]], title: str = "강의 기반 자동 퀴즈") -> str:
    """
    Markdown 형식의 퀴즈 데이터를 HTML로 변환합니다.
    
    Args:
        quiz_data: 퀴즈 그룹 데이터 리스트
        title: 문서 제목
        
    Returns:
        HTML 문자열
    """
    # JSON과 동일한 HTML 변환 로직 사용
    return convert_json_to_html(quiz_data, title)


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


def process_quiz_file(input_path: str, output_dir: Optional[str] = None, 
                     generate_pdf: bool = True) -> None:
    """
    퀴즈 결과 파일을 읽어서 HTML과 PDF로 변환합니다.
    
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
        quiz_data = read_json_quiz(str(input_path))
        html_content = convert_json_to_html(quiz_data)
        total_quizzes = sum(len(g.get('quizzes', [])) for g in quiz_data)
        print(f"✓ JSON 파일을 읽었습니다: {len(quiz_data)}개의 그룹, {total_quizzes}개의 퀴즈")
        
    elif file_ext in ['.md', '.markdown']:
        # Markdown 파일 처리
        quiz_data = read_markdown_quiz(str(input_path))
        html_content = convert_json_to_html(quiz_data)  # 동일한 변환 함수 사용
        total_quizzes = sum(len(g.get('quizzes', [])) for g in quiz_data)
        print(f"✓ Markdown 파일을 읽었습니다: {len(quiz_data)}개의 그룹, {total_quizzes}개의 퀴즈")
        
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
        description='퀴즈 결과 파일을 HTML 및 PDF로 변환합니다.',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
사용 예시:
  python quiz_result_converter.py quiz_result.json
  python quiz_result_converter.py quiz_result.md --output ./output
  python quiz_result_converter.py quiz_result.json --no-pdf
        """
    )
    
    parser.add_argument('input_file', type=str, help='입력 파일 경로 (JSON 또는 Markdown)')
    parser.add_argument('-o', '--output', type=str, default=None, 
                       help='출력 디렉토리 (기본값: 입력 파일과 같은 디렉토리)')
    parser.add_argument('--no-pdf', action='store_true', 
                       help='PDF 생성을 건너뜁니다 (HTML만 생성)')
    
    args = parser.parse_args()
    
    try:
        process_quiz_file(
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

