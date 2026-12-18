@echo off
title Cronicas do Reino - servidor do jogo
cd /d "%~dp0"
echo.
echo  O jogo vai abrir no navegador.
echo  Para PARAR o jogo, feche esta janela.
echo.
powershell -ExecutionPolicy Bypass -File servidor.ps1
pause
