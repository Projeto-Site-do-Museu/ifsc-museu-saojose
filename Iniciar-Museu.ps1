$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
function RodarDocker {
    & docker @args
    if ($LASTEXITCODE -ne 0) { throw "Falha no Docker. Confira a mensagem acima." }
}
if (!(Test-Path acervo/catalogo.json)) { throw "Falta a pasta acervo do pacote completo." }
if (!(Test-Path .env.entrega)) {
    $senha = [guid]::NewGuid().ToString('N')
    $chave = [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')
    "MYSQL_APP_PASSWORD=$senha","JWT_SECRET=$chave" | Set-Content .env.entrega -Encoding ascii
}
$compose = @('compose','--env-file','.env.entrega','-f','compose.entrega.yml')
if (Test-Path estado-local) {
    if (!(Test-Path estado-local/banco.sql) -or !(Test-Path estado-local/uploads.tar)) { throw 'Snapshot incompleto.' }
    $compose += @('-f','compose.estado.yml')
}
if (Test-Path imagens-docker.tar) {
    $env:MUSEU_MYSQL_IMAGE = "museu-mysql-apresentacao:2026.2"
    RodarDocker load -i imagens-docker.tar
} else {
    RodarDocker @compose build app
}
RodarDocker @compose up -d --no-build app
RodarDocker @compose up -d --wait --no-deps app
Write-Output 'Museu pronto: http://localhost:3100'

