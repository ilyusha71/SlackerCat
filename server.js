// 猫猫大陆 · 本地零依赖 Node.js 服务
// 用途：托管静态网页 + 扫描本地目录 API（/api/list）+ 自动注入本地管理模式标记
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
const ROOT = __dirname;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

const server = http.createServer((req, res) => {
  const urlObj = new URL(req.url, `http://localhost:${PORT}`);
  const pathname = decodeURIComponent(urlObj.pathname);

  // 1. 列出指定目录下的文件名（供前端自动发现 JSON）
  if (pathname === '/api/list') {
    const relDir = urlObj.searchParams.get('dir') || '';
    const safeDir = path.normalize(relDir).replace(/^(\.\.(\/|\\|$))+/, '');
    const targetDir = path.join(ROOT, safeDir);
    if (!fs.existsSync(targetDir) || !fs.statSync(targetDir).isDirectory()) {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify({ dir: safeDir, files: [] }));
    }
    const files = fs.readdirSync(targetDir).filter(f => !f.startsWith('.'));
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end(JSON.stringify({ dir: safeDir, files }));
  }

  // 2. 保存 JSON 文件接口（仅本地端生效）
  if (pathname === '/api/save' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => (body += chunk));
    req.on('end', () => {
      try {
        const { filePath, content } = JSON.parse(body);
        const safePath = path.normalize(filePath).replace(/^(\.\.(\/|\\|$))+/, '');
        const target = path.join(ROOT, safePath);
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.writeFileSync(target, typeof content === 'string' ? content : JSON.stringify(content, null, 2), 'utf-8');
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: true, path: safePath }));
      } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, error: e.message }));
      }
    });
    return;
  }

  // 3. 静态文件托管
  let filePath = path.join(ROOT, pathname === '/' ? 'index.html' : pathname);
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    if (ext === '.html') {
      let html = fs.readFileSync(filePath, 'utf-8');
      html = html.replace('</head>', '<script>window.MODE="local";</script></head>');
      res.writeHead(200, { 'Content-Type': contentType });
      return res.end(html);
    }
    res.writeHead(200, { 'Content-Type': contentType });
    return fs.createReadStream(filePath).pipe(res);
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('404 Not Found');
});

server.listen(PORT, () => {
  console.log(`[猫猫大陆] 本地服务已启动：http://localhost:${PORT}`);
  console.log('[提示] 按 Ctrl+C 或直接关闭此窗口即可停止服务。');
});