// 가계부 서비스 워커: 앱 설치(공유하기 대상 등록)와 오프라인 열기용.
// 항상 네트워크를 먼저 쓰고, 실패할 때만 저장해 둔 파일을 보여준다.
const CACHE = 'budgetbook-v3';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // 페이지 자체는 브라우저 캐시를 건너뛰고 항상 서버에 새 버전이 있는지 확인한다
  const req = e.request.mode === 'navigate' ? new Request(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }) : e.request;
  e.respondWith(
    fetch(req)
      .then(res => {
        // 문자 내용이 담긴 주소(?text=...)는 저장하지 않는다
        if (res.ok && !url.search) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./')))
  );
});
