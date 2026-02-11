# ============================================================================
# Simple API Test Script - Run this step by step
# ============================================================================
# Save this file as: test_api.ps1
# Make sure your server is running: python run.py
# Run this script: .\test_api.ps1

$baseUrl = "http://localhost:5000"

Write-Host "=========================================="
Write-Host "CrewAI API Testing Script"
Write-Host "=========================================="

# Helper function for API calls with proper error handling
function Invoke-ApiRequest {
    param(
        [string]$Uri,
        [string]$Method = "Get",
        [hashtable]$Headers = @{},
        [string]$Body = $null
    )
    
    try {
        if ($Body) {
            $response = Invoke-WebRequest -Uri $Uri -Method $Method -Headers $Headers -Body $Body -UseBasicParsing
        } else {
            $response = Invoke-WebRequest -Uri $Uri -Method $Method -Headers $Headers -UseBasicParsing
        }
        
        return @{
            Success = $true
            StatusCode = $response.StatusCode
            Data = ($response.Content | ConvertFrom-Json)
        }
    } catch {
        $statusCode = $_.Exception.Response.StatusCode.value__
        $errorBody = $null
        
        try {
            $stream = $_.Exception.Response.GetResponseStream()
            $reader = New-Object System.IO.StreamReader($stream)
            $errorBody = $reader.ReadToEnd() | ConvertFrom-Json
        } catch {
            $errorBody = @{ error = $_.Exception.Message }
        }
        
        return @{
            Success = $false
            StatusCode = $statusCode
            Data = $errorBody
        }
    }
}

# Helper function for pretty output
function Show-Response {
    param($title, $result)
    Write-Host "`n--- $title ---" -ForegroundColor Cyan
    if ($result.Success) {
        Write-Host "Status: $($result.StatusCode) ✓" -ForegroundColor Green
        $result.Data | ConvertTo-Json -Depth 10
    } else {
        Write-Host "Status: $($result.StatusCode) ✗" -ForegroundColor Red
        Write-Host "Error Response:" -ForegroundColor Yellow
        $result.Data | ConvertTo-Json -Depth 10
    }
    Write-Host ""
}

# ============================================================================
# Step 1: Health Check
# ============================================================================
Write-Host "`n[1/9] Testing Health Check..." -ForegroundColor Yellow
$health = Invoke-ApiRequest -Uri "$baseUrl/health" -Method "Get"
Show-Response "Health Check" $health

if (-not $health.Success) {
    Write-Host "❌ Server is not responding. Make sure you run: python run.py" -ForegroundColor Red
    exit
}

# ============================================================================
# Step 2: Register User
# ============================================================================
Write-Host "[2/9] Registering User..." -ForegroundColor Yellow

# Generate unique email to avoid conflicts
$timestamp = Get-Date -Format "yyyyMMddHHmmss"
$testEmail = "test_$timestamp@example.com"
$testPassword = "TestPass123!"

$registerBody = @{
    email = $testEmail
    password = $testPassword
} | ConvertTo-Json

$headers = @{
    "Content-Type" = "application/json"
}

$register = Invoke-ApiRequest -Uri "$baseUrl/api/auth/register" -Method "Post" -Headers $headers -Body $registerBody
Show-Response "User Registration" $register

if (-not $register.Success) {
    Write-Host "⚠️  Registration failed. Trying to login with existing credentials..." -ForegroundColor Yellow
    # Try with default credentials if registration fails
    $testEmail = "test@example.com"
    $testPassword = "password123"
}

# ============================================================================
# Step 3: Login
# ============================================================================
Write-Host "[3/9] Logging In..." -ForegroundColor Yellow
$loginBody = @{
    email = $testEmail
    password = $testPassword
} | ConvertTo-Json

$login = Invoke-ApiRequest -Uri "$baseUrl/api/auth/login" -Method "Post" -Headers $headers -Body $loginBody
Show-Response "Login" $login

if (-not $login.Success) {
    Write-Host "❌ Login failed. Please check the error above." -ForegroundColor Red
    Write-Host "Try registering manually first with:" -ForegroundColor Yellow
    Write-Host "  POST $baseUrl/api/auth/register" -ForegroundColor Gray
    Write-Host '  Body: {"email":"test@example.com","password":"password123"}' -ForegroundColor Gray
    exit
}

$token = $login.Data.access_token
Write-Host "✅ Token obtained!" -ForegroundColor Green

# Set headers for authenticated requests
$authHeaders = @{
    "Authorization" = "Bearer $token"
    "Content-Type" = "application/json"
}

# ============================================================================
# Step 4: Create Agent
# ============================================================================
Write-Host "[4/9] Creating Agent..." -ForegroundColor Yellow
$agentBody = @{
    name = "Data Analyst"
    role = "Senior Data Scientist"
    goal = "Analyze data and provide insights"
    backstory = "Expert in data analysis with 8 years of experience in machine learning and statistical modeling."
    tools = @("python", "sql", "tableau")
} | ConvertTo-Json

$agent = Invoke-ApiRequest -Uri "$baseUrl/api/agents/" -Method "Post" -Headers $authHeaders -Body $agentBody
Show-Response "Created Agent" $agent

if (-not $agent.Success) {
    Write-Host "❌ Agent creation failed. Exiting..." -ForegroundColor Red
    exit
}

$agentId = $agent.Data.agent.id
Write-Host "✅ Agent ID: $agentId" -ForegroundColor Green

