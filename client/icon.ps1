# Draws jade.ico: a bowling pin and a road in the colors of Neon Alley, in the sizes that Windows wants.
param([string]$Out = (Join-Path $PSScriptRoot 'jade.ico'))
Add-Type -AssemblyName System.Drawing
function New-Face([int]$n) {
  $b = New-Object Drawing.Bitmap $n, $n, ([Drawing.Imaging.PixelFormat]::Format32bppArgb); $g = [Drawing.Graphics]::FromImage($b); $g.SmoothingMode = 'AntiAlias'; $g.PixelOffsetMode = 'HighQuality'; $g.ScaleTransform($n / 256.0, $n / 256.0)
  $p = New-Object Drawing.Drawing2D.GraphicsPath; $r = 112; $p.AddArc(4, 4, $r, $r, 180, 90); $p.AddArc(252 - $r, 4, $r, $r, 270, 90); $p.AddArc(252 - $r, 252 - $r, $r, $r, 0, 90); $p.AddArc(4, 252 - $r, $r, $r, 90, 90); $p.CloseFigure()
  $f = New-Object Drawing.Drawing2D.LinearGradientBrush (New-Object Drawing.Rectangle 0, 0, 256, 256), ([Drawing.Color]::FromArgb(104, 28, 150)), ([Drawing.Color]::FromArgb(16, 12, 44)), 65; $g.FillPath($f, $p); $g.SetClip($p)
  $sun = New-Object Drawing.Drawing2D.LinearGradientBrush (New-Object Drawing.Rectangle 60, 40, 136, 140), ([Drawing.Color]::FromArgb(255, 196, 92)), ([Drawing.Color]::FromArgb(255, 62, 150)), 90; $g.FillEllipse($sun, 64, 44, 128, 128)
  $g.FillRectangle((New-Object Drawing.SolidBrush ([Drawing.Color]::FromArgb(22, 14, 54))), 0, 140, 256, 116)
  $g.FillPolygon((New-Object Drawing.SolidBrush ([Drawing.Color]::FromArgb(48, 214, 200))), [Drawing.PointF[]]@((New-Object Drawing.PointF 116, 140), (New-Object Drawing.PointF 140, 140), (New-Object Drawing.PointF 222, 256), (New-Object Drawing.PointF 34, 256)))
  $g.FillPolygon((New-Object Drawing.SolidBrush ([Drawing.Color]::FromArgb(30, 24, 66))), [Drawing.PointF[]]@((New-Object Drawing.PointF 119, 140), (New-Object Drawing.PointF 137, 140), (New-Object Drawing.PointF 204, 256), (New-Object Drawing.PointF 52, 256)))
  $w = New-Object Drawing.SolidBrush ([Drawing.Color]::White); foreach ($q in @(@(152, 3, 166, 5), @(178, 7, 200, 10), @(216, 12, 256, 18))) { $g.FillPolygon($w, [Drawing.PointF[]]@((New-Object Drawing.PointF (128 - $q[1] / 2), $q[0]), (New-Object Drawing.PointF (128 + $q[1] / 2), $q[0]), (New-Object Drawing.PointF (128 + $q[3] / 2), $q[2]), (New-Object Drawing.PointF (128 - $q[3] / 2), $q[2]))) }
  $g.Dispose(); $b
}
$all = foreach ($n in 16, 24, 32, 48, 256) {
  $b = New-Face $n; $m = New-Object IO.MemoryStream
  if ($n -eq 256) { $b.Save($m, [Drawing.Imaging.ImageFormat]::Png) } else {
    $w = New-Object IO.BinaryWriter $m; $mask = [int]([Math]::Ceiling($n / 32.0)) * 4 * $n; $w.Write([int]40); $w.Write([int]$n); $w.Write([int]($n * 2)); $w.Write([int16]1); $w.Write([int16]32); $w.Write([int]0); $w.Write([int]($n * $n * 4 + $mask)); 1..4 | ForEach-Object { $w.Write([int]0) }
    for ($y = $n - 1; $y -ge 0; $y--) { for ($x = 0; $x -lt $n; $x++) { $c = $b.GetPixel($x, $y); $w.Write([byte[]]@($c.B, $c.G, $c.R, $c.A)) } }; $w.Write((New-Object byte[] $mask)); $w.Flush() }
  [pscustomobject]@{ n = $n; d = $m.ToArray() }
}
$m = New-Object IO.MemoryStream; $w = New-Object IO.BinaryWriter $m; $w.Write([int16]0); $w.Write([int16]1); $w.Write([int16]$all.Count); $at = 6 + 16 * $all.Count
foreach ($i in $all) { $s = [byte]($i.n % 256); $w.Write([byte[]]@($s, $s, 0, 0)); $w.Write([int16]1); $w.Write([int16]32); $w.Write([int]$i.d.Length); $w.Write([int]$at); $at += $i.d.Length }; foreach ($i in $all) { $w.Write($i.d) }
$w.Flush(); [IO.File]::WriteAllBytes($Out, $m.ToArray())
