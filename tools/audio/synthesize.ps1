# Run from the workspace root with PowerShell 7. The two pinned downloads are tooling only.
param([switch]$Fetch)
$ErrorActionPreference = 'Stop'
$cache = 'node_modules/.cache/aud-001'
New-Item -ItemType Directory -Force $cache | Out-Null
if ($Fetch) {
    Invoke-WebRequest 'https://registry.npmjs.org/openjtalk.js/-/openjtalk.js-3.0.6.tgz' -OutFile "$cache/data.tgz"
    Invoke-WebRequest 'https://github.com/n-soukun/openjtalk.exe/releases/download/v1.11-2025.11.05/openjtalk-windows-x64.zip' -OutFile "$cache/engine.zip"
}
$integrity = [Convert]::ToBase64String([Security.Cryptography.SHA512]::HashData([IO.File]::ReadAllBytes((Resolve-Path "$cache/data.tgz"))))
if ($integrity -cne 'BuXUp/4zDZAhRo+C9KbWc+6En+k8sm6xIuw3m8Ua/tkhZiNWGP3KN/mbrHsKgoLVyDCFryPBvdJ6/lLbGR/5JQ==') { throw 'Voice and dictionary archive integrity mismatch' }
if ((Get-FileHash "$cache/engine.zip").Hash -ne '6F6308ED923D1F42721B080F313C861F36CD12204841B70EDDF65FECF6381CD2') { throw 'Engine archive integrity mismatch' }
tar -xf "$cache/engine.zip" -C $cache open_jtalk.exe
if ($LASTEXITCODE) { throw 'Engine extraction failed' }
tar -xf "$cache/data.tgz" -C $cache package/voice/mei/mei_normal.htsvoice package/dic/open_jtalk_dic_shift_jis-1.11 package/LICENSE
if ($LASTEXITCODE) { throw 'Voice or dictionary extraction failed' }
$recipe = Get-Content content/audio/sources.json -Raw | ConvertFrom-Json
$fixtures = Get-Content content/audio/vocabulary.json -Raw | ConvertFrom-Json
$pack = $fixtures.packs | Where-Object { $_.id -eq $recipe.packId -and $_.version -eq $recipe.packVersion }
$word = $pack.lexemes | Where-Object id -eq $recipe.lexemeId
if (!$word.writtenForm -or $word.language -ne 'ja') { throw 'Missing Japanese lexeme' }
[IO.File]::WriteAllText("$cache/input.txt", $word.writtenForm, [Text.Encoding]::GetEncoding(932))
& "$cache/open_jtalk.exe" -x "$cache/package/dic/open_jtalk_dic_shift_jis-1.11" -m "$cache/package/voice/mei/mei_normal.htsvoice" -s 48000 -ow "$cache/synthesis.wav" -ot "$cache/trace.txt" "$cache/input.txt"
if ($LASTEXITCODE) { throw 'Open JTalk synthesis failed' }
$trace = [IO.File]::ReadAllText("$cache/trace.txt", [Text.Encoding]::GetEncoding(932))
$katakana = -join ($word.reading.ToCharArray() | ForEach-Object { [char]([int]$_ + 0x60) })
if (!$trace.Contains($word.writtenForm) -or !$trace.Contains($katakana)) { throw 'Dictionary reading mismatch in synthesis trace' }
Write-Output "Synthesized $($word.id) with mei_normal. Engine trace confirmed $katakana."
