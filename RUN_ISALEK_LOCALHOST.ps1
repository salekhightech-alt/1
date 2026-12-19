[CmdletBinding()]
param(
    [string]$Root = 'C:\ISALEK_3D_UNIVERSE_v5',
    [int]$Port = 4173
)

$ErrorActionPreference = 'Stop'

Write-Host ''
Write-Host '=============================================' -ForegroundColor Cyan
Write-Host ' ISALEK / GITI - LOCALHOST DIAGNOSTIC START' -ForegroundColor Cyan
Write-Host '=============================================' -ForegroundColor Cyan

if (-not (Test-Path -LiteralPath $Root -PathType Container)) {
    Write-Host "PROJECT FOLDER NOT FOUND: $Root" -ForegroundColor Red
    Write-Host 'Change the -Root value to the folder that contains index.html.' -ForegroundColor Yellow
    exit 1
}

$Root = (Resolve-Path -LiteralPath $Root).Path
$IndexPath = Join-Path $Root 'index.html'
if (-not (Test-Path -LiteralPath $IndexPath -PathType Leaf)) {
    Write-Host "index.html NOT FOUND in: $Root" -ForegroundColor Red
    Write-Host 'The selected folder must be the website root, not its parent.' -ForegroundColor Yellow
    exit 1
}

$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) {
    Write-Host 'Node.js was not found in PATH. Install Node.js LTS, reopen PowerShell, and retry.' -ForegroundColor Red
    exit 1
}

$listener = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
if ($listener) {
    Write-Host "Port $Port is already in use. Try -Port 4174" -ForegroundColor Yellow
    exit 1
}

$importantDirs = @('assets','games','music','vst','technology','partners','world','models','public')
$index = Get-Item -LiteralPath $IndexPath
$allFiles = Get-ChildItem -LiteralPath $Root -File -Recurse -ErrorAction SilentlyContinue
$jsFiles = @($allFiles | Where-Object { $_.Extension -in @('.js','.mjs','.cjs') })
$cssFiles = @($allFiles | Where-Object { $_.Extension -eq '.css' })
$modelFiles = @($allFiles | Where-Object { $_.Extension -in @('.glb','.gltf','.obj','.fbx') })

Write-Host "Project root : $Root" -ForegroundColor Green
Write-Host "Node         : $(& $node.Source --version)" -ForegroundColor Green
Write-Host "index.html   : $([math]::Round($index.Length / 1KB, 1)) KB" -ForegroundColor Green
Write-Host "All files    : $($allFiles.Count)"
Write-Host "JS files     : $($jsFiles.Count)"
Write-Host "CSS files    : $($cssFiles.Count)"
Write-Host "3D models    : $($modelFiles.Count)"

Write-Host ''
Write-Host 'Folder check:' -ForegroundColor Cyan
foreach ($dir in $importantDirs) {
    $p = Join-Path $Root $dir
    if (Test-Path -LiteralPath $p -PathType Container) {
        $count = (Get-ChildItem -LiteralPath $p -File -Recurse -ErrorAction SilentlyContinue | Measure-Object).Count
        Write-Host ("  [OK]   {0} ({1} files)" -f $dir,$count) -ForegroundColor Green
    } else {
        Write-Host ("  [MISS] {0}" -f $dir) -ForegroundColor DarkYellow
    }
}

$serverFile = Join-Path $env:TEMP "isalek-static-server-$Port.cjs"
$stdoutLog = Join-Path $env:TEMP "isalek-static-server-$Port.log"
$stderrLog = Join-Path $env:TEMP "isalek-static-server-$Port-error.log"
$pidFile = Join-Path $env:TEMP "isalek-static-server-$Port.pid"
$reportPath = Join-Path ([Environment]::GetFolderPath('Desktop')) 'ISALEK_LOCALHOST_REPORT.txt'

