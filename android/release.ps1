# Windows only. The first release is already signed. Never generate a replacement key.
[CmdletBinding()]
param(
    [ValidateSet('Build', 'Backup', 'Restore', 'Check')][string]$Action = 'Build',
    [string]$BackupPath
)
$ErrorActionPreference = 'Stop'
if ($env:OS -ne 'Windows_NT') { throw 'Windows DPAPI is required.' }
$dir = Join-Path $env:LOCALAPPDATA 'ParaZovet\Signing'
$key = Join-Path $dir 'ru.parazovet.app.p12'
$secret = Join-Path $dir 'password.dpapi'
$certificate = 'A19F643710E877E596AF4CD889ABDC36AE186BA9ED4871A8FF64F8B8094776DF'
$tool = if ($env:JAVA_HOME) { Join-Path $env:JAVA_HOME 'bin\keytool.exe' } else { (Get-Command keytool.exe).Source }
if (!(Test-Path -LiteralPath $tool)) { throw 'Set JAVA_HOME to your JDK.' }

function Assert-ParaZovetKey([string]$Path, [string]$Variable) {
    $info = & $tool '-J-Duser.language=en' '-J-Duser.country=US' -list -keystore $Path -storetype PKCS12 -alias parazovet -storepass:env $Variable
    if ($LASTEXITCODE -or !($info -match 'PrivateKeyEntry') -or !(($info -join '').Replace(':','').Contains($certificate))) {
        throw 'The password or certificate does not match the first release. No new key will be created.'
    }
}

try {
    if ($Action -eq 'Restore') {
        if (Test-Path -LiteralPath $dir) { throw 'Signing directory already exists. Restore only on a new Windows profile.' }
        if (!$BackupPath -or !(Test-Path -LiteralPath $BackupPath -PathType Leaf)) { throw 'Select the original encrypted .p12 backup.' }
        $secure = Read-Host 'Backup password' -AsSecureString
        $env:PZ_STORE_PASSWORD = [Net.NetworkCredential]::new('', $secure).Password
        Assert-ParaZovetKey $BackupPath PZ_STORE_PASSWORD
        New-Item -ItemType Directory -Path $dir | Out-Null
        $sid = [Security.Principal.WindowsIdentity]::GetCurrent().User.Value
        & icacls.exe $dir /inheritance:r /grant:r ('*' + $sid + ':(OI)(CI)F') | Out-Null
        if ($LASTEXITCODE) { throw 'Cannot restrict access to signing directory.' }
        Copy-Item -LiteralPath $BackupPath -Destination $key
        ConvertFrom-SecureString $secure | Set-Content -LiteralPath $secret -Encoding Ascii
    }
    $secure = ConvertTo-SecureString (Get-Content -LiteralPath $secret -Raw).Trim()
    $env:PZ_STORE_PASSWORD = [Net.NetworkCredential]::new('', $secure).Password
    Assert-ParaZovetKey $key PZ_STORE_PASSWORD
    Write-Output "Certificate verified $certificate"

    if ($Action -eq 'Backup') {
        if (!$BackupPath) {
            Add-Type -AssemblyName System.Windows.Forms
            $dialog = New-Object System.Windows.Forms.SaveFileDialog
            try {
                $dialog.Title = 'Select private offline storage. Never share this file.'
                $dialog.Filter = 'Encrypted signing key (*.p12)|*.p12'
                $dialog.FileName = 'ParaZovet-private-keep-offline.p12'
                if ($dialog.ShowDialog() -ne [System.Windows.Forms.DialogResult]::OK) { return }
                $BackupPath = $dialog.FileName
            } finally { $dialog.Dispose() }
        }
        $repo = [IO.Path]::GetFullPath((Split-Path -Parent $PSScriptRoot)) + '\'
        if ($BackupPath -notmatch '^[A-Za-z]:[\\/].+\.p12$' -or (Test-Path -LiteralPath $BackupPath) -or
            [IO.Path]::GetFullPath($BackupPath).StartsWith($repo, [StringComparison]::OrdinalIgnoreCase)) {
            throw 'Supply a new .p12 path outside this project, on offline storage.'
        }
        $pass = Read-Host 'New backup password (at least 12 characters)' -AsSecureString
        $confirm = Read-Host 'Repeat backup password' -AsSecureString
        $env:PZ_BACKUP_PASSWORD = [Net.NetworkCredential]::new('', $pass).Password
        if ($pass.Length -lt 12 -or $env:PZ_BACKUP_PASSWORD -cne [Net.NetworkCredential]::new('', $confirm).Password) {
            throw 'Passwords differ or too short. No backup written.'
        }
        & $tool -importkeystore -srckeystore $key -srcstoretype PKCS12 -srcalias parazovet -srcstorepass:env PZ_STORE_PASSWORD -destkeystore $BackupPath -deststoretype PKCS12 -deststorepass:env PZ_BACKUP_PASSWORD -destkeypass:env PZ_BACKUP_PASSWORD
        if ($LASTEXITCODE) { throw 'Encrypted backup failed.' }
        Assert-ParaZovetKey $BackupPath PZ_BACKUP_PASSWORD
        Write-Output 'Encrypted backup verified. Keep the password in a separate safe place.'
    }
    if ($Action -eq 'Build') {
        $env:PZ_KEY_PASSWORD = $env:PZ_STORE_PASSWORD
        $env:PZ_KEYSTORE = $key
        Push-Location $PSScriptRoot
        try {
            & .\gradlew.bat --no-daemon --no-configuration-cache :app:assembleRelease
            if ($LASTEXITCODE) { throw 'Release build failed.' }
            $signer = Join-Path $env:ANDROID_HOME 'build-tools\36.0.0\apksigner.bat'
            $result = & $signer verify --verbose --print-certs 'app\build\outputs\apk\release\app-release.apk'
            if ($LASTEXITCODE -or !($result -match $certificate)) { throw 'APK verification failed.' }
            $result
        } finally { Pop-Location }
    }
} finally {
    $env:PZ_STORE_PASSWORD = $null
    $env:PZ_KEY_PASSWORD = $null
    $env:PZ_BACKUP_PASSWORD = $null
    $env:PZ_KEYSTORE = $null
}
