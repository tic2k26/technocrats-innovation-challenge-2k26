# resize_icons.ps1
param (
    [string]$srcImage = "assets/app-icon.png",
    [string]$resDir = "android/app/src/main/res"
)

Add-Type -AssemblyName System.Drawing

function Resize-Icon {
    param (
        [string]$Bucket,
        [int]$Size
    )
    $bucketDir = Join-Path $resDir "mipmap-$Bucket"
    $destPath1 = Join-Path $bucketDir "ic_launcher.png"
    $destPath2 = Join-Path $bucketDir "ic_launcher_round.png"
    
    $src = [System.Drawing.Image]::FromFile((Resolve-Path $srcImage))
    $bmp = new-object System.Drawing.Bitmap($Size, $Size)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    
    # Highest quality settings
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
    
    $g.DrawImage($src, 0, 0, $Size, $Size)
    
    # Save to both name variants
    $bmp.Save($destPath1, [System.Drawing.Imaging.ImageFormat]::Png)
    # Re-save or copy for round naming convention
    Copy-Item $destPath1 $destPath2 -Force
    
    $g.Dispose()
    $bmp.Dispose()
    $src.Dispose()
    
    Write-Host "✅ Generated $Size x $Size for mipmap-$Bucket"
}

# Android Standard Mipmap Sizes (px)
Resize-Icon "mdpi" 48
Resize-Icon "hdpi" 72
Resize-Icon "xhdpi" 96
Resize-Icon "xxhdpi" 144
Resize-Icon "xxxhdpi" 192

Write-Host "🚀 Icons successfully generated and normalized."
