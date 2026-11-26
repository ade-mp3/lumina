param([int]$ParentPid = 0)
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8

Add-Type -AssemblyName System.Runtime.WindowsRuntime

$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
    $_.Name -eq 'AsTask' -and
    $_.GetParameters().Count -eq 1 -and
    $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
})[0]

function Await-WinRT($WinRtTask, $ResultType) {
    $asTask = $asTaskGeneric.MakeGenericMethod($ResultType)
    $netTask = $asTask.Invoke($null, @($WinRtTask))
    $netTask.Wait(-1) | Out-Null
    return $netTask.Result
}

[void][Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType=WindowsRuntime]

$manager = Await-WinRT ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])
$cmdFile = Join-Path $PSScriptRoot ".control.cmd"

$lastTrackKey = ""
$lastStateSig = ""

function Get-BestSession($mgr) {
    $sessions = $mgr.GetSessions()
    if (-not $sessions -or $sessions.Count -eq 0) { return $null }

    foreach ($s in $sessions) {
        $pb = $s.GetPlaybackInfo()
        if ($s.SourceAppUserModelId -match "Spotify" -and $pb -and $pb.PlaybackStatus -eq [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionPlaybackStatus]::Playing) {
            return $s
        }
    }
    foreach ($s in $sessions) {
        $pb = $s.GetPlaybackInfo()
        if ($pb -and $pb.PlaybackStatus -eq [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionPlaybackStatus]::Playing) {
            return $s
        }
    }
    foreach ($s in $sessions) {
        if ($s.SourceAppUserModelId -match "Spotify") { return $s }
    }
    return $mgr.GetCurrentSession()
}

$parentCheckTicks = 0
while ($true) {
    if ($ParentPid -gt 0) {
        $parentCheckTicks++
        if ($parentCheckTicks -ge 10) {
            $parentCheckTicks = 0
            if (-not (Get-Process -Id $ParentPid -ErrorAction SilentlyContinue)) { break }
        }
    }
    try {
        $session = Get-BestSession $manager

        if (Test-Path $cmdFile) {
            $cmd = (Get-Content -Path $cmdFile -Raw -ErrorAction SilentlyContinue)
            Remove-Item -Path $cmdFile -Force -ErrorAction SilentlyContinue
            if ($cmd -and $null -ne $session) {
                $action = $cmd.Trim().ToLowerInvariant()
                if ($action -eq "toggle") { [void](Await-WinRT ($session.TryTogglePlayPauseAsync()) ([bool])) }
                elseif ($action -eq "next") { [void](Await-WinRT ($session.TrySkipNextAsync()) ([bool])) }
                elseif ($action -eq "prev") { [void](Await-WinRT ($session.TrySkipPreviousAsync()) ([bool])) }
            }
        }

        if ($null -eq $session) {
            if ($lastTrackKey -ne "" -or $lastStateSig -ne "INACTIVE") {
                $lastTrackKey = ""
                $lastStateSig = "INACTIVE"
                $payload = @{
                    active = $false
                    title = ""
                    artist = ""
                    album = ""
                    appId = ""
                    status = "Stopped"
                    positionMs = 0
                    durationMs = 0
                    lastUpdatedMs = [int64]([DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds())
                    trackChanged = $true
                }
                Write-Output ($payload | ConvertTo-Json -Compress)
            }
        } else {
            $props = Await-WinRT ($session.TryGetMediaPropertiesAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties])
            $pb = $session.GetPlaybackInfo()
            $tl = $session.GetTimelineProperties()

            $title = if ($props.Title) { $props.Title } else { "" }
            $artist = if ($props.Artist) { $props.Artist } else { "" }
            $album = if ($props.AlbumTitle) { $props.AlbumTitle } else { "" }
            $appId = if ($session.SourceAppUserModelId) { $session.SourceAppUserModelId } else { "" }
            $status = if ($pb) { $pb.PlaybackStatus.ToString() } else { "Unknown" }

            $trackKey = "$title|$artist|$album"
            $trackChanged = ($trackKey -ne $lastTrackKey)
            if ($trackChanged) { $lastTrackKey = $trackKey }

            $posMs = 0
            $durMs = 0
            $lastUpdatedMs = [int64]([DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds())
            if ($tl) {
                $posMs = [int64][Math]::Max(0, $tl.Position.TotalMilliseconds)
                $durMs = [int64][Math]::Max(0, $tl.EndTime.TotalMilliseconds)
                if ($tl.LastUpdatedTime.Year -gt 2000) {
                    $lastUpdatedMs = [int64]$tl.LastUpdatedTime.ToUnixTimeMilliseconds()
                }
            }

            $stateSig = "$trackKey|$status|$posMs|$durMs|$lastUpdatedMs"
            if ($trackChanged -or $stateSig -ne $lastStateSig) {
                $lastStateSig = $stateSig
                $payload = @{
                    active = ($title -ne "")
                    title = $title
                    artist = $artist
                    album = $album
                    appId = $appId
                    status = $status
                    positionMs = $posMs
                    durationMs = $durMs
                    lastUpdatedMs = $lastUpdatedMs
                    trackChanged = $trackChanged
                }
                Write-Output ($payload | ConvertTo-Json -Compress)
            }
        }
    } catch {}
    Start-Sleep -Milliseconds 220
}
