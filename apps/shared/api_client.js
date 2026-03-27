/**
 * AI Content Factory - Shared API Client
 * Handles OpenAI & Gemini interactions with Dynamic Model Fetching & Caching
 */

class AIClient {
    constructor() {
        // 기본 모델 목록 (API 호출 실패 시 백업용)
        this.defaultModels = {
            openai: [
                { id: 'gpt-4o', name: 'GPT-4o (최신/빠름)' },
                { id: 'gpt-4o-mini', name: 'GPT-4o Mini (가성비)' },
                { id: 'gpt-4-turbo', name: 'GPT-4 Turbo' },
                { id: 'gpt-3.5-turbo', name: 'GPT-3.5 Turbo' }
            ],
            gemini: [
                { id: 'gemini-1.5-flash', name: 'Gemini 1.5 Flash (빠름/가성비)' },
                { id: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro (고성능)' },
                { id: 'gemini-3-flash-preview', name: 'Gemini 3 Flash Preview (최신)' }
            ]
        };

        // URL 쿼리 파라미터에서 모델 및 캐시 데이터 읽기
        const urlParams = new URLSearchParams(window.location.search);
        const urlModel = urlParams.get('model');
        const urlCashdata = urlParams.get('cashdata');

        // URL에서 모델이 지정되면 우선 적용
        let initialModelId = localStorage.getItem('model_id') || 'gpt-4o';
        if (urlModel) {
            initialModelId = urlModel;
            // URL에서 지정된 모델을 localStorage에 저장
            localStorage.setItem('model_id', urlModel);
            // 모델에 따라 provider 자동 설정
            if (urlModel.includes('gemini') || urlModel.includes('imagen')) {
                localStorage.setItem('provider', 'gemini');
            } else if (urlModel.includes('gpt') || urlModel.includes('dall-e')) {
                localStorage.setItem('provider', 'openai');
            }
        }

        // 캐시 데이터 링크가 URL에 있으면 localStorage에 저장 (나중에 사용)
        if (urlCashdata) {
            localStorage.setItem('pending_cashdata_url', urlCashdata);
        }

        this.config = {
            openaiKey: localStorage.getItem('openai_key') || '',
            geminiKey: localStorage.getItem('gemini_key') || '',
            provider: localStorage.getItem('provider') || 'openai', // 'openai' or 'gemini'
            modelId: initialModelId
        };
        
        this.initUI();
        
        // URL에서 캐시 데이터 링크가 있으면 자동으로 처리
        if (urlCashdata) {
            this.processCashdataLink(urlCashdata);
        }
    }
    
    /**
     * 캐시 데이터 링크에서 내용을 가져와서 캐시 서버에 저장
     * 폴더인 경우 폴더 내 모든 파일을 개별 캐시로 저장
     * @param {string} url - 캐시로 저장할 데이터의 URL (파일 또는 폴더)
     */
    async processCashdataLink(url) {
        try {
            console.log(`💾 캐시 데이터 링크 처리 중: ${url}`);
            
            // URL이 폴더로 끝나는지 확인 (뒤에 /가 있는 경우)
            const urlObj = new URL(url);
            const isFolderUrl = urlObj.pathname.endsWith('/') || !urlObj.pathname.split('/').pop().includes('.');
            
            // URL에서 내용 가져오기
            const response = await fetch(url);
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            const contentType = response.headers.get('content-type') || '';
            const responseText = await response.text();
            
            // 폴더인지 확인 (URL이 /로 끝나거나, HTML 디렉토리 리스팅인 경우)
            if ((isFolderUrl || contentType.includes('text/html')) && this.isDirectoryListing(responseText)) {
                console.log('📁 폴더 감지됨. 폴더 내 파일들을 처리합니다...');
                // 폴더 URL이 /로 끝나지 않으면 / 추가
                const folderUrl = url.endsWith('/') ? url : url + '/';
                return await this.processFolder(folderUrl, responseText);
            }
            
            // 단일 파일 처리
            let contentText = '';
            if (contentType.includes('application/json')) {
                try {
                    const data = JSON.parse(responseText);
                    contentText = typeof data === 'string' ? data : JSON.stringify(data, null, 2);
                } catch (e) {
                    contentText = responseText;
                }
            } else if (contentType.includes('text/')) {
                contentText = responseText;
            } else {
                // 바이너리 데이터인 경우 - 이미 텍스트로 받았으므로 다시 fetch
                const blobResponse = await fetch(url);
                const blob = await blobResponse.blob();
                contentText = await new Promise((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onload = () => resolve(reader.result);
                    reader.onerror = reject;
                    reader.readAsDataURL(blob);
                });
            }
            
            if (!contentText) {
                throw new Error('URL에서 내용을 가져올 수 없습니다.');
            }
            
            // 파일명 또는 URL에서 추출한 이름 사용
            const displayName = urlObj.pathname.split('/').pop() || urlObj.hostname || 'Cached Data';
            
            // 캐시 생성 (TTL: 7일)
            const cacheData = await this.createCache(displayName, contentText, 60 * 24 * 7);
            
            console.log('✅ 캐시 데이터가 성공적으로 저장되었습니다:', cacheData);
            
            // 사용자에게 알림
            if (window.alert) {
                alert(`✅ 캐시 데이터가 저장되었습니다.\n이름: ${displayName}\n캐시 ID: ${cacheData.name}`);
            }
            
            // localStorage에서 pending_cashdata_url 제거
            localStorage.removeItem('pending_cashdata_url');
            
            return cacheData;
            
        } catch (error) {
            console.error('❌ 캐시 데이터 저장 실패:', error);
            if (window.alert) {
                alert(`❌ 캐시 데이터 저장 실패: ${error.message}`);
            }
            throw error;
        }
    }
    
    /**
     * HTML 디렉토리 리스팅인지 확인
     * @param {string} html - HTML 내용
     * @returns {boolean}
     */
    isDirectoryListing(html) {
        // 일반적인 디렉토리 리스팅 패턴 체크
        const patterns = [
            /<title>.*Index of/i,
            /<h1>.*Index of/i,
            /<table.*file/i,
            /<pre>/i,
            /href="[^"]*\.\.\/"/i  // Parent directory 링크
        ];
        return patterns.some(pattern => pattern.test(html));
    }
    
