param([int]$porta = 8080)
# Servidor local do jogo + ponte para a IA do OpenCode (Qwen4).
# Uso:  powershell -ExecutionPolicy Bypass -File servidor.ps1
# Jogo: http://localhost:8080  |  Ctrl+C encerra.
# A rota POST /gm repassa o prompt ao modelo padrao do OpenCode (Qwen4) via API local.
# A senha do servico fica em ~/.config/opencode/service.json e nunca sai desta maquina.

$raiz = $PSScriptRoot
$serviceJson = Join-Path $env:USERPROFILE ".config\opencode\service.json"
$cli = Get-ChildItem "$env:APPDATA\ai.opencode.desktop\cli\*\opencode-cli.exe" -ErrorAction SilentlyContinue |
  Sort-Object FullName -Descending | Select-Object -First 1 -ExpandProperty FullName
$script:baseUrl = $null

$tipos = @{
  ".html" = "text/html; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".js"   = "application/javascript; charset=utf-8"
  ".json" = "application/json; charset=utf-8"
  ".svg"  = "image/svg+xml"
  ".png"  = "image/png"
  ".jpg"  = "image/jpeg"
  ".ico"  = "image/x-icon"
}

function Enviar-Json($res, $codigo, $obj) {
  $res.StatusCode = $codigo
  $res.ContentType = "application/json; charset=utf-8"
  $b = [Text.Encoding]::UTF8.GetBytes(($obj | ConvertTo-Json -Compress -Depth 6))
  $res.ContentLength64 = $b.Length
  $res.OutputStream.Write($b, 0, $b.Length)
}

function Get-OpencodeUrl {
  if (-not $cli) { return $null }
  try {
    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = $cli
    $psi.Arguments = "service status"
    $psi.WorkingDirectory = $env:USERPROFILE
    $psi.UseShellExecute = $false
    $psi.CreateNoWindow = $true
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true
    $p = [System.Diagnostics.Process]::Start($psi)
    $out = $p.StandardOutput.ReadToEnd().Trim()
    $p.WaitForExit(15000) | Out-Null
    if ($out -match '^https?://\S+') { return $Matches[0].TrimEnd('/') }
  } catch {}
  return $null
}

