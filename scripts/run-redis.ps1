$ErrorActionPreference = "Stop"
$repoRoot = Split-Path -Parent $PSScriptRoot
Set-Location (Join-Path $repoRoot "backend")
$env:RATE_LIMITER_STORAGE = "redis"
mvn spring-boot:run
