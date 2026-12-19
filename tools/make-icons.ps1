# ===== ホーム画面用アイコンを作るスクリプト =====
# Windows に最初から入っている絵を描く機能（System.Drawing）を使って、
# icons/icon-180.png・icon-192.png・icon-512.png を作る。
#
# 使い方（hiori フォルダで PowerShell を開いて）:
#   powershell -ExecutionPolicy Bypass -File tools\make-icons.ps1
#
# 絵：背景はタイトル画面と同じ色（上 #f6d79a → 下 #e9a86f）、
#     真ん中に2枚の三角の紙を重ねた、6つの角の紙の星。

Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot
$out  = Join-Path $root 'icons'
New-Item -ItemType Directory -Force $out | Out-Null

function New-Color($hex) { [System.Drawing.ColorTranslator]::FromHtml($hex) }

# 中心 (cx,cy)・半径 r・向き（度）から三角形の3つの角の位置を作る
function Get-Triangle([double]$cx, [double]$cy, [double]$r, [double]$deg) {
  $pts = @()
  foreach ($i in 0..2) {
    $a = ($deg + $i * 120) * [Math]::PI / 180
    $pts += New-Object System.Drawing.PointF ([float]($cx + $r * [Math]::Cos($a))), ([float]($cy + $r * [Math]::Sin($a)))
  }
  ,$pts
}

function New-Icon([int]$size) {
  $bmp = New-Object System.Drawing.Bitmap $size, $size
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias

  # 背景（タイトル画面と同じ、上から下へのグラデーション）
  $rect = New-Object System.Drawing.Rectangle 0, 0, $size, $size
  $bg = New-Object System.Drawing.Drawing2D.LinearGradientBrush $rect, (New-Color '#f6d79a'), (New-Color '#e9a86f'), 90
  $g.FillRectangle($bg, $rect)

  $c = $size / 2
  $r = $size * 0.36            # 星の大きさ
  $lw = [float]($size / 64)    # 線の太さ
  $line = New-Object System.Drawing.Pen (New-Color '#8a7a62'), $lw
  $line.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
  $shadow = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(50, 74, 44, 24))
  $off = $size * 0.02

  $back  = Get-Triangle $c $c $r 90     # 下向きの三角（奥の紙）
  $front = Get-Triangle $c $c $r -90    # 上向きの三角（手前の紙）

  # 影
  foreach ($t in @($back, $front)) {
    $s = $t | ForEach-Object { New-Object System.Drawing.PointF ($_.X + $off), ($_.Y + $off) }
    $g.FillPolygon($shadow, [System.Drawing.PointF[]]$s)
  }
  # 奥の紙（少し濃い色）→ 手前の紙（白っぽい色）
  $g.FillPolygon((New-Object System.Drawing.SolidBrush (New-Color '#efe4cc')), [System.Drawing.PointF[]]$back)
  $g.DrawPolygon($line, [System.Drawing.PointF[]]$back)
  $g.FillPolygon((New-Object System.Drawing.SolidBrush (New-Color '#fbfaf6')), [System.Drawing.PointF[]]$front)
  $g.DrawPolygon($line, [System.Drawing.PointF[]]$front)

  # 紙の折り目（手前の紙の中心から角へ、うすい線）
  $fold = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(70, 138, 122, 98)), ([float]($lw * 0.6))
  foreach ($p in $front) { $g.DrawLine($fold, [float]$c, [float]$c, $p.X, $p.Y) }

  $path = Join-Path $out "icon-$size.png"
  $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose()
  Write-Output "作成: $path"
}

foreach ($s in 180, 192, 512) { New-Icon $s }
