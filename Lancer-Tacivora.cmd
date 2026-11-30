@echo off
title TACIVORA - Developpement local
cd /d "%~dp0"

if not exist node_modules (
    call npm.cmd ci
    if errorlevel 1 goto failed
)

echo Compilation du logiciel...
node --input-type=module -e "import { build } from 'vite'; await build({build:{outDir:'artifacts/local-workspace-build',rollupOptions:{input:'workspace.html'}}})"
if errorlevel 1 goto failed

set "TACIVORA_WORKSPACE_BASELINE=site-baseline"
set "TACIVORA_WORKSPACE_BUILD=artifacts/local-workspace-build"
set "TACIVORA_WORKSPACE_RELEASE=artifacts/local-unified-release/site"

node scripts/prepare-workspace-release.mjs
if errorlevel 1 goto failed

echo TACIVORA : http://127.0.0.1:4174/
call npm.cmd exec -- vite preview --config scripts/local-preview.config.mjs --host 127.0.0.1 --port 4174 --strictPort --outDir artifacts/local-unified-release/site
if errorlevel 1 goto failed
exit /b 0

:failed
echo Une erreur est survenue.
pause
exit /b 1
