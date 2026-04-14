# InviteApp - GitHub + Vercel Deploy Script
# Run this in PowerShell: .\deploy.ps1

Write-Host ""
Write-Host "======================================" -ForegroundColor Cyan
Write-Host "   InviteApp - Deploy to GitHub" -ForegroundColor Cyan
Write-Host "======================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "STEP 1: Create a GitHub Personal Access Token" -ForegroundColor Yellow
Write-Host "  1. Open: https://github.com/settings/tokens/new"
Write-Host "  2. Note: 'InviteApp deploy'"
Write-Host "  3. Expiration: 90 days"
Write-Host "  4. Scopes: check 'repo' (full)"
Write-Host "  5. Click 'Generate token'"
Write-Host "  6. COPY the token (starts with ghp_...)"
Write-Host ""

$token = Read-Host "Paste your GitHub token here (ghp_...)"
if (-not $token.StartsWith("ghp_") -and -not $token.StartsWith("github_pat_")) {
    Write-Host "Token doesn't look right. Make sure you copied it correctly." -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "STEP 2: Enter your GitHub username" -ForegroundColor Yellow
$username = Read-Host "GitHub username (e.g. AllyW)"
$username = $username.Trim()

Write-Host ""
Write-Host "Creating GitHub repository 'my-wedding-invites'..." -ForegroundColor Cyan

# Create repo via GitHub API
$body = @{
    name        = "my-wedding-invites"
    description = "Digital wedding invitation manager - QR scanning, bulk WhatsApp, card design"
    private     = $false
    auto_init   = $false
} | ConvertTo-Json

$headers = @{
    "Authorization" = "token $token"
    "Accept"        = "application/vnd.github.v3+json"
    "Content-Type"  = "application/json"
}

try {
    $response = Invoke-RestMethod -Uri "https://api.github.com/user/repos" `
        -Method POST -Headers $headers -Body $body
    Write-Host "Repository created: $($response.html_url)" -ForegroundColor Green
} catch {
    $errBody = $_.ErrorDetails.Message | ConvertFrom-Json -ErrorAction SilentlyContinue
    if ($errBody.errors[0].message -like "*already exists*") {
        Write-Host "Repository already exists, continuing..." -ForegroundColor Yellow
    } else {
        Write-Host "Error creating repo: $($_.Exception.Message)" -ForegroundColor Red
        Write-Host "Try creating the repo manually at https://github.com/new then re-run." -ForegroundColor Yellow
    }
}

Write-Host ""
Write-Host "STEP 3: Pushing code to GitHub..." -ForegroundColor Cyan

Set-Location "c:\Users\allyw\Documents\my weding"

# Remove old remote if exists
git remote remove origin 2>$null

# Add remote with token embedded for auth
$remoteUrl = "https://${username}:${token}@github.com/${username}/my-wedding-invites.git"
git remote add origin $remoteUrl

# Rename branch to main (GitHub default)
git branch -M main

# Push
git push -u origin main 2>&1

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "SUCCESS! Code is on GitHub." -ForegroundColor Green
    Write-Host "Repo: https://github.com/$username/my-wedding-invites" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "======================================" -ForegroundColor Cyan
    Write-Host "   NEXT: Deploy to Vercel (FREE)" -ForegroundColor Cyan
    Write-Host "======================================" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "1. Go to: https://vercel.com/new" -ForegroundColor Yellow
    Write-Host "2. Sign in with GitHub" -ForegroundColor Yellow
    Write-Host "3. Import 'my-wedding-invites'" -ForegroundColor Yellow
    Write-Host "4. Add these Environment Variables:" -ForegroundColor Yellow
    Write-Host "   GOOGLE_SPREADSHEET_ID = 1jydiWQwsAJ60ohwxMjzecKhiCy-jB71KC9zVvE6l7UE" -ForegroundColor White
    Write-Host "   GOOGLE_SERVICE_ACCOUNT_EMAIL = mywedding@adept-eon-446408-h7.iam.gserviceaccount.com" -ForegroundColor White
    Write-Host "   GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY = (paste your private key)" -ForegroundColor White
    Write-Host "   NEXT_PUBLIC_IMGBB_API_KEY = 9074389040b02d2c774bbe6d6fbb4fae" -ForegroundColor White
    Write-Host "   IMGBB_API_KEY = 9074389040b02d2c774bbe6d6fbb4fae" -ForegroundColor White
    Write-Host "   NEXT_PUBLIC_SPREADSHEET_CONFIGURED = true" -ForegroundColor White
    Write-Host "5. Click Deploy!" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Once deployed, open the URL on any device to use your app!" -ForegroundColor Green

    # Open the repo in browser
    Start-Process "https://github.com/$username/my-wedding-invites"
} else {
    Write-Host ""
    Write-Host "Push failed. Check your token has 'repo' scope." -ForegroundColor Red
}
