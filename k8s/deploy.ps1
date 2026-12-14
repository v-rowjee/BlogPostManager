# Builds the images and deploys Folio to a local Kubernetes cluster.
# Settings come from the root .env file, as with Docker Compose.
param(
    [string]$Context = 'docker-desktop',
    [switch]$SkipBuild
)

$ErrorActionPreference = 'Stop'

function Assert-Success([string]$Step) {
    if ($LASTEXITCODE -ne 0) { throw "$Step failed." }
}

Push-Location (Split-Path $PSScriptRoot)
try {
    kubectl --context $Context get --raw /readyz --request-timeout=10s | Out-Null
    Assert-Success "Connecting to the '$Context' cluster"

    if (-not $SkipBuild) {
        docker compose build api frontend
        Assert-Success 'Building the API and frontend images'
        docker build --file backend/Dockerfile --target migrations --tag folio-migrations .
        Assert-Success 'Building the migrations image'
    }

    # Compose removes the quotes around .env values; kubectl --from-env-file would keep them.
    $config = docker compose config --format json
    Assert-Success 'Reading .env'
    $services = ($config | ConvertFrom-Json).services
    $values = @{ POSTGRES_PASSWORD = $services.db.environment.POSTGRES_PASSWORD }
    $keys = 'ConnectionStrings__DefaultConnection', 'Jwt__SecretKey', 'Groq__ApiKey', 'Gemini__ApiKey', 'Google__ClientId'
    foreach ($key in $keys) { $values[$key] = $services.api.environment.$key }

    # Compose prints a literal $ as $$. Encoding keeps other characters intact.
    $data = @{}
    foreach ($key in $values.Keys) {
        $value = ([string]$values[$key]).Replace('$$', '$')
        $data[$key] = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($value))
    }

    kubectl --context $Context apply -f k8s/namespace.yaml
    Assert-Success 'Creating the namespace'
    @{
        apiVersion = 'v1'
        kind       = 'Secret'
        metadata   = @{ name = 'folio-secrets'; namespace = 'folio' }
        data       = $data
    } | ConvertTo-Json | kubectl --context $Context apply --server-side -f -
    Assert-Success 'Creating the secret'

    $existing = kubectl --context $Context -n folio get deployment api --ignore-not-found --output name
    Assert-Success 'Checking for an existing deployment'
    kubectl --context $Context apply -k k8s
    Assert-Success 'Applying the manifests'

    # The image tags and secret name never change, so running pods need a restart to use new ones.
    if ($existing) {
        kubectl --context $Context -n folio rollout restart deployment/api deployment/frontend
        Assert-Success 'Restarting the pods'
    }
    foreach ($workload in 'statefulset/db', 'deployment/api', 'deployment/frontend') {
        kubectl --context $Context -n folio rollout status $workload --timeout=5m
        Assert-Success "Waiting for $workload"
    }

    Write-Host "`nFolio is running. To open it at http://localhost:3000, run:"
    Write-Host "kubectl --context $Context -n folio port-forward service/frontend 3000:80"
}
finally {
    Pop-Location
}
