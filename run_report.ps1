# 쿨 페스타 일일 성과 리포트 실행 스크립트
# 매일 오전 9:00 Windows Task Scheduler에서 실행

$ErrorActionPreference = "Continue"
$logFile = "C:\Users\USER3\cool_festa\run_log.txt"
$promptFile = "C:\Users\USER3\cool_festa\daily_report_prompt.md"

$timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
Add-Content $logFile "[$timestamp] 리포트 실행 시작"

try {
    $prompt = Get-Content $promptFile -Raw -Encoding UTF8

    # Claude Code 비대화형 모드로 실행
    $result = & claude --print $prompt 2>&1

    $timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    Add-Content $logFile "[$timestamp] 완료"
    Add-Content $logFile $result
}
catch {
    $timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    Add-Content $logFile "[$timestamp] 오류: $_"
}
