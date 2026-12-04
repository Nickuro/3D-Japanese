# Prepare the pinned engine with tools/audio/synthesize.ps1 -Fetch before first use.
$ErrorActionPreference='Stop'
$tools='node_modules/.cache/aud-001'
$cache=Join-Path $tools kitchen
New-Item -ItemType Directory -Force $cache | Out-Null
$pack=(Get-Content -Raw apps/game/public/packs/ja-fixture-3.json | ConvertFrom-Json).packs[0]
$corrections=Get-Content evidence/cnt-002/revisions.json -Raw | ConvertFrom-Json -AsHashtable
foreach($lexeme in $pack.lexemes){
    $inputPath=Join-Path $cache ($lexeme.id+'.txt')
     $text=if($corrections.ContainsKey($lexeme.id)){$lexeme.writtenForm}else{$lexeme.reading}
    [IO.File]::WriteAllText($inputPath,$text,[Text.Encoding]::GetEncoding(932))
    & "$tools/open_jtalk.exe" -x "$tools/package/dic/open_jtalk_dic_shift_jis-1.11" -m "$tools/package/voice/mei/mei_normal.htsvoice" -g -9 -s 48000 -ow "$cache/$($lexeme.id).wav" $inputPath
    if($LASTEXITCODE){throw "Synthesis failed for $($lexeme.id)"}
}
node evidence/cnt-002/master.mjs
exit $LASTEXITCODE