function Invocar-Mestre($corpo) {
  if (-not (Test-Path $serviceJson)) {
    return @{ codigo = 503; obj = @{ message = "OpenCode nao encontrado nesta maquina (service.json ausente). Abra o aplicativo OpenCode ou configure outra IA." } }
  }
  $senha = (Get-Content $serviceJson -Raw | ConvertFrom-Json).password
  $b64 = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes("opencode:" + $senha))
  $headers = @{ Authorization = "Basic " + $b64 }
  $json = $corpo | ConvertTo-Json -Compress -Depth 6
  if ($json.Length -gt 400000) { return @{ codigo = 413; obj = @{ message = "Prompt grande demais." } } }
  $bytes = [Text.Encoding]::UTF8.GetBytes($json)

  for ($tentativa = 1; $tentativa -le 4; $tentativa++) {
    if (-not $script:baseUrl) { $script:baseUrl = Get-OpencodeUrl }
    if (-not $script:baseUrl) {
      return @{ codigo = 503; obj = @{ message = "Servico do OpenCode nao esta rodando. Abra o aplicativo OpenCode e tente de novo." } }
    }
    try {
      $resp = Invoke-WebRequest -UseBasicParsing -Method Post -Uri ($script:baseUrl + "/api/experimental/generate/text") `
        -Headers $headers -ContentType "application/json; charset=utf-8" -Body $bytes -TimeoutSec 300
      # Decodifica como UTF-8 manualmente: o PS 5.1 assume Latin-1 quando a resposta nao declara charset.
      $bruto = [Text.Encoding]::UTF8.GetString($resp.RawContentStream.ToArray())
      return @{ codigo = 200; bruto = $bruto }
    } catch {
      $status = 0
      $detalhe = $_.Exception.Message
      if ($_.Exception.Response) {
        $status = [int]$_.Exception.Response.StatusCode
        try {
          $sr = New-Object IO.StreamReader($_.Exception.Response.GetResponseStream())
          $errJson = $sr.ReadToEnd() | ConvertFrom-Json
          if ($errJson.message) { $detalhe = $errJson.message }
        } catch {}
      }
      if ($tentativa -eq 1 -and ($status -eq 401 -or $status -eq 0)) {
        $script:baseUrl = Get-OpencodeUrl   # servico pode ter reiniciado em outra porta
        continue
      }
      if ($status -eq 503 -and $tentativa -lt 4) {
        Start-Sleep -Seconds (5 * $tentativa)   # 503 = servico de IA ocupado; espera e tenta de novo
        continue
      }
      return @{ codigo = 502; obj = @{ message = "Falha ao falar com o OpenCode (" + $status + "): " + $detalhe } }
    }
  }
}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$porta/")
try { $listener.Start() } catch {
  Write-Host "Nao foi possivel iniciar na porta $porta. Ela ja pode estar em uso." -ForegroundColor Red
  exit 1
}
$script:baseUrl = Get-OpencodeUrl
Write-Host "=== Cronicas do Reino ==="
Write-Host "Jogo disponivel em:  http://localhost:$porta" -ForegroundColor Green
if ($script:baseUrl) { Write-Host "Mestre de IA: Qwen4 via OpenCode ($script:baseUrl) - ponte /gm ativa" -ForegroundColor Green }
else { Write-Host "AVISO: servico do OpenCode nao detectado; o jogo avisara ao tentar usar a IA." -ForegroundColor Yellow }
Write-Host "Pressione Ctrl+C para encerrar.`n"
if (-not $env:OPENCODE) { try { Start-Process "http://localhost:$porta" } catch {} }  # abre o navegador quando o usuario inicia

try {
  while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    $req = $ctx.Request
    $res = $ctx.Response
    try {
      $caminho = [Uri]::UnescapeDataString($req.Url.AbsolutePath)

      # ---- Ponte para a IA do OpenCode ----
      if ($req.HttpMethod -eq "POST" -and $caminho -eq "/gm") {
        try {
          $reader = New-Object IO.StreamReader($req.InputStream, [Text.Encoding]::UTF8)
          $corpo = $reader.ReadToEnd() | ConvertFrom-Json
          if (-not $corpo.prompt) {
            Enviar-Json $res 400 @{ message = "Campo 'prompt' obrigatorio." }
          } else {
            $r = Invocar-Mestre $corpo
            if ($r.bruto) {
              $res.StatusCode = 200
              $res.ContentType = "application/json; charset=utf-8"
              $b = [Text.Encoding]::UTF8.GetBytes($r.bruto)
              $res.ContentLength64 = $b.Length
              $res.OutputStream.Write($b, 0, $b.Length)
            } else {
              Enviar-Json $res $r.codigo $r.obj
            }
          }
        } catch {
          Enviar-Json $res 500 @{ message = ("Erro na ponte /gm: " + $_.Exception.Message) }
        }
        continue
      }

      # ---- Arquivos estaticos ----
      if ($caminho -eq "/") { $caminho = "/index.html" }
      $arquivo = [IO.Path]::GetFullPath((Join-Path $raiz $caminho.TrimStart("/")))
      if ($arquivo.StartsWith($raiz) -and (Test-Path $arquivo -PathType Leaf)) {
        $ext = [IO.Path]::GetExtension($arquivo).ToLower()
        $res.ContentType = if ($tipos.ContainsKey($ext)) { $tipos[$ext] } else { "application/octet-stream" }
        $bytes = [IO.File]::ReadAllBytes($arquivo)
        $res.StatusCode = 200
        $res.ContentLength64 = $bytes.Length
        $res.OutputStream.Write($bytes, 0, $bytes.Length)
      } else {
        $res.StatusCode = 404
        $b = [Text.Encoding]::UTF8.GetBytes("404 - pagina nao encontrada")
        $res.OutputStream.Write($b, 0, $b.Length)
      }
    } catch {
      $res.StatusCode = 500
    } finally {
      $res.Close()
    }
  }
} finally {
  $listener.Stop()
  $listener.Close()
}
