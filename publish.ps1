# 一键发布：同步工作目录到 Git 仓库副本 -> 提交 -> 推送
# 用法： .\publish.ps1 "提交说明"
# 不传提交说明时使用默认信息并附带时间戳

param(
    [string]$Message
)

$ErrorActionPreference = 'Stop'

$Source = $PSScriptRoot
$Repo   = 'D:\Programs\PortableGit\works\Portfolio'
$Git    = 'D:\Programs\PortableGit\cmd\git.exe'
$UserName = 'Wang-Monster'
$UserEmail = 'changyifengwu@gmail.com'

if (-not (Test-Path -LiteralPath $Repo)) {
    throw "仓库目录不存在：$Repo"
}
if (-not (Test-Path -LiteralPath $Git)) {
    throw "Git 可执行文件不存在：$Git"
}

function Invoke-Git {
    param([Parameter(ValueFromRemainingArguments = $true)][string[]]$GitArgs)
    & $Git @GitArgs
    if ($LASTEXITCODE -ne 0) {
        throw "git $($GitArgs -join ' ') 执行失败（退出码 $LASTEXITCODE）"
    }
}

# 1. 同步文件（排除 .git、PyCharm 配置、本地运维依赖与工作记忆目录；robocopy 退出码 0-7 均为成功）
robocopy $Source $Repo /MIR /XD '.git' '.idea' 'pkgs' '.workbuddy' /XF 'Thumbs.db' /R:1 /W:1 /NFL /NDL /NJH /NP | Out-Null
if ($LASTEXITCODE -ge 8) {
    throw "文件同步失败，robocopy 退出码：$LASTEXITCODE"
}
Write-Host '[1/3] 文件同步完成' -ForegroundColor Green

# 2. 提交
Set-Location -LiteralPath $Repo
Invoke-Git config user.name $UserName
Invoke-Git config user.email $UserEmail
Invoke-Git add -A
if ([string]::IsNullOrWhiteSpace($Message)) {
    $Message = 'Update site ' + (Get-Date -Format 'yyyy-MM-dd HH:mm')
}
$changes = & $Git status --porcelain
if (-not $changes) {
    Write-Host '[2/3] 没有检测到改动，跳过提交与推送' -ForegroundColor Yellow
    return
}
Invoke-Git commit -m $Message
Write-Host '[2/3] 提交完成' -ForegroundColor Green

# 3. 推送（网络抖动时自动重试，最多 3 次）
$pushed = $false
for ($try = 1; $try -le 3; $try++) {
    & $Git push origin main
    if ($LASTEXITCODE -eq 0) { $pushed = $true; break }
    Write-Host "推送失败，第 $try 次重试..." -ForegroundColor Yellow
    Start-Sleep -Seconds 5
}
if (-not $pushed) { throw '推送连续失败，请检查网络后重试' }
Write-Host '[3/3] 已推送到 GitHub' -ForegroundColor Green
