// Azure Container Apps deployment for the portfolio RAG assistant.
// az deployment group create -g <rg> -f infra/main.bicep -p image=<acr>.azurecr.io/portfolio-rag:<tag> anthropicApiKey=<key>
param location string = resourceGroup().location
param name string = 'portfolio-rag'
param acrName string
param image string
@secure()
param anthropicApiKey string
param claudeModel string = 'claude-opus-5-5'

resource acr 'Microsoft.ContainerRegistry/registries@2023-07-01' existing = {
  name: acrName
}

resource logs 'Microsoft.OperationalInsights/workspaces@2023-09-01' = {
  name: '${name}-logs'
  location: location
  properties: { sku: { name: 'PerGB2018' }, retentionInDays: 30 }
}

resource env 'Microsoft.App/managedEnvironments@2024-03-01' = {
  name: '${name}-env'
  location: location
  properties: {
    appLogsConfiguration: {
      destination: 'log-analytics'
      logAnalyticsConfiguration: {
        customerId: logs.properties.customerId
        sharedKey: logs.listKeys().primarySharedKey
      }
    }
  }
}

resource app 'Microsoft.App/containerApps@2024-03-01' = {
  name: name
  location: location
  properties: {
    managedEnvironmentId: env.id
    configuration: {
      ingress: {
        external: true
        targetPort: 8000
        transport: 'auto'
        corsPolicy: { allowedOrigins: [ 'https://ysnbs.github.io' ], allowedMethods: [ 'GET', 'POST', 'OPTIONS' ], allowedHeaders: [ 'Content-Type', 'Accept' ] }
      }
      registries: [ { server: acr.properties.loginServer, username: acr.listCredentials().username, passwordSecretRef: 'acr-password' } ]
      secrets: [
        { name: 'acr-password', value: acr.listCredentials().passwords[0].value }
        { name: 'anthropic-api-key', value: anthropicApiKey }
      ]
    }
    template: {
      containers: [
        {
          name: name
          image: image
          resources: { cpu: json('0.5'), memory: '1Gi' }
          env: [
            { name: 'ANTHROPIC_API_KEY', secretRef: 'anthropic-api-key' }
            { name: 'CLAUDE_MODEL', value: claudeModel }
          ]
          probes: [
            { type: 'Liveness', httpGet: { path: '/health', port: 8000 }, initialDelaySeconds: 20, periodSeconds: 30 }
          ]
        }
      ]
      scale: { minReplicas: 0, maxReplicas: 2, rules: [ { name: 'http', http: { metadata: { concurrentRequests: '20' } } } ] }
    }
  }
}

output url string = 'https://${app.properties.configuration.ingress.fqdn}'