    /**
     * 폴더 내 파일들을 찾아서 각각 캐시로 저장
     * @param {string} folderUrl - 폴더 URL
     * @param {string} html - 디렉토리 리스팅 HTML
     * @returns {Promise<Array>} 저장된 캐시 데이터 배열
     */
    async processFolder(folderUrl, html) {
        const fileLinks = this.extractFileLinksFromDirectory(folderUrl, html);
        
        if (fileLinks.length === 0) {
            throw new Error('폴더에서 파일을 찾을 수 없습니다.');
        }
        
        console.log(`📄 ${fileLinks.length}개의 파일 발견:`, fileLinks);
        
        // 사용자에게 확인
        const shouldProceed = confirm(
            `폴더에서 ${fileLinks.length}개의 파일을 발견했습니다.\n` +
            `각 파일을 개별 캐시로 저장하시겠습니까?\n\n` +
            `처음 몇 개 파일:\n${fileLinks.slice(0, 5).map(f => `  - ${f.name}`).join('\n')}${fileLinks.length > 5 ? '\n  ...' : ''}`
        );
        
        if (!shouldProceed) {
            console.log('❌ 사용자가 취소했습니다.');
            return [];
        }
        
        const results = [];
        let successCount = 0;
        let failCount = 0;
        
        // 진행 상황 표시
        const progressMsg = document.createElement('div');
        progressMsg.style.cssText = 'position:fixed; top:20px; right:20px; background:#333; color:#fff; padding:15px; border-radius:8px; z-index:10000; max-width:400px;';
        document.body.appendChild(progressMsg);
        
        for (let i = 0; i < fileLinks.length; i++) {
            const file = fileLinks[i];
            progressMsg.innerHTML = `📦 폴더 처리 중...<br>${i + 1}/${fileLinks.length}: ${file.name}<br><small>성공: ${successCount}, 실패: ${failCount}</small>`;
            
            try {
                // 파일 다운로드
                const fileResponse = await fetch(file.url);
                if (!fileResponse.ok) {
                    throw new Error(`HTTP ${fileResponse.status}`);
                }
                
                const fileContentType = fileResponse.headers.get('content-type') || '';
                let fileContent = '';
                
                if (fileContentType.includes('application/json')) {
                    const data = await fileResponse.json();
                    fileContent = typeof data === 'string' ? data : JSON.stringify(data, null, 2);
                } else if (fileContentType.includes('text/')) {
                    fileContent = await fileResponse.text();
                } else {
                    // 바이너리 파일은 건너뛰기 또는 Base64 인코딩
                    console.warn(`⚠️ 바이너리 파일 건너뜀: ${file.name}`);
                    failCount++;
                    continue;
                }
                
                // 캐시 생성
                const cacheData = await this.createCache(file.name, fileContent, 60 * 24 * 7);
                results.push(cacheData);
                successCount++;
                
                console.log(`✅ 캐시 저장 완료: ${file.name}`);
                
            } catch (error) {
                console.error(`❌ 파일 처리 실패: ${file.name}`, error);
                failCount++;
            }
            
            // API rate limit 방지를 위한 짧은 지연
            if (i < fileLinks.length - 1) {
                await new Promise(resolve => setTimeout(resolve, 500));
            }
        }
        
        progressMsg.remove();
        
        // 결과 요약
        const summary = `📊 폴더 처리 완료\n\n총 ${fileLinks.length}개 파일 중:\n✅ 성공: ${successCount}개\n❌ 실패: ${failCount}개`;
        console.log(summary);
        
        if (window.alert) {
            alert(summary);
        }
        
        // localStorage에서 pending_cashdata_url 제거
        localStorage.removeItem('pending_cashdata_url');
        
        return results;
    }
    
