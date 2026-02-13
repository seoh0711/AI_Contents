"""
HTML 애플리케이션 순차 실행 도구
지정된 HTML 애플리케이션들을 순차적으로 웹 서버에서 실행하고 브라우저로 엽니다.
"""

import http.server
import socketserver
import webbrowser
import threading
import time
import sys
import os
from pathlib import Path
from typing import List
import argparse


class AppsRunner:
    """HTML 애플리케이션 순차 실행 클래스"""
    
    def __init__(self, port: int = 8000, delay: int = 2, auto_next: bool = False, 
                 model: str = None, cashdata: str = None):
        """
        Args:
            port: 웹 서버 포트 번호
            delay: 각 애플리케이션 간 대기 시간 (초)
            auto_next: 자동으로 다음 애플리케이션으로 진행할지 여부
            model: 사용할 AI 모델 ID (예: 'gemini-3-flash-preview')
            cashdata: 캐시 서버에 저장할 데이터 링크
        """
        self.port = port
        self.delay = delay
        self.auto_next = auto_next
        self.model = model
        self.cashdata = cashdata
        self.base_dir = Path(__file__).parent
        self.apps_dir = self.base_dir / 'apps'
        self.server = None
        self.server_thread = None
        
    def start_server(self):
        """웹 서버 시작"""
        os.chdir(self.base_dir)  # 작업 디렉토리를 프로젝트 루트로 변경
        
        Handler = http.server.SimpleHTTPRequestHandler
        
        # CORS 헤더 추가 (필요한 경우)
        class CustomHandler(Handler):
            def end_headers(self):
                self.send_header('Access-Control-Allow-Origin', '*')
                self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
                self.send_header('Access-Control-Allow-Headers', 'Content-Type')
                super().end_headers()
        
        try:
            self.server = socketserver.TCPServer(("", self.port), CustomHandler)
            self.server.allow_reuse_address = True
            
            def serve_forever():
                print(f"🌐 웹 서버가 시작되었습니다: http://localhost:{self.port}")
                self.server.serve_forever()
            
            self.server_thread = threading.Thread(target=serve_forever, daemon=True)
            self.server_thread.start()
            
            # 서버 시작 확인
            time.sleep(0.5)
            return True
            
        except OSError as e:
            print(f"❌ 서버 시작 실패 (포트 {self.port} 사용 중): {e}")
            print(f"💡 다른 포트를 사용하거나 기존 서버를 종료해주세요.")
            return False
    
    def open_app(self, app_file: str, index: int, total: int):
        """
        애플리케이션을 브라우저에서 엽니다.
        
        Args:
            app_file: HTML 파일명 (예: '07_note_template.html')
            index: 현재 인덱스 (0부터 시작)
            total: 전체 개수
        """
        app_path = self.apps_dir / app_file
        
        if not app_path.exists():
            print(f"⚠️  파일을 찾을 수 없습니다: {app_path}")
            return False
        
        url = f"http://localhost:{self.port}/apps/{app_file}"
        
        # 쿼리 파라미터 추가
        query_params = []
        if self.model:
            query_params.append(f"model={self.model}")
        if self.cashdata:
            query_params.append(f"cashdata={self.cashdata}")
        
        if query_params:
            url += "?" + "&".join(query_params)
        
        print(f"\n{'='*60}")
        print(f"📱 [{index + 1}/{total}] {app_file} 실행 중...")
        print(f"🌐 URL: {url}")
        if self.model:
            print(f"🤖 모델: {self.model}")
        if self.cashdata:
            print(f"💾 캐시 데이터: {self.cashdata}")
        print(f"{'='*60}")
        
        # 브라우저에서 열기
        webbrowser.open(url)
        
        return True
    
    def wait_for_user(self, app_file: str):
        """사용자가 작업 완료를 확인할 때까지 대기"""
        if self.auto_next:
            print(f"⏱️  {self.delay}초 후 자동으로 다음 애플리케이션으로 이동합니다...")
            time.sleep(self.delay)
        else:
            response = input(f"\n✅ '{app_file}' 작업을 완료하셨나요? (Enter: 다음, 'q': 종료, 's': 건너뛰기): ").strip().lower()
            
            if response == 'q':
                print("\n👋 프로그램을 종료합니다.")
                return False
            elif response == 's':
                print(f"⏭️  '{app_file}' 건너뜀")
                return 'skip'
            
            return True
    
    def run_apps(self, app_files: List[str]):
        """
        애플리케이션 목록을 순차적으로 실행합니다.
        
        Args:
            app_files: 실행할 HTML 파일명 리스트
        """
        print("🚀 HTML 애플리케이션 순차 실행 도구")
        print(f"📂 작업 디렉토리: {self.base_dir}")
        print(f"🔢 실행할 애플리케이션 수: {len(app_files)}")
        
        # 서버 시작
        if not self.start_server():
            return
        
        print("\n" + "="*60)
        print("📋 실행 예정 애플리케이션 목록:")
        for i, app in enumerate(app_files, 1):
            print(f"  {i}. {app}")
        print("="*60)
        
        if not self.auto_next:
            input("\n⏸️  Enter 키를 눌러 시작하세요...")
        
        # 각 애플리케이션 순차 실행
        completed = []
        skipped = []
        
        for index, app_file in enumerate(app_files):
            if not self.open_app(app_file, index, len(app_files)):
                skipped.append(app_file)
                continue
            
            result = self.wait_for_user(app_file)
            
            if result is False:  # 사용자가 'q' 입력
                break
            elif result == 'skip':  # 사용자가 's' 입력
                skipped.append(app_file)
            else:
                completed.append(app_file)
        
        # 결과 요약
        print("\n" + "="*60)
        print("📊 실행 결과 요약")
        print("="*60)
        print(f"✅ 완료: {len(completed)}개")
        if completed:
            for app in completed:
                print(f"   - {app}")
        
        if skipped:
            print(f"\n⏭️  건너뜀: {len(skipped)}개")
            for app in skipped:
                print(f"   - {app}")
        
        print(f"\n🌐 웹 서버는 계속 실행 중입니다: http://localhost:{self.port}")
        print("💡 서버를 종료하려면 Ctrl+C를 누르세요.")
        print("="*60)
        
        # 서버 유지 (Ctrl+C까지 대기)
        try:
            while True:
                time.sleep(1)
        except KeyboardInterrupt:
            print("\n\n👋 서버를 종료합니다. 안녕히 가세요!")
            if self.server:
                self.server.shutdown()
                self.server.server_close()


