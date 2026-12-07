"""Clona o banco local na primeira execução e testa o pacote em localhost:3100."""
import argparse
from pathlib import Path
import subprocess
import tempfile

RAIZ = Path(__file__).resolve().parents[1]
ORIGINAL = ["docker", "compose", "-f", "docker-compose.yml"]
TESTE = ORIGINAL + ["-f", "compose.ensaio.yml", "-p", "museu-ensaio-csv"]


def rodar(cmd, **kwargs):
    return subprocess.run(cmd, cwd=RAIZ, check=True, **kwargs)


def clonar(origem, destino):
    with tempfile.TemporaryFile() as arquivo:
        rodar(origem, stdout=arquivo)
        arquivo.seek(0)
        rodar(destino, stdin=arquivo)


def main(pacote):
    if not (pacote / "catalogo.json").is_file():
        raise ValueError("Prepare o pacote antes de iniciar o ensaio.")
    rodar(TESTE + ["build", "app"])
    rodar(TESTE + ["up", "-d", "--wait", "mysql"])
    mysql = ["exec", "-T", "mysql", "sh", "-ec"]
    cmd_mysql = 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql -uroot "$MYSQL_DATABASE"'
    qtd = rodar(TESTE + mysql + [cmd_mysql + ' -Nse "SHOW TABLES"'], capture_output=True).stdout
    if not qtd.strip():
        dump = 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysqldump --single-transaction --quick --no-tablespaces --set-gtid-purged=OFF --skip-add-drop-table -uroot "$MYSQL_DATABASE"'
        clonar(ORIGINAL + mysql + [dump], TESTE + mysql + [cmd_mysql])
        clonar(ORIGINAL + ["exec", "-T", "app", "tar", "-C", "/app/uploads", "-cf", "-", "."],
               TESTE + ["run", "-T", "--rm", "--no-deps", "app", "tar", "-C", "/app/uploads", "-xf", "-"])
        rodar(TESTE + mysql + [cmd_mysql + ' -e "CREATE TABLE _EnsaioCopiaPronta (id INT PRIMARY KEY)"'])
    else:
        rodar(TESTE + mysql + [cmd_mysql + ' -e "SELECT COUNT(*) FROM _EnsaioCopiaPronta"'])
    app = TESTE + ["run", "--rm", "--no-deps"]
    rodar(app + ["app", "node_modules/.bin/prisma", "migrate", "deploy"])
    importar = app + ["-v", str(pacote.resolve()) + ":/importacao:ro", "app", "node",
                     "scripts/importar-exportacao.mjs", "/importacao", "--substituir-demo"]
    rodar(importar)
    rodar(importar)
    rodar(TESTE + ["up", "-d", "--wait", "app"])
    print("Ensaio disponível em http://localhost:3100/acervo/completo")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pacote", type=Path)
    main(parser.parse_args().pacote)
