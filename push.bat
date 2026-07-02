@echo off
setlocal

cd /d "%~dp0backend\mongez"

call npm.cmd install
call npx.cmd prisma generate
call npx.cmd prisma migrate deploy
call npm.cmd run db:seed
call npm.cmd run start:dev
