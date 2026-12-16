param(
    [int]$Port = 8765,
    [string]$Root = $PSScriptRoot
)

$listener = New-Object System.Net.HttpListener
$prefix = "http://localhost:$Port/"
$listener.Prefixes.Add($prefix)
$listener.Start()
Write-Output "StarWishPrince local preview running at $prefix"

$visitorFile = Join-Path $Root "visitors.json"
if (-not (Test-Path $visitorFile)) {
    '{"totalVisitors":128,"todayVisitors":14}' | Set-Content -Path $visitorFile -Encoding UTF8
}

$mimeTypes = @{
    ".html" = "text/html; charset=utf-8"
    ".js"   = "application/javascript; charset=utf-8"
    ".css"  = "text/css; charset=utf-8"
    ".json" = "application/json; charset=utf-8"
    ".csv"  = "text/csv; charset=utf-8"
    ".svg"  = "image/svg+xml"
    ".png"  = "image/png"
    ".ico"  = "image/x-icon"
}

try {
    while ($listener.IsListening) {
        $context = $listener.GetContext()
        $reqPath = $context.Request.Url.AbsolutePath.TrimStart('/')
        $method = $context.Request.HttpMethod
        $response = $context.Response

        if ($reqPath -eq "api/visitors") {
            $data = Get-Content -Path $visitorFile -Raw -Encoding UTF8 | ConvertFrom-Json
            if ($method -eq "POST") {
                $data.totalVisitors = [int]$data.totalVisitors + 1
                $data.todayVisitors = [int]$data.todayVisitors + 1
                ($data | ConvertTo-Json -Compress) | Set-Content -Path $visitorFile -Encoding UTF8
            }
            $json = $data | ConvertTo-Json -Compress
            $bytes = [System.Text.Encoding]::UTF8.GetBytes($json)
            $response.ContentType = "application/json; charset=utf-8"
            $response.ContentLength64 = $bytes.Length
            $response.OutputStream.Write($bytes, 0, $bytes.Length)
            $response.OutputStream.Close()
            continue
        }

        if ([string]::IsNullOrEmpty($reqPath)) { $reqPath = "index.html" }
        $fullPath = Join-Path $Root $reqPath

        if (Test-Path $fullPath -PathType Leaf) {
            $ext = [System.IO.Path]::GetExtension($fullPath).ToLowerInvariant()
            $response.ContentType = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { "application/octet-stream" }
            $bytes = [System.IO.File]::ReadAllBytes($fullPath)
            $response.ContentLength64 = $bytes.Length
            $response.OutputStream.Write($bytes, 0, $bytes.Length)
        } else {
            $response.StatusCode = 404
            $msg = [System.Text.Encoding]::UTF8.GetBytes("Not Found")
            $response.OutputStream.Write($msg, 0, $msg.Length)
        }

        $response.OutputStream.Close()
    }
} finally {
    $listener.Stop()
}
