# 1. Login first
$loginBody = @{
    email = "ezzahri.o021@ucd.ac.ma"
    password = "Password123!"
} | ConvertTo-Json

$loginResponse = Invoke-RestMethod -Uri "http://localhost:5000/api/auth/login" -Method Post -ContentType "application/json" -Body $loginBody

# Save the token
$token = $loginResponse.access_token
Write-Host "Token: $token" -ForegroundColor Green

# 2. Test agents endpoint with token
$headers = @{
    "Authorization" = "Bearer $token"
    "Content-Type" = "application/json"
}

# This should work if backend is correct
$agents = Invoke-RestMethod -Uri "http://localhost:5000/api/agents/" -Method Get -Headers $headers
$agents | ConvertTo-Json

# If this works, the backend is fine. The issue is in the frontend.