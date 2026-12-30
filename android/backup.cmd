@echo off
chcp 65001 >nul
echo Сохраните копию ключа на личный съёмный носитель.
echo Дважды введите один и тот же новый пароль минимум из 12 знаков. Символы скрыты.
echo Храните пароль отдельно. Не загружайте этот файл в RuStore.
powershell.exe -NoProfile -STA -File "%~dp0release.ps1" -Action Backup
if errorlevel 1 echo Проверьте сообщение выше. Резервная копия не подтверждена.
pause
