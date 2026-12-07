param([switch]$ComEstadoLocal)
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
function RodarDocker {
    & docker @args
    if ($LASTEXITCODE -ne 0) { throw "Falha ao exportar. Confira a mensagem acima." }
}
$compose = @('compose','-f','docker-compose.yml','-f','compose.ensaio.yml','-p','museu-ensaio-csv')
$app = RodarDocker @compose ps -q app
$db = RodarDocker @compose ps -q mysql
if (!$app -or !$db) { throw 'Inicie primeiro a versao aprovada na porta 3100.' }
RodarDocker exec $app sh -ec 'test -s /app/public/videos/notion/gilberto-gerlach.webp'
$appImagem = RodarDocker inspect --format '{{.Image}}' $app
$dbImagem = RodarDocker inspect --format '{{.Image}}' $db
RodarDocker tag $appImagem museu-apresentacao:2026.2
RodarDocker tag $dbImagem museu-mysql-apresentacao:2026.2
if (Test-Path imagens-docker.tar) { throw 'Ja existe imagens-docker.tar nesta pasta.' }
RodarDocker image save -o imagens-docker.tar.partial museu-apresentacao:2026.2 museu-mysql-apresentacao:2026.2
Move-Item -LiteralPath imagens-docker.tar.partial -Destination imagens-docker.tar
Write-Output 'Leve imagens-docker.tar junto do pacote para iniciar sem build em um PC de mesma arquitetura.'

if ($ComEstadoLocal) {
    if (Test-Path estado-local) { throw 'Ja existe estado-local. Use uma pasta nova para outro snapshot.' }
    $temp = 'estado-parcial-' + [guid]::NewGuid().ToString('N')
    New-Item -ItemType Directory $temp | Out-Null
    $id = [guid]::NewGuid().ToString('N')
    try {
        RodarDocker exec $db sh -ec ('MYSQL_PWD=$MYSQL_ROOT_PASSWORD mysqldump -uroot --single-transaction --quick --hex-blob --no-tablespaces --set-gtid-purged=OFF $MYSQL_DATABASE > /tmp/' + $id + '.sql')
        RodarDocker cp ("${db}:/tmp/$id.sql") "$temp/banco.sql"
        RodarDocker exec $app tar cf "/tmp/$id.tar" -C /app/uploads .
        RodarDocker cp ("${app}:/tmp/$id.tar") "$temp/uploads.tar"
        if ((Get-Item "$temp/banco.sql").Length -lt 1 -or (Get-Item "$temp/uploads.tar").Length -lt 512) { throw 'Exportacao incompleta.' }
        Move-Item -LiteralPath $temp -Destination estado-local
    } finally {
        & docker exec $db rm -f "/tmp/$id.sql"
        & docker exec $app rm -f "/tmp/$id.tar"
    }
    Write-Output 'Estado privado salvo. Leve estado-local ao PC de demonstracao junto das imagens.'
}
