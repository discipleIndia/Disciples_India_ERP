# Builds the app and publishes dist/ to the "gh-pages" branch (GitHub Pages -> Deploy from a branch).
# Usage (from project root):  powershell -ExecutionPolicy Bypass -File scripts/publish-gh-pages.ps1 -Domain erp.yourdomain.com
param([string]$Domain = "enquiry.disciplesindia.com")
$ErrorActionPreference = "Stop"
npm install
npm run build
if ($Domain) { Set-Content -Path dist/CNAME -Value $Domain -NoNewline }
New-Item -ItemType File -Force dist/.nojekyll | Out-Null
$origin = git remote get-url origin
Push-Location dist
if (Test-Path .git) { Remove-Item -Recurse -Force .git }
git init -q
git checkout -q -b gh-pages
git add -A
git commit -q -m "Deploy $(Get-Date -Format s)"
git remote add origin $origin
git push -f origin gh-pages
Pop-Location
Write-Host "Published. In GitHub: Settings > Pages > Source = Deploy from a branch > gh-pages / (root)."