$serverCode = @'
'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(process.argv[2]);
const port = Number(process.argv[3] || 4173);
const mime = {
  '.html':'text/html; charset=utf-8','.htm':'text/html; charset=utf-8',
  '.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.mjs':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8',
  '.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg',
  '.webp':'image/webp','.gif':'image/gif','.ico':'image/x-icon',
  '.glb':'model/gltf-binary','.gltf':'model/gltf+json','.wasm':'application/wasm',
  '.mp3':'audio/mpeg','.wav':'audio/wav','.ogg':'audio/ogg','.m4a':'audio/mp4',
  '.mp4':'video/mp4','.webm':'video/webm','.txt':'text/plain; charset=utf-8',
  '.bin':'application/octet-stream','.ktx2':'image/ktx2','.hdr':'application/octet-stream'
};
const server = http.createServer((req,res) => {
  if (!['GET','HEAD'].includes(req.method)) { res.writeHead(405); return res.end('Method Not Allowed'); }
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url,'http://localhost').pathname); }
  catch { res.writeHead(400); return res.end('Bad Request'); }
  if (pathname === '/') pathname = '/index.html';
  let file = path.resolve(root, '.' + pathname);
  if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(403); return res.end('Forbidden'); }
  fs.stat(file,(err,st) => {
    if (err) { res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'}); return res.end('404 Not Found: ' + pathname); }
    if (st.isDirectory()) file = path.join(file,'index.html');
    fs.stat(file,(err2,st2) => {
      if (err2 || !st2.isFile()) { res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'}); return res.end('404 Not Found: ' + pathname); }
      const type = mime[path.extname(file).toLowerCase()] || 'application/octet-stream';
      res.writeHead(200,{
        'Content-Type':type,
        'Content-Length':st2.size,
        'Cache-Control':'no-store, no-cache, must-revalidate',
        'X-Content-Type-Options':'nosniff',
        'Referrer-Policy':'strict-origin-when-cross-origin'
      });
      if (req.method === 'HEAD') return res.end();
      const stream = fs.createReadStream(file);
      stream.on('error',() => { if (!res.headersSent) res.writeHead(500); res.end(); });
      stream.pipe(res);
    });
  });
});
server.listen(port,'127.0.0.1',() => console.log(`ISALEK local server: http://127.0.0.1:${port}/ | root=${root}`));
server.on('error',e => { console.error(e.message); process.exit(1); });
'@

[System.IO.File]::WriteAllText($serverFile, $serverCode, [System.Text.UTF8Encoding]::new($false))

$report = @()
$report += 'ISALEK LOCALHOST DIAGNOSTIC'
$report += ('Date: ' + (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'))
$report += ('Root: ' + $Root)
$report += ('Node: ' + (& $node.Source --version))
$report += ('index.html bytes: ' + $index.Length)
$report += ('All files: ' + $allFiles.Count)
$report += ('JavaScript files: ' + $jsFiles.Count)
$report += ('CSS files: ' + $cssFiles.Count)
$report += ('3D model files: ' + $modelFiles.Count)
$report += ''
$report += 'IMPORTANT FILES:'
$report += (($allFiles | Where-Object { $_.Name -match 'giti-world|flight|craft|vehicle|three|rapier|gsap|main\.js|world\.js|index\.html' } | Select-Object -First 100 -ExpandProperty FullName))
$report += ''
$report += 'NOTE: This is a static local server. PHP endpoints (for example relay.php) do not execute here.'
$report | Set-Content -LiteralPath $reportPath -Encoding UTF8

$argLine = '"{0}" "{1}" {2}' -f $serverFile,$Root,$Port
$proc = Start-Process -FilePath $node.Source -ArgumentList $argLine -PassThru -WindowStyle Hidden -RedirectStandardOutput $stdoutLog -RedirectStandardError $stderrLog
Set-Content -LiteralPath $pidFile -Value $proc.Id -Encoding ASCII
Start-Sleep -Seconds 2

$url = "http://127.0.0.1:$Port/"
try {
    $response = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 8
    if ($response.StatusCode -ne 200) { throw "Unexpected HTTP status $($response.StatusCode)" }
    Write-Host ''
    Write-Host "LOCAL SERVER RUNNING: $url" -ForegroundColor Green
    Write-Host "HTTP STATUS: $($response.StatusCode)" -ForegroundColor Green
    Write-Host "Server PID: $($proc.Id)" -ForegroundColor DarkGray
    Write-Host "Diagnostic report: $reportPath" -ForegroundColor Cyan
    Write-Host 'Opening browser...' -ForegroundColor Cyan
    Start-Process $url
    Write-Host ''
    Write-Host 'TEST THESE IN THE BROWSER:' -ForegroundColor Yellow
    Write-Host '1) Press W, A, S, D. Does the craft move?'
    Write-Host '2) Click AUTO FLY. Does speed rise above zero and does it follow a route?'
    Write-Host '3) Switch JET / UFO / GLIDER. Does the visible vehicle actually change?'
    Write-Host '4) Move the mouse. Does the vehicle/camera respond?'
    Write-Host '5) Press F12 > Console. Copy any red errors.'
    Write-Host ''
    Write-Host 'To stop the local server, run:' -ForegroundColor Cyan
    Write-Host "`$p = Get-Content '$pidFile'; Stop-Process -Id `$p -Force"
} catch {
    Write-Host "LOCAL SERVER FAILED: $($_.Exception.Message)" -ForegroundColor Red
    if (Test-Path $stderrLog) { Get-Content $stderrLog -Tail 30 }
    exit 1
}