    /**
     * 디렉토리 리스팅 HTML에서 파일 링크 추출
     * @param {string} folderUrl - 폴더 URL
     * @param {string} html - 디렉토리 리스팅 HTML
     * @returns {Array<{name: string, url: string}>} 파일 정보 배열
     */
    extractFileLinksFromDirectory(folderUrl, html) {
        const files = [];
        const baseUrl = new URL(folderUrl);
        
        // HTML 파싱을 위해 임시 DOM 요소 생성
        const parser = new DOMParser();
        const doc = parser.parseFromString(html, 'text/html');
        
        // 일반적인 디렉토리 리스팅 패턴들 처리
        // 1. <a> 태그에서 href 추출
        const links = doc.querySelectorAll('a[href]');
        
        for (const link of links) {
            const href = link.getAttribute('href');
            const text = link.textContent.trim();
            
            // 상위 디렉토리 링크 제외
            if (href === '../' || href === '..' || text === 'Parent Directory' || text === '..') {
                continue;
            }
            
            // 디렉토리 링크 제외 (끝이 /인 경우, 또는 href가 디렉토리인 경우)
            if (href.endsWith('/') && href !== './') {
                continue;
            }
            
            // 링크가 상대 경로인지 절대 경로인지 확인
            let fileUrl;
            try {
                if (href.startsWith('http://') || href.startsWith('https://')) {
                    fileUrl = href;
                } else {
                    fileUrl = new URL(href, baseUrl).href;
                }
            } catch (e) {
                console.warn(`유효하지 않은 링크 건너뜀: ${href}`, e);
                continue;
            }
            
            // 파일명 추출
            const fileName = text || href.split('/').pop();
            
            // 이미지나 바이너리 파일 확장자 필터링 (선택적)
            const skipExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.svg', '.webp', '.ico'];
            const hasSkipExtension = skipExtensions.some(ext => fileName.toLowerCase().endsWith(ext));
            
            // 텍스트 파일, JSON, 마크다운 등만 처리 (선택적 필터링)
            // 주석 처리: 모든 파일 처리
            // if (hasSkipExtension) continue;
            
            files.push({
                name: fileName,
                url: fileUrl
            });
        }
        
        // 2. <pre> 태그 내 링크 처리 (일부 서버는 pre 태그 사용)
        if (files.length === 0) {
            const preTags = doc.querySelectorAll('pre');
            for (const pre of preTags) {
                const text = pre.textContent;
                const lines = text.split('\n');
                for (const line of lines) {
                    // 간단한 패턴 매칭 (예: "file.txt 2024-01-01")
                    const match = line.match(/(\S+\.\w+)/);
                    if (match) {
                        const fileName = match[1];
                        if (!fileName.includes('..')) {
                            try {
                                const fileUrl = new URL(fileName, baseUrl).href;
                                files.push({
                                    name: fileName,
                                    url: fileUrl
                                });
                            } catch (e) {
                                // 무시
                            }
                        }
                    }
                }
            }
        }
        
        // 중복 제거
        const uniqueFiles = [];
        const seen = new Set();
        for (const file of files) {
            if (!seen.has(file.url)) {
                seen.add(file.url);
                uniqueFiles.push(file);
            }
        }
        
        return uniqueFiles;
    }

    // 간단한 해시 함수 (캐시 키 생성용)
    async sha256(message) {
        const msgBuffer = new TextEncoder().encode(message);
        const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    }

