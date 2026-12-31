# SGC Songs: opens the packaged app twice and checks that only one copy stays, with Companion's port still open.
# Run by release-windows.yml for test builds.
$ErrorActionPreference = "Stop"
$exe = (Get-ChildItem "dist/win-unpacked/*.exe" | Sort-Object Length -Descending | Select-Object -First 1).FullName
$name = [IO.Path]::GetFileNameWithoutExtension($exe)
$folder = "$env:APPDATA\FreeShow"
New-Item -ItemType Directory -Force $folder | Out-Null
'{"initialized":true,"serverData":{"companion":{"enabled":true}}}' | Set-Content "$folder\settings.json" -Encoding ascii

# The app also starts its own exe with a script, as a helper for Spotify (spotify.ts). That isn't a second copy.
function Copies {
    $all = @(Get-CimInstance Win32_Process -Filter "Name='$name.exe'")
    @($all | Where-Object { $_.CommandLine -notmatch '--type=|\.js' -and $_.ParentProcessId -notin $all.ProcessId })
}
function PortOwner { (Get-NetTCPConnection -State Listen -LocalPort 5505 -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess }
function WaitFor($what, $seconds, $test) {
    $end = (Get-Date).AddSeconds($seconds)
    while ((Get-Date) -lt $end) { if (& $test) { Write-Host "ok: $what"; return }; Start-Sleep -Milliseconds 500 }
    Write-Host "copies: $((Copies).ProcessId -join ', '); port 5505: $(PortOwner)"
    Get-CimInstance Win32_Process -Filter "Name='$name.exe'" | ForEach-Object { Write-Host "$($_.ProcessId) from $($_.ParentProcessId): $($_.CommandLine)" }
    throw "failed: $what"
}

$first = Start-Process $exe -PassThru
WaitFor "the first copy opens port 5505" 90 { (PortOwner) -eq $first.Id }

Start-Sleep 5
Get-CimInstance Win32_Process -Filter "Name='$name.exe'" | Where-Object { $_.CommandLine -notmatch '--type=' } | ForEach-Object { Write-Host "running before the second start: $($_.ProcessId) from $($_.ParentProcessId): $($_.CommandLine)" }

$second = Start-Process $exe -PassThru
WaitFor "a second copy stops by itself" 30 { $second.HasExited }
Start-Sleep 5
WaitFor "the first copy is the only one and keeps the port" 5 { (Copies).Count -eq 1 -and (PortOwner) -eq $first.Id }

# opened again while it's closing: a new copy takes over
$first.CloseMainWindow() | Out-Null
WaitFor "the first copy starts closing" 30 { -not (PortOwner) }
$stillClosing = -not $first.HasExited
Start-Process $exe | Out-Null
Write-Host "reopened while closing: $stillClosing"
WaitFor "a new copy opens port 5505" 90 { $owner = PortOwner; $owner -and $owner -ne $first.Id -and (Copies).Count -eq 1 }

Copies | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