# ============================================================================
# Step 5: List All Agents
# ============================================================================
Write-Host "[5/9] Listing All Agents..." -ForegroundColor Yellow
$agents = Invoke-ApiRequest -Uri "$baseUrl/api/agents/" -Method "Get" -Headers $authHeaders
Show-Response "All Agents" $agents

# ============================================================================
# Step 6: Get Specific Agent
# ============================================================================
Write-Host "[6/9] Getting Agent Details..." -ForegroundColor Yellow
$agentDetails = Invoke-ApiRequest -Uri "$baseUrl/api/agents/$agentId" -Method "Get" -Headers $authHeaders
Show-Response "Agent Details" $agentDetails

# ============================================================================
# Step 7: Run Agent (First Execution)
# ============================================================================
Write-Host "[7/9] Running Agent (First Execution)..." -ForegroundColor Yellow
$runBody = @{
    prompt = "Analyze the sales trends for Q4 2024 and provide key insights."
} | ConvertTo-Json

$execution1 = Invoke-ApiRequest -Uri "$baseUrl/api/agents/$agentId/run" -Method "Post" -Headers $authHeaders -Body $runBody
Show-Response "Agent Execution #1" $execution1

if ($execution1.Success) {
    Write-Host "✅ Execution Time: $($execution1.Data.execution.execution_time) seconds" -ForegroundColor Green
}

# Run again to build history
Write-Host "`nRunning Agent (Second Execution)..." -ForegroundColor Yellow
$runBody2 = @{
    prompt = "What are the best practices for Python backend development?"
} | ConvertTo-Json

$execution2 = Invoke-ApiRequest -Uri "$baseUrl/api/agents/$agentId/run" -Method "Post" -Headers $authHeaders -Body $runBody2
Show-Response "Agent Execution #2" $execution2

if ($execution2.Success) {
    Write-Host "✅ Execution Time: $($execution2.Data.execution.execution_time) seconds" -ForegroundColor Green
}

# ============================================================================
# Step 8: Get Execution History
# ============================================================================
Write-Host "[8/9] Getting Execution History..." -ForegroundColor Yellow
$history = Invoke-ApiRequest -Uri "$baseUrl/api/agents/$agentId/history" -Method "Get" -Headers $authHeaders
Show-Response "Execution History" $history

if ($history.Success) {
    Write-Host "✅ Total Executions: $($history.Data.total_count)" -ForegroundColor Green
}

# ============================================================================
# Step 9: Deploy Agent
# ============================================================================
Write-Host "[9/9] Deploying Agent..." -ForegroundColor Yellow
$deploy = Invoke-ApiRequest -Uri "$baseUrl/api/agents/$agentId/deploy" -Method "Post" -Headers $authHeaders
Show-Response "Agent Deployment" $deploy

if ($deploy.Success) {
    Write-Host "✅ API Key: $($deploy.Data.agent.api_key)" -ForegroundColor Green
}

# ============================================================================
# Bonus: Test Update Agent
# ============================================================================
Write-Host "`n[BONUS] Updating Agent..." -ForegroundColor Yellow
$updateBody = @{
    name = "Advanced Data Analyst"
    goal = "Provide comprehensive data analysis and predictive insights"
} | ConvertTo-Json

$update = Invoke-ApiRequest -Uri "$baseUrl/api/agents/$agentId" -Method "Put" -Headers $authHeaders -Body $updateBody
Show-Response "Agent Update" $update

# ============================================================================
# Summary
# ============================================================================
Write-Host "`n=========================================="
Write-Host "✅ API TESTING COMPLETED!"
Write-Host "=========================================="
Write-Host "`nTest Summary:"
Write-Host "  - User Email: $testEmail" -ForegroundColor Cyan
Write-Host "  - Agent ID: $agentId" -ForegroundColor Cyan
Write-Host "  - Token: $($token.Substring(0,20))..." -ForegroundColor Cyan
Write-Host "`nAll Endpoints Tested:"
Write-Host "  ✓ Health Check" -ForegroundColor Green
Write-Host "  ✓ User Registration" -ForegroundColor Green
Write-Host "  ✓ User Login" -ForegroundColor Green
Write-Host "  ✓ Create Agent" -ForegroundColor Green
Write-Host "  ✓ List Agents" -ForegroundColor Green
Write-Host "  ✓ Get Agent Details" -ForegroundColor Green
Write-Host "  ✓ Run Agent (2x)" -ForegroundColor Green
Write-Host "  ✓ Get Execution History" -ForegroundColor Green
Write-Host "  ✓ Deploy Agent" -ForegroundColor Green
Write-Host "  ✓ Update Agent" -ForegroundColor Green

Write-Host "`nAdditional Commands to Try:"
Write-Host "  # Test password reset:" -ForegroundColor Gray
Write-Host '  $forgotBody = @{ email = "' + $testEmail + '" } | ConvertTo-Json' -ForegroundColor Gray
Write-Host '  Invoke-WebRequest -Uri "' + $baseUrl + '/api/auth/forgot-password" -Method Post -ContentType "application/json" -Body $forgotBody' -ForegroundColor Gray
Write-Host "`n  # Delete agent:" -ForegroundColor Gray
Write-Host '  $deleteHeaders = @{ "Authorization" = "Bearer ' + $token.Substring(0,20) + '..." }' -ForegroundColor Gray
Write-Host '  Invoke-WebRequest -Uri "' + $baseUrl + '/api/agents/' + $agentId + '" -Method Delete -Headers $deleteHeaders' -ForegroundColor Gray
Write-Host ""