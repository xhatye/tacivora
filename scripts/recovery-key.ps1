param([ValidateSet('Create','Verify','RunDrill','OfflineBackup','PortableBackup')][string]$Mode='Verify')
$ErrorActionPreference='Stop'
if(-not $IsWindows){throw 'La capsule DPAPI nécessite Windows et le profil utilisateur de sa création.'}
Add-Type -AssemblyName System.Security
$projectRoot=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$capsuleDir=Join-Path $projectRoot '.recovery'
$capsulePath=Join-Path $capsuleDir 'backup-key.dpapi'
$entropy=[Text.Encoding]::UTF8.GetBytes('Tacivora backup key recovery v1')
if($Mode -eq 'Create'){
 if(Test-Path -LiteralPath $capsulePath){throw 'Une capsule existe déjà. La vérifier avant toute rotation.'}
 if($env:TACIVORA_BACKUP_KEY -notmatch '^[a-fA-F0-9]{64}$'){throw 'Clé absente ou invalide.'}
 $bytes=[Convert]::FromHexString($env:TACIVORA_BACKUP_KEY)
 $encrypted=[Security.Cryptography.ProtectedData]::Protect($bytes,$entropy,[Security.Cryptography.DataProtectionScope]::CurrentUser)
 [IO.Directory]::CreateDirectory($capsuleDir)|Out-Null
 [IO.File]::WriteAllBytes($capsulePath,$encrypted)
 [Array]::Clear($bytes,0,$bytes.Length)
}
$recovered=[Security.Cryptography.ProtectedData]::Unprotect([IO.File]::ReadAllBytes($capsulePath),$entropy,[Security.Cryptography.DataProtectionScope]::CurrentUser)
try{
 $key=[Convert]::ToHexString($recovered).ToLowerInvariant()
 if($Mode -eq 'Verify'){
  if($env:TACIVORA_BACKUP_KEY -and $key -cne $env:TACIVORA_BACKUP_KEY.ToLowerInvariant()){throw 'La capsule ne correspond pas à la clé configurée.'}
  [PSCustomObject]@{capsuleVerified=$true;protection='Windows DPAPI CurrentUser';keyPrinted=$false}|ConvertTo-Json -Compress
 }elseif($Mode -eq 'PortableBackup'){
  $phrase=Read-Host 'Choisissez une phrase secrète (14 caractères minimum), à conserver hors de cet ordinateur' -AsSecureString
  $repeat=Read-Host 'Confirmez la phrase secrète' -AsSecureString
  $phraseText=[Net.NetworkCredential]::new('',$phrase).Password
  $repeatText=[Net.NetworkCredential]::new('',$repeat).Password
  if($phraseText -cne $repeatText -or $phraseText.Length -lt 14){throw 'Les phrases doivent correspondre et comporter au moins 14 caractères.'}
  $oldKey=$env:TACIVORA_BACKUP_KEY
  try{$env:TACIVORA_BACKUP_KEY=$key;$env:TACIVORA_RECOVERY_PASSPHRASE=$phraseText;& node (Join-Path $PSScriptRoot 'portable-recovery.mjs');if($LASTEXITCODE -ne 0){throw 'Création de capsule portable non aboutie.'}}finally{Remove-Item Env:TACIVORA_RECOVERY_PASSPHRASE -ErrorAction SilentlyContinue;$phraseText=$null;$repeatText=$null;$phrase.Dispose();$repeat.Dispose();if($null -eq $oldKey){Remove-Item Env:TACIVORA_BACKUP_KEY -ErrorAction SilentlyContinue}else{$env:TACIVORA_BACKUP_KEY=$oldKey}}
 }elseif($Mode -eq 'RunDrill' -or $Mode -eq 'OfflineBackup'){
  $oldKey=$env:TACIVORA_BACKUP_KEY
  try{$env:TACIVORA_BACKUP_KEY=$key;$env:TACIVORA_RECOVERY_KEY_SOURCE='Windows-DPAPI-CurrentUser';$envPath=Join-Path $projectRoot '.env.local';$scriptName=if($Mode -eq 'RunDrill'){'recovery-drill.mjs'}else{'offline-backup.mjs'};$drillPath=Join-Path $PSScriptRoot $scriptName;& node --use-system-ca "--env-file=$envPath" $drillPath;if($LASTEXITCODE -ne 0){throw 'Contrôle de récupération non abouti.'}}finally{Remove-Item Env:TACIVORA_RECOVERY_KEY_SOURCE -ErrorAction SilentlyContinue;if($null -eq $oldKey){Remove-Item Env:TACIVORA_BACKUP_KEY -ErrorAction SilentlyContinue}else{$env:TACIVORA_BACKUP_KEY=$oldKey}}
 }else{[PSCustomObject]@{capsuleCreated=$true;protection='Windows DPAPI CurrentUser';keyPrinted=$false}|ConvertTo-Json -Compress}
}finally{[Array]::Clear($recovered,0,$recovered.Length);$key=$null}
