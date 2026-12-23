$ErrorActionPreference = "Stop"
$repoRoot = Split-Path -Parent $PSScriptRoot
Set-Location (Join-Path $repoRoot "backend")
$env:RATE_LIMITER_STORAGE = "memory"
mvn spring-boot:run