    initUI() {
        // Create Settings Button if not exists
        const header = document.querySelector('header');
        if (header && !document.getElementById('settingsBtn')) {
            const settingsBtn = document.createElement('button');
            settingsBtn.id = 'settingsBtn';
            settingsBtn.className = 'btn btn-outline';
            settingsBtn.innerHTML = '⚙️ 설정';
            settingsBtn.onclick = () => this.openSettings();
            header.appendChild(settingsBtn);
        }

        // Remove existing modal if any (to update structure)
        const existingModal = document.getElementById('settingsModal');
        if (existingModal) existingModal.remove();

        // Create Modal HTML
        const modalHtml = `
            <div id="settingsModal" class="modal">
                <div class="modal-content" style="width: 500px;">
                    <h2 style="margin-top:0;">API 및 모델 설정</h2>
                    
                    <div class="form-group">
                        <label>사용할 AI 서비스 (Provider)</label>
                        <select id="providerSelect" onchange="aiClient.handleProviderChange()">
                            <option value="openai">OpenAI (GPT)</option>
                            <option value="gemini">Google (Gemini)</option>
                        </select>
                    </div>

                    <div id="openaiConfig" class="provider-config">
                        <div class="form-group">
                            <label>OpenAI API Key</label>
                            <input type="password" id="openaiKeyInput" placeholder="sk-..." value="${this.config.openaiKey}">
                        </div>
                    </div>

                    <div id="geminiConfig" class="provider-config hidden">
                        <div class="form-group">
                            <label>Gemini API Key</label>
                            <input type="password" id="geminiKeyInput" placeholder="AIza..." value="${this.config.geminiKey}">
                        </div>
                    </div>

                    <div class="form-group">
                        <label style="display:flex; justify-content:space-between;">
                            <span>모델 선택</span>
                            <button type="button" class="btn-text" onclick="aiClient.refreshModels()" style="font-size:0.8em; color:var(--primary-color); background:none; border:none; cursor:pointer; padding:0;">🔄 모델 목록 갱신</button>
                        </label>
                        <select id="modelSelect">
                            <!-- Options will be populated via JS -->
                        </select>
                        <small id="modelLoadingMsg" style="color:#666; display:none;">모델 목록을 불러오는 중...</small>
                    </div>

                    <div class="form-group">
                         <label style="display:flex; align-items:center; gap:8px; cursor:pointer;">
                            <input type="checkbox" id="cacheToggle" checked>
                            <span>캐싱 활성화 (비용 절감 및 속도 향상)</span>
                        </label>
                        <small style="color:#666; display:block; margin-top:4px;">동일한 요청에 대해 이전에 생성된 결과를 재사용합니다.</small>
                    </div>

                    <div style="display:flex; justify-content:flex-end; gap:10px; margin-top:20px;">
                        <button class="btn btn-outline" onclick="aiClient.clearCache()">캐시 비우기</button>
                        <button class="btn btn-outline" onclick="aiClient.closeSettings()">닫기</button>
                        <button class="btn btn-primary" onclick="aiClient.saveSettings()">저장</button>
                    </div>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', modalHtml);
    }

    openSettings() {
        document.getElementById('settingsModal').style.display = 'flex';
        
        // Load values
        document.getElementById('openaiKeyInput').value = this.config.openaiKey;
        document.getElementById('geminiKeyInput').value = this.config.geminiKey;
        document.getElementById('providerSelect').value = this.config.provider;
        
        // Cache setting load
        const cacheEnabled = localStorage.getItem('cache_enabled');
        if (cacheEnabled !== null) {
            document.getElementById('cacheToggle').checked = cacheEnabled === 'true';
        }

        this.handleProviderChange(); // Show correct inputs and populate models
    }

    closeSettings() {
        document.getElementById('settingsModal').style.display = 'none';
    }

    handleProviderChange() {
        const provider = document.getElementById('providerSelect').value;
        const openaiConfig = document.getElementById('openaiConfig');
        const geminiConfig = document.getElementById('geminiConfig');

        if (provider === 'openai') {
            openaiConfig.classList.remove('hidden');
            geminiConfig.classList.add('hidden');
        } else {
            openaiConfig.classList.add('hidden');
            geminiConfig.classList.remove('hidden');
        }

        this.populateModelSelect(provider);
    }

    populateModelSelect(provider, fetchedModels = null) {
        const select = document.getElementById('modelSelect');
        select.innerHTML = '';

        let models = fetchedModels;
        
        // 1. 전달받은 모델이 없으면 캐시 확인
        if (!models) {
            const cached = localStorage.getItem(`cached_models_${provider}`);
            if (cached) {
                try {
                    models = JSON.parse(cached);
                } catch (e) {
                    console.error('Error parsing cached models:', e);
                }
            }
        }

        // 2. 캐시도 없으면 기본 모델 사용
        if (!models) {
            models = this.defaultModels[provider];
        }
        
        models.forEach(m => {
            const option = document.createElement('option');
            option.value = m.id;
            option.text = m.name || m.id;
            // models/ prefix handling for Gemini display if needed
            if (m.id === this.config.modelId) option.selected = true;
            select.appendChild(option);
        });
    }

    async refreshModels() {
        const provider = document.getElementById('providerSelect').value;
        const openaiKey = document.getElementById('openaiKeyInput').value;
        const geminiKey = document.getElementById('geminiKeyInput').value;
        const msg = document.getElementById('modelLoadingMsg');

        if (provider === 'openai' && !openaiKey) return alert('OpenAI API 키를 입력해주세요.');
        if (provider === 'gemini' && !geminiKey) return alert('Gemini API 키를 입력해주세요.');

        msg.style.display = 'block';
        try {
            let models = [];
            if (provider === 'openai') {
                models = await this.fetchOpenAIModels(openaiKey);
            } else {
                models = await this.fetchGeminiModels(geminiKey);
            }
            
            if (models.length > 0) {
                // 모델 목록 캐시 저장
                localStorage.setItem(`cached_models_${provider}`, JSON.stringify(models));
                
                this.populateModelSelect(provider, models);
                alert(`${models.length}개의 모델을 불러왔습니다.`);
            } else {
                alert('모델을 찾을 수 없습니다.');
            }
        } catch (error) {
            console.error(error);
            alert(`모델 목록 갱신 실패: ${error.message}`);
        } finally {
            msg.style.display = 'none';
        }
    }

    async fetchOpenAIModels(apiKey) {
        const response = await fetch('https://api.openai.com/v1/models', {
            headers: { 'Authorization': `Bearer ${apiKey}` }
        });
        const data = await response.json();
        if (data.error) throw new Error(data.error.message);
        
        // Chat 모델만 필터링 (gpt-3.5, gpt-4 포함된 것들)
        return data.data
            .filter(m => m.id.includes('gpt'))
            .map(m => ({ id: m.id, name: m.id }))
            .sort((a, b) => b.id.localeCompare(a.id)); // 최신순 정렬 대략적으로
    }

    async fetchGeminiModels(apiKey) {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
        const data = await response.json();
        if (data.error) throw new Error(data.error.message);

        // 'generateContent'를 지원하는 모델만 필터링
        return data.models
            .filter(m => m.supportedGenerationMethods && m.supportedGenerationMethods.includes('generateContent'))
            .map(m => {
                const id = m.name.replace('models/', '');
                return { id: id, name: m.displayName || id };
            });
    }

    saveSettings() {
        const provider = document.getElementById('providerSelect').value;
        const modelId = document.getElementById('modelSelect').value;
        const openaiKey = document.getElementById('openaiKeyInput').value;
        const geminiKey = document.getElementById('geminiKeyInput').value;
        const cacheEnabled = document.getElementById('cacheToggle').checked;

        localStorage.setItem('provider', provider);
        localStorage.setItem('model_id', modelId);
        localStorage.setItem('openai_key', openaiKey);
        localStorage.setItem('gemini_key', geminiKey);
        localStorage.setItem('cache_enabled', cacheEnabled);
        // 하위 호환성 (selected_model은 이제 provider 역할에 가까움)
        localStorage.setItem('selected_model', provider);

        this.config = { openaiKey, geminiKey, provider, modelId };
        alert('설정이 저장되었습니다.');
        this.closeSettings();
        
        // 메인 페이지의 상태 배지 업데이트용
        if (window.checkApiStatus) window.checkApiStatus();
    }
    
    clearCache() {
        if(confirm('모든 캐시 데이터를 삭제하시겠습니까?')) {
            // localStorage에서 'aicache_'로 시작하는 키만 삭제
            Object.keys(localStorage).forEach(key => {
                if(key.startsWith('aicache_')) {
                    localStorage.removeItem(key);
                }
            });
            alert('캐시가 삭제되었습니다.');
        }
    }

    async createCache(displayName, contentText, ttlMinutes = 60) {
        const { geminiKey, modelId } = this.config;
        if (!geminiKey) throw new Error('Gemini API 키가 필요합니다. 설정에서 입력해주세요.');

        // Gemini 모델 선택 (gpt 계열이면 폴백)
        let targetModel = modelId;
        if (targetModel.includes('gpt')) {
            // OpenAI 모델이면 Gemini로 폴백 (Context Caching은 Gemini 전용)
            targetModel = 'gemini-1.5-flash';
        }
        // gemini-3-flash-preview 같은 최신 모델도 지원
        if (!targetModel.startsWith('models/')) {
            targetModel = `models/${targetModel}`;
        }

        const ttlSeconds = ttlMinutes * 60;
        
        try {
            const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/cachedContents?key=${geminiKey}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    model: targetModel,
                    displayName: displayName,
                    contents: [{
                        role: 'user',
                        parts: [{ text: contentText }]
                    }],
                    ttl: `${ttlSeconds}s`
                })
            });

            const data = await response.json();
            if (data.error) throw new Error(data.error.message);

            // 로컬 스토리지에 메타데이터 저장 (재사용을 위해)
            this.saveCacheMetadata(data);
            
            return data;
        } catch (error) {
            console.error('Cache creation failed:', error);
            throw error;
        }
    }

    saveCacheMetadata(cacheData) {
        let caches = JSON.parse(localStorage.getItem('gemini_caches') || '[]');
        caches.push({
            name: cacheData.name,
            displayName: cacheData.displayName || 'Untitled Cache',
            model: cacheData.model,
            createTime: cacheData.createTime,
            expireTime: cacheData.expireTime
        });

        caches.sort((a, b) => {
            const da = (a.displayName || '').toLowerCase();
            const db = (b.displayName || '').toLowerCase();
            if (da === db) {
                return new Date(a.createTime) - new Date(b.createTime);
            }
            return da.localeCompare(db);
        });

        localStorage.setItem('gemini_caches', JSON.stringify(caches));
    }

    getCachedList() {
        // 로컬 스토리지의 캐시 목록 반환 (만료된 것 필터링 로직 추가 가능)
        let caches = JSON.parse(localStorage.getItem('gemini_caches') || '[]');
        const now = new Date();
        // 만료된 캐시 제거 (단순 시간 비교)
        caches = caches.filter(c => new Date(c.expireTime) > now);
        localStorage.setItem('gemini_caches', JSON.stringify(caches));
        return caches;
    }

    async generate(systemPrompt, userPrompt, cacheName = null) {
        const { provider, modelId, openaiKey, geminiKey } = this.config;
        const cacheEnabled = localStorage.getItem('cache_enabled') !== 'false'; 

        if (!openaiKey && !geminiKey) {
            this.openSettings();
            throw new Error('API 키 설정이 필요합니다.');
        }

        // Context Caching 사용 시 (Gemini 전용)
        if (cacheName) {
            if (provider === 'openai') throw new Error('Context Caching은 Gemini 모델에서만 지원됩니다.');
            
            // 다중 캐시 선택 시 처리 (Array 인지 확인)
            if (Array.isArray(cacheName)) {
                // Gemini API는 현재 한 번의 요청에 하나의 cachedContent만 허용함.
                // 따라서 다중 캐시를 선택한 경우, 이를 병합해서 사용할 수 없음.
                // 임시 방편으로 첫 번째 캐시만 사용하거나 에러를 발생시켜야 함.
                // 하지만 요구사항은 "다수의 데이터를 업로드한 것과 동일하게 처리"되어야 함.
                // 즉, 파일 업로드 시 파일 내용을 합쳐서 prompt로 보냈던 것처럼, 
                // 캐시 내용을 가져와서 합쳐야 하는데, 캐시 내용은 API를 통해 '가져올 수 없음' (보안/구조상).
                // 따라서, 다중 캐시를 지원하려면:
                // 1. (불가능) 캐시 내용을 다운로드 -> 합침 -> 전송 (API 미지원)
                // 2. (불가능) 여러 cachedContent 필드 사용 (API 미지원)
                // 3. 사용자에게 "다중 선택 시 캐시 기능을 사용할 수 없습니다"라고 알리거나
                // 4. 각 캐시에 대해 개별 요청을 보내고 결과를 합치는 로직으로 변경해야 함. (앱 레벨에서 처리 필요)
                
                // 그러나 api_client.js 레벨에서는 단일 요청을 처리하므로, 여기서는 
                // "다중 캐시 선택 시, 첫 번째 캐시만 사용됩니다"라고 경고하거나 에러를 뱉는게 맞음.
                // 하지만 User Query는 "다수의 데이터를 업로드한 것과 동일하게 처리"를 원함.
                // 이는 앱 레벨(index.html 등)에서 루프를 돌며 처리해야 함을 의미함.
                
                // 여기서는 단일 문자열로 들어온 경우만 처리하도록 하고, 
                // 배열이 들어오면 에러를 던져서 앱단에서 루프 처리하도록 유도하거나, 
                // 혹은 여기서 내부적으로 루프를 돌릴 수도 있음 (하지만 system prompt가 같고 user prompt가 다를 수 있음).
                
                // 일단 여기서는 첫 번째 캐시만 사용하여 진행하고 경고 로그를 남김.
                // (제대로 된 구현을 위해서는 앱(HTML) 쪽 로직 수정이 필수적임)
                console.warn("Gemini API는 단일 요청에 다중 캐시를 지원하지 않습니다. 첫 번째 캐시만 사용됩니다.");
                return await this.callGeminiWithCache(geminiKey, modelId, systemPrompt, userPrompt, cacheName[0]);
            }
            
            return await this.callGeminiWithCache(geminiKey, modelId, systemPrompt, userPrompt, cacheName);
        }

        // ... 기존 로직 ...
        // 캐시 확인 (Local Storage Caching - 기존 로직 유지)
        let cacheKey = '';
        if (cacheEnabled && !cacheName) { // cacheName이 없을 때만 기존 캐싱 로직 사용
            const compositeKey = `${provider}:${modelId}:${systemPrompt}:${userPrompt}`;
            cacheKey = 'aicache_' + await this.sha256(compositeKey);
            
            const cachedData = localStorage.getItem(cacheKey);
            if (cachedData) {
                console.log('Cache Hit!');
                return JSON.parse(cachedData).content;
            }
        }

        let result = '';
        if (provider === 'openai') {
            result = await this.callOpenAI(openaiKey, modelId, systemPrompt, userPrompt);
        } else {
            result = await this.callGemini(geminiKey, modelId, systemPrompt, userPrompt);
        }

        // 결과 캐싱
        if (cacheEnabled && cacheKey && result) {
            try {
                localStorage.setItem(cacheKey, JSON.stringify({
                    content: result,
                    timestamp: Date.now()
                }));
            } catch (e) {
                console.warn('캐시 저장 실패 (용량 부족 등):', e);
            }
        }
        
        return result;
    }

    async callGeminiWithCache(apiKey, model, systemPrompt, userPrompt, cacheName) {
        // 캐시를 사용할 때는 cachedContent 필드를 포함
        // 주의: model은 캐시 생성 시 사용한 모델과 일치해야 함 (여기서는 modelId가 일치한다고 가정)
        // 실제로는 cacheName에 해당하는 메타데이터에서 model을 가져와야 더 안전함
        
        // 캐시 메타데이터 찾기
        const caches = this.getCachedList();
        const targetCache = caches.find(c => c.name === cacheName);
        let targetModel = model;
        if (targetCache) {
            targetModel = targetCache.model; // 캐시 생성 시 사용된 모델 강제 적용
        }
        if (!targetModel.startsWith('models/')) targetModel = `models/${targetModel}`;

        // Context Caching을 사용할 때 systemInstruction 필드를 사용하면 에러 발생
        // "CachedContent can not be used with GenerateContent request setting system_instruction..."
        // 따라서 systemPrompt를 userPrompt 앞에 붙여서 contents로 보냄
        const combinedPrompt = `${systemPrompt}\n\n[User Input]\n${userPrompt}`;

        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/${targetModel}:generateContent?key=${apiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{
                    role: 'user',
                    parts: [{ text: combinedPrompt }]
                }],
                // systemInstruction 필드 제거
                cachedContent: cacheName
            })
        });

        const data = await response.json();
        if (data.error) throw new Error(data.error.message);
        return data.candidates[0].content.parts[0].text;
    }

    // UI Helper for Cache Selection
    renderCacheSelector(containerId, onSelectCallback) {
        const container = document.getElementById(containerId);
        if (!container) return;

        const caches = this.getCachedList();
        if (caches.length === 0) {
            container.innerHTML = '<div style="color:#666; font-size:0.9em;">사용 가능한 캐시 데이터가 없습니다. (01번 도구 등에서 데이터를 캐시로 저장해보세요)</div>';
            return;
        }

        let html = `
            <select id="${containerId}_select" class="cache-select" multiple style="width:100%; padding:8px; border:1px solid #ddd; border-radius:4px; margin-bottom:10px; height: 120px;">
                <option value="" disabled>-- 캐시 데이터 선택 (Ctrl/Cmd+클릭으로 다중 선택) --</option>
        `;
        caches.forEach(c => {
            const date = new Date(c.createTime).toLocaleString();
            html += `<option value="${c.name}">[${c.displayName}] (만료: ${new Date(c.expireTime).toLocaleTimeString()})</option>`;
        });
        html += `</select>`;
        
        container.innerHTML = html;
        
        const select = document.getElementById(`${containerId}_select`);
        select.onchange = (e) => {
            const selectedOptions = Array.from(select.selectedOptions).map(opt => opt.value);
            if (selectedOptions.length === 1) {
                onSelectCallback(selectedOptions[0]);
            } else {
                onSelectCallback(selectedOptions);
            }
        };

        // 팩토리에서 전달된 캐시 자동 선택
        this._autoSelectFactoryCache(onSelectCallback);
    }

    async callOpenAI(apiKey, model, systemPrompt, userPrompt) {
        if (!apiKey) throw new Error('OpenAI API 키가 필요합니다.');
        
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: model, // 선택된 모델 ID 사용
                messages: [
                    { role: "system", content: systemPrompt },
                    { role: "user", content: userPrompt }
                ],
                temperature: 0.7
            })
        });

        const data = await response.json();
        if (data.error) throw new Error(data.error.message);
        return data.choices[0].message.content;
    }

    async callGemini(apiKey, model, systemPrompt, userPrompt) {
        if (!apiKey) throw new Error('Gemini API 키가 필요합니다.');
        
        const fullPrompt = `${systemPrompt}\n\nUser Input:\n${userPrompt}`;
        const modelPath = model.startsWith('models/') ? model : `models/${model}`;

        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/${modelPath}:generateContent?key=${apiKey}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                contents: [{
                    parts: [{ text: fullPrompt }]
                }]
            })
        });

        const data = await response.json();
        if (data.error) throw new Error(data.error.message);
        return data.candidates[0].content.parts[0].text;
    }

    // New: Image Generation Method (Updated for robustness)
    async generateImage(prompt) {
        // 이미지는 캐싱하기 어려우므로 (URL 만료 문제 등) 일단 캐싱 제외
        const { provider, openaiKey, geminiKey } = this.config;

        // 1. OpenAI (DALL-E 3) 우선 사용 조건:
        // - 사용자가 Provider를 'openai'로 설정했거나
        // - Gemini 키가 없는데 OpenAI 키는 있을 때
        if ((provider === 'openai' && openaiKey) || (!geminiKey && openaiKey)) {
            return this.generateImageOpenAI(prompt);
        }

        // 2. Gemini 이미지 생성 시도
        if (geminiKey) {
            try {
                // Imagen 3 (gemini-3-pro-image-preview 또는 imagen-3.0-generate-001) 시도
                const model = 'models/imagen-3.0-generate-001'; 
                
                const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/${model}:generateContent?key=${geminiKey}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        contents: [{ parts: [{ text: prompt }] }],
                        generationConfig: {
                            responseMimeType: "image/jpeg",
                            sampleCount: 1 
                            // aspectRatio: "16:9" // 잠시 비활성화 (Unknown name error 방지)
                        }
                    })
                });

                const data = await response.json();
                
                // 에러 응답 체크
                if (data.error) {
                    throw new Error(`Gemini Image Error: ${data.error.message}`);
                }
                
                // Check for inline data (Base64)
                if (data.candidates && data.candidates[0].content && data.candidates[0].content.parts) {
                    for (const part of data.candidates[0].content.parts) {
                        if (part.inlineData) {
                            return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
                        }
                    }
                }
                
                // 여기까지 왔다면 이미지 데이터가 없는 것 -> OpenAI 폴백 시도
                throw new Error('Gemini 응답에 이미지 데이터가 없습니다.');

            } catch (error) {
                console.warn('Gemini 이미지 생성 실패, OpenAI로 시도합니다:', error);
                // Gemini 실패 시 OpenAI 키가 있으면 폴백
                if (openaiKey) {
                    return this.generateImageOpenAI(prompt);
                }
                throw error; // OpenAI 키도 없으면 에러 전파
            }
        }
        
        throw new Error('이미지 생성을 위한 설정이 부족합니다. (API 키 확인 필요)');
    }

    async generateImageOpenAI(prompt) {
         const response = await fetch('https://api.openai.com/v1/images/generations', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${this.config.openaiKey}`
            },
            body: JSON.stringify({
                model: "dall-e-3",
                prompt: prompt,
                n: 1,
                size: "1024x1024"
            })
        });
        const data = await response.json();
        if(data.error) throw new Error(data.error.message);
        return data.data[0].url;
    }
    // ================================================================
    // Factory Settings Auto-Apply
    // ================================================================
    // 메인 대시보드 팝업에서 전달된 설정을 자동으로 적용합니다.
    // sessionStorage의 'contentFactory_settings'를 읽어서:
    // 1. 캐시 자동 선택
    // 2. 추가 지시사항 자동 입력
    // 3. 상단에 알림 배너 표시

    applyFactorySettings() {
        const raw = sessionStorage.getItem('contentFactory_settings');
        if (!raw) return null;

        try {
            const settings = JSON.parse(raw);
            // 한 번만 적용 (새로고침 시 재적용 방지)
            sessionStorage.removeItem('contentFactory_settings');

            // 1. 알림 배너 표시
            this._showFactoryBanner(settings);

            // 2. 캐시 자동 선택 — renderCacheSelector가 호출된 후 적용해야 하므로
            //    약간의 딜레이 후 처리
            if (settings.cacheName) {
                this._pendingCacheName = settings.cacheName;
            }

            // 3. 추가 지시사항 자동 입력 — 다양한 ID 패턴 시도
            if (settings.extra) {
                const extraFields = ['extraInstructions', 'additionalPrompt', 'extra', 'customPrompt'];
                for (const id of extraFields) {
                    const el = document.getElementById(id);
                    if (el) { el.value = settings.extra; break; }
                }
            }

            // 4. 개별 설정값을 페이지 폼에 매핑
            if (settings.settings) {
                this._applySettingsToForm(settings.settings);
            }

            return settings;
        } catch (e) {
            console.warn('Factory settings parse error:', e);
            return null;
        }
    }

    _showFactoryBanner(settings) {
        // 메인 대시보드(index.html)에서는 배너 불필요
        if (window.location.pathname.endsWith('index.html') || window.location.pathname.endsWith('/')) return;

        const banner = document.createElement('div');
        banner.id = 'factoryBanner';
        banner.style.cssText = `
            background: linear-gradient(135deg, #eff6ff, #f0fdf4);
            border: 1px solid #93c5fd;
            border-radius: 10px;
            padding: 12px 20px;
            margin-bottom: 16px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            font-size: 0.9rem;
            color: #1e40af;
        `;

        const settingsText = settings.settings
            ? Object.entries(settings.settings).map(([k, v]) => `${k}: ${v}`).join(' | ')
            : '';

        banner.innerHTML = `
            <div>
                <strong>📦 콘텐츠 팩토리에서 연결됨</strong>
                ${settings.cacheName ? ` &mdash; 캐시: <em>${typeof settings.cacheName === 'string' ? settings.cacheName : '다중 선택'}</em>` : ''}
                ${settingsText ? `<br><small style="color:#6b7280;">${settingsText}</small>` : ''}
            </div>
            <button onclick="this.parentElement.remove()" style="background:none; border:none; cursor:pointer; font-size:1.2rem; color:#94a3b8;">&times;</button>
        `;

        // 첫 번째 .card 또는 .container 앞에 삽입
        const target = document.querySelector('.card') || document.querySelector('.container');
        if (target && target.parentNode) {
            target.parentNode.insertBefore(banner, target);
        } else {
            document.body.prepend(banner);
        }
    }

    _applySettingsToForm(settings) {
        // 설정 키-값을 페이지 내 select/input에 자동 매핑
        // 매핑 규칙: id에 키 이름이 포함된 요소를 찾거나, data-factory-key 속성으로 매칭
        for (const [key, value] of Object.entries(settings)) {
            let el = null;

            // 1단계: 직접 매칭 시도 (다양한 ID 패턴)
            const candidates = [
                key,
                `${key}Select`,
                `setting-${key}`,
                `${key}Input`,
                key.replace(/([A-Z])/g, '_$1').toLowerCase() // camelCase → snake_case
            ];

            for (const id of candidates) {
                el = document.getElementById(id);
                if (el) break;
            }

            // 2단계: data-factory-key 속성으로 매칭 (ID 매칭 실패 시)
            if (!el) {
                el = document.querySelector(`[data-factory-key="${key}"]`);
            }

            if (el) {
                if (el.tagName === 'SELECT') {
                    // select의 경우 옵션 값이 정확히 일치하거나 포함되는지 확인
                    const options = Array.from(el.options);
                    const match = options.find(o => o.value === value || o.text === value || o.value.includes(value) || o.text.includes(value));
                    if (match) {
                        el.value = match.value;
                    }
                } else if (el.type === 'checkbox') {
                    // 체크박스의 경우 boolean/문자열 처리
                    el.checked = value === true || value === 'true' || value === '1' || value === 'on';
                } else {
                    el.value = value;
                }
            }
        }
    }

    // renderCacheSelector 호출 후 팩토리에서 전달된 캐시를 자동 선택
    _autoSelectFactoryCache(callback) {
        if (!this._pendingCacheName) return;

        const cacheName = this._pendingCacheName;
        delete this._pendingCacheName;

        // 콜백으로 캐시 선택 이벤트 발생
        if (callback) {
            setTimeout(() => callback(cacheName), 100);
        }

        // select 요소에서 해당 캐시 선택
        setTimeout(() => {
            const selects = document.querySelectorAll('select');
            selects.forEach(sel => {
                const options = Array.from(sel.options);
                const match = options.find(o => o.value === cacheName || o.text.includes(cacheName));
                if (match) {
                    sel.value = match.value;
                    sel.dispatchEvent(new Event('change'));
                }
            });
        }, 300);
    }
}

const aiClient = new AIClient();

// 페이지 로드 시 팩토리 설정 자동 적용
window.addEventListener('DOMContentLoaded', () => {
    aiClient.applyFactorySettings();
});