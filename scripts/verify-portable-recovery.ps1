param([Parameter(Mandatory=$true)][string]$Directory)
$ErrorActionPreference='Stop'
$resolvedDirectory=(Resolve-Path -LiteralPath $Directory).Path
$phrase=Read-Host 'Phrase secrète de la capsule portable (ne pas la coller dans le chat)' -AsSecureString
try{
 $env:TACIVORA_RECOVERY_PASSPHRASE=[Net.NetworkCredential]::new('',$phrase).Password
 & node (Join-Path $PSScriptRoot 'portable-recovery.mjs') verify $resolvedDirectory
 if($LASTEXITCODE -ne 0){throw 'Vérification portable non aboutie.'}
}finally{Remove-Item Env:TACIVORA_RECOVERY_PASSPHRASE -ErrorAction SilentlyContinue;$phrase.Dispose()}
