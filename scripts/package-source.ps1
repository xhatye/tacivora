$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$sourceRoot=(Resolve-Path '.').Path
$outputRoot=[IO.Path]::GetFullPath((Join-Path $sourceRoot '../../outputs'))
$archivePath=Join-Path $outputRoot 'Tacivora_sources_v0.13.zip'
if(Test-Path -LiteralPath $archivePath){throw 'Archive déjà présente ; ne pas remplacer sans contrôle.'}
$files=@(rg --files --hidden -g '!node_modules/**' -g '!dist/**' -g '!.vercel/**' -g '!.git/**' -g '!.agents/**' -g '!.codex/**' -g '!data/**' -g '!backups/**' -g '!.recovery/**' -g '!coverage/**' -g '!.env*' -g '!*.log' -g '!*.enc.json' -g '!*.dpapi' -g '!*.sqlite*')
$files+= '.env.example'
$secretValues=@()
foreach($envFile in @('.env.local','.env.production.local','.env.qa.local')){if(Test-Path -LiteralPath $envFile){foreach($line in Get-Content -LiteralPath $envFile){if($line -match '^([^=]*(SECRET|PASSWORD|POSTGRES_URL|POSTGRES_PRISMA|SERVICE_ROLE|OIDC_TOKEN|READ_WRITE_TOKEN|BACKUP_KEY)[^=]*)=(.*)$'){$value=$matches[3].Trim().Trim('"');if($value.Length -gt 10){$secretValues+=$value}}}}}
$zip=[IO.Compression.ZipFile]::Open($archivePath,'Create')
try{foreach($file in ($files|Sort-Object -Unique)){$absolute=[IO.Path]::GetFullPath((Join-Path $sourceRoot $file));if(!$absolute.StartsWith($sourceRoot+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)){throw 'Chemin hors du projet.'};$relative=$file.Replace('\','/');if($relative -match '(^|/)(\.env[^/]*|node_modules|dist|\.vercel|\.recovery|data|backups)(/|$)' -and $relative -ne '.env.example'){throw 'Fichier interdit.'};$bytes=[IO.File]::ReadAllBytes($absolute);$body=[Text.Encoding]::UTF8.GetString($bytes);foreach($secret in $secretValues){if($body.Contains($secret)){throw ('Valeur sensible dans '+$relative)}};$entry=$zip.CreateEntry('tacivora/'+$relative,[IO.Compression.CompressionLevel]::Optimal);$stream=$entry.Open();try{$stream.Write($bytes,0,$bytes.Length)}finally{$stream.Dispose()}}}finally{$zip.Dispose()}
$check=[IO.Compression.ZipFile]::OpenRead($archivePath)
try{foreach($entry in $check.Entries){$relative=$entry.FullName.Substring('tacivora/'.Length);$stream=$entry.Open();$memory=[IO.MemoryStream]::new();try{$stream.CopyTo($memory);$bytes=$memory.ToArray();$disk=[IO.File]::ReadAllBytes((Join-Path $sourceRoot $relative));$a=[Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($bytes));$b=[Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($disk));if($a -ne $b){throw ('Archive différente : '+$relative)}}finally{$stream.Dispose();$memory.Dispose()}};Write-Output ('Archive vérifiée : '+$check.Entries.Count+' fichiers, '+$secretValues.Count+' valeurs sensibles recherchées.')}finally{$check.Dispose()}
Copy-Item -LiteralPath docs/SPECIFICATION_PRODUIT.md -Destination (Join-Path $outputRoot 'Tacivora_specification_v1.13.md')
Copy-Item -LiteralPath docs/PASSATION_v0.13.md -Destination (Join-Path $outputRoot 'Tacivora_passation_v0.13.md')
Get-Item -LiteralPath $archivePath | Select-Object Name,Length
