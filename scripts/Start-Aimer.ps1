param([string[]]$Application = @('portal'))
$root = Split-Path -Parent $PSScriptRoot
Push-Location -LiteralPath $root
try { npm run dev -- @Application } finally { Pop-Location }