def main():
    """메인 함수: 명령줄 인터페이스"""
    parser = argparse.ArgumentParser(
        description='HTML 애플리케이션을 순차적으로 실행합니다.',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
사용 예시:
  # 기본 실행 (대화형)
  python run_apps_sequentially.py

  # 자동 진행 (지연 시간: 5초)
  python run_apps_sequentially.py --auto --delay 5

  # 특정 애플리케이션만 실행
  python run_apps_sequentially.py --apps 07_note_template.html 08_quiz_generator.html

  # 다른 포트 사용
  python run_apps_sequentially.py --port 8080

  # 모델 지정 (Gemini 3 Flash Preview)
  python run_apps_sequentially.py --model gemini-3-flash-preview

  # 캐시 데이터 링크 지정
  python run_apps_sequentially.py --cashdata "https://example.com/data"

  # 모델과 캐시 데이터 함께 사용
  python run_apps_sequentially.py --model gemini-3-flash-preview --cashdata "https://example.com/data"
        """
    )
    
    parser.add_argument(
        '--apps',
        nargs='+',
        default=None,
        help='실행할 HTML 파일명 (기본값: 지정된 애플리케이션들)'
    )
    
    parser.add_argument(
        '--port',
        type=int,
        default=8000,
        help='웹 서버 포트 번호 (기본값: 8000)'
    )
    
    parser.add_argument(
        '--delay',
        type=int,
        default=2,
        help='자동 진행 모드에서 각 애플리케이션 간 대기 시간(초) (기본값: 2)'
    )
    
    parser.add_argument(
        '--auto',
        action='store_true',
        help='자동으로 다음 애플리케이션으로 진행 (대화형 프롬프트 없음)'
    )
    
    parser.add_argument(
        '--model',
        type=str,
        default=None,
        help='사용할 AI 모델 ID (예: gemini-3-flash-preview, gpt-4o 등)'
    )
    
    parser.add_argument(
        '--cashdata',
        type=str,
        default=None,
        help='현재 내용을 캐시 서버에 저장할 때 사용할 링크 (재사용용)'
    )
    
    args = parser.parse_args()
    
    # 실행할 애플리케이션 목록
    default_apps = [
        '07_note_template.html',
        '08_quiz_generator.html',
        '09_glossary_generator.html',
        '06_faq_generator.html',
        '19_ebook_generator.html',
        '21_workbook_generator.html'
    ]
    
    app_files = args.apps if args.apps else default_apps
    
    # 파일 존재 확인
    apps_dir = Path(__file__).parent / 'apps'
    valid_apps = []
    for app in app_files:
        if (apps_dir / app).exists():
            valid_apps.append(app)
        else:
            print(f"⚠️  파일을 찾을 수 없습니다: {app} (건너뜀)")
    
    if not valid_apps:
        print("❌ 실행할 유효한 애플리케이션이 없습니다.")
        return 1
    
    # 실행
    runner = AppsRunner(
        port=args.port, 
        delay=args.delay, 
        auto_next=args.auto,
        model=args.model,
        cashdata=args.cashdata
    )
    runner.run_apps(valid_apps)
    
    return 0


if __name__ == '__main__':
    exit(main())

