# Run once on a trusted computer with JDK keytool and authenticated GitHub CLI.
# A repository secret stores the encrypted signing key; keep an offline backup.
$ErrorActionPreference = "Stop"
$Repo = "Snow-shino/Era"
gh auth status
if ($LASTEXITCODE -ne 0) { throw "Sign in using gh auth login first." }
$keyDir = Join-Path $HOME ".era-signing"
$key = Join-Path $keyDir "era-signing.p12"
$passwordFile = Join-Path $keyDir "password.txt"
New-Item -ItemType Directory -Force -Path $keyDir | Out-Null
if ((Test-Path $key) -xor (Test-Path $passwordFile)) { throw "Incomplete signing backup. Restore both files before proceeding." }
$remote = gh secret list --repo $Repo --json name | ConvertFrom-Json
if ($LASTEXITCODE -ne 0) { throw "Could not verify existing repository secrets." }
$existing = @($remote | Where-Object { $_.name -in @("ERA_ANDROID_KEYSTORE","ERA_ANDROID_KEYSTORE_PASSWORD") }).Count
if ($existing -gt 0) { throw "Signing secrets already exist. Do not overwrite them: use the existing key or restore its private backup." }
if (!(Test-Path $key)) {
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    $bytes = New-Object byte[] 24
    $rng.GetBytes($bytes)
    $password = [Convert]::ToBase64String($bytes)
    $rng.Dispose()
    $password | Set-Content -NoNewline -Encoding ascii $passwordFile
    # Read the password from a file rather than passing it as a command argument.
    keytool -genkeypair -storetype PKCS12 -keystore $key -storepass:file $passwordFile -alias era -keyalg RSA -keysize 3072 -validity 10000 -dname "CN=Era Android"
    if ($LASTEXITCODE -ne 0) { throw "Key creation failed; inspect your private signing folder." }
}
# Never print the key or password.
[Convert]::ToBase64String([IO.File]::ReadAllBytes($key)) | gh secret set ERA_ANDROID_KEYSTORE --repo $Repo
if ($LASTEXITCODE -ne 0) { throw "Could not set keystore secret." }
(Get-Content -Raw $passwordFile).Trim() | gh secret set ERA_ANDROID_KEYSTORE_PASSWORD --repo $Repo
if ($LASTEXITCODE -ne 0) { throw "Could not set password secret." }
Write-Host "Signing secrets configured. Keep both files in your private signing folder backed up and never commit them."
