$ErrorActionPreference = "Stop"

$baseUrl = "http://localhost:8081/api/v1/ratelimit/check"
$healthUrl = "http://localhost:8081/api/v1/health"

try {
    Invoke-RestMethod -Uri $healthUrl -Method Get | Out-Null
}
catch {
    throw "FLUXION is not reachable at $healthUrl. Start it in Redis mode first."
}

function Invoke-ConcurrencyCase {
    param(
        [Parameter(Mandatory = $true)][string]$Algorithm,
        [Parameter(Mandatory = $true)][string]$ClientId
    )

    $jobs = 1..10 | ForEach-Object {
        Start-Job -ArgumentList $Algorithm, $ClientId, $baseUrl -ScriptBlock {
            param($Algorithm, $ClientId, $BaseUrl)

            if ($Algorithm -eq "sliding-window") {
                $request = @{
                    clientId = $ClientId
                    endpoint = "/api/concurrent"
                    algorithm = "sliding-window"
                    limit = 100
                    windowMs = 60000
                }
            }
            else {
                $request = @{
                    clientId = $ClientId
                    endpoint = "/api/concurrent"
                    algorithm = "token-bucket"
                    capacity = 100
                    refillRate = 0
                }
            }

            $body = $request | ConvertTo-Json -Compress
            $allowed = 0
            $rejected = 0
            $errors = 0

            for ($i = 1; $i -le 100; $i++) {
                try {
                    Invoke-WebRequest -UseBasicParsing `
                        -Uri $BaseUrl `
                        -Method POST `
                        -ContentType "application/json" `
                        -Body $body | Out-Null
                    $allowed++
                }
                catch {
                    $status = 0
                    if ($_.Exception.Response) {
                        try {
                            $status = [int]$_.Exception.Response.StatusCode
                        }
                        catch {
                            $status = 0
                        }
                    }

                    if ($status -eq 429) {
                        $rejected++
                    }
                    else {
                        $errors++
                    }
                }
            }

            [PSCustomObject]@{
                Allowed = $allowed
                Rejected = $rejected
                Errors = $errors
            }
        }
    }

    try {
        $results = $jobs | Wait-Job | Receive-Job
    }
    finally {
        $jobs | Remove-Job -Force -ErrorAction SilentlyContinue
    }

    $allowedTotal = ($results | Measure-Object Allowed -Sum).Sum
    $rejectedTotal = ($results | Measure-Object Rejected -Sum).Sum
    $errorTotal = ($results | Measure-Object Errors -Sum).Sum

    [PSCustomObject]@{
        Algorithm = $Algorithm
        Allowed = [int]$allowedTotal
        Rejected = [int]$rejectedTotal
        Errors = [int]$errorTotal
        Passed = ([int]$allowedTotal -eq 100 -and
                  [int]$rejectedTotal -eq 900 -and
                  [int]$errorTotal -eq 0)
    }
}

$runId = [Guid]::NewGuid().ToString("N")
$results = @(
    Invoke-ConcurrencyCase -Algorithm "token-bucket" -ClientId "fluxion-token-$runId"
    Invoke-ConcurrencyCase -Algorithm "sliding-window" -ClientId "fluxion-sliding-$runId"
)

$results | Format-Table -AutoSize

if ($results | Where-Object { -not $_.Passed }) {
    throw "One or more Redis concurrency cases did not match the expected result."
}

Write-Host "Both Redis concurrency cases passed." -ForegroundColor Green
