# Simple test
Write-Host "Testing PowerShell script"

function Test-Function {
    param($name)
    Write-Host "Hello $name"
}

Test-Function -name "World"