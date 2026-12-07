"""Prepara o ZIP do Notion fora da pasta do site. Requer Pillow e heif-convert para HEIC."""
import argparse
import csv
import hashlib
import io
import json
import os
from pathlib import Path
import re
import struct
import subprocess
import tempfile
from urllib.parse import unquote, urlsplit, parse_qs
import zipfile
import zlib

from PIL import Image, ImageOps


def identidade(url):
    partes = urlsplit(url)
    if partes.scheme not in ("http", "https") or not partes.netloc:
        raise ValueError(f"URL de origem inválida: {url!r}")
    if partes.hostname == "drive.google.com":
        match = re.search(r"/(?:folders|d)/([\w-]+)", partes.path)
        codigo = match[1] if match else parse_qs(partes.query).get("id", [None])[0]
        if codigo:
            url = "drive:" + codigo
    return hashlib.sha256(url.encode()).hexdigest()


def limpar_exif_png(dados):
    # Duas fotografias do acervo têm pixels íntegros e um bloco EXIF com CRC inválido.
    offset = 8
    while offset + 12 <= len(dados):
        tamanho = int.from_bytes(dados[offset:offset+4], "big")
        fim = offset + 8 + tamanho
        tipo = dados[offset+4:offset+8]
        if fim + 4 > len(dados) or tipo == b"IDAT":
            break
        if tipo == b"eXIf" and zlib.crc32(dados[offset+4:fim]) != int.from_bytes(dados[fim:fim+4], "big"):
            return dados[:offset] + dados[fim+4:]
        offset = fim + 4
    return dados


def preparar(arquivo, destino, conversor):
    destino.mkdir(parents=True, exist_ok=True)
    midias = destino / "midias"
    midias.mkdir(exist_ok=True)
    fichas, arquivos, vistos = [], {}, set()

    def gravar(dados, ext):
        nome = hashlib.sha256(dados).hexdigest() + ext
        alvo = midias / nome
        if not alvo.exists():
            tmp = temporario / nome
            tmp.write_bytes(dados)
            os.replace(tmp, alvo)
        return nome

    def converter(ref, modelo):
        caminho = unquote(ref.strip())
        if caminho in arquivos:
            return arquivos[caminho]
        dados = pacote.read(caminho)
        if modelo:
            if dados[:4] != b"glTF" or struct.unpack_from("<II", dados, 4) != (2, len(dados)):
                raise ValueError(f"GLB inválido: {caminho}")
            resultado = gravar(dados, ".glb")
        else:
            origem = io.BytesIO(limpar_exif_png(dados) if caminho.lower().endswith(".png") else dados)
            if caminho.lower().endswith((".heic", ".heif")):
                entrada, saida = temporario / "entrada.heic", temporario / "convertida.png"
                entrada.write_bytes(dados)
                saida.unlink(missing_ok=True)
                subprocess.run([conversor, str(entrada), str(saida)], check=True, stdout=subprocess.DEVNULL)
                origem = saida
            with Image.open(origem) as foto:
                imagem = ImageOps.exif_transpose(foto)
                resultado = {}
                for chave, tamanho, qualidade in [("foto", 1600, 81), ("miniatura", 480, 75)]:
                    imagem.thumbnail((tamanho, tamanho), Image.Resampling.LANCZOS)
                    buffer = io.BytesIO()
                    imagem.save(buffer, "WEBP", quality=qualidade, method=4, exif=b"")
                    resultado[chave] = gravar(buffer.getvalue(), ".webp")
        arquivos[caminho] = resultado
        return resultado

    with zipfile.ZipFile(arquivo) as pacote, tempfile.TemporaryDirectory(dir=destino) as tmp:
        temporario = Path(tmp)
        tabelas = [n for n in pacote.namelist() if n.lower().endswith(".csv") and not n.endswith("_all.csv")]
        if len(tabelas) != 1:
            raise ValueError("Esperada uma tabela de acervo principal.")
        with pacote.open(tabelas[0]) as origem:
            for row in csv.DictReader(io.TextIOWrapper(origem, encoding="utf-8-sig", newline="")):
                chave = identidade(row["URL"].strip())
                if chave in vistos or not row["Nome"].strip():
                    raise ValueError("URL repetida ou peça sem nome: " + row["Nome"])
                vistos.add(chave)
                def anexos(coluna, modelo=False):
                    return [converter(ref, modelo) for ref in row[coluna].split(", ") if ref.strip()]
                fichas.append(dict(chave=chave, dados=row, fotos=anexos("Arquivos e mídia"), modelos=anexos("Modelo 3D", True)))
        tmp_manifesto = temporario / "catalogo.json"
        tmp_manifesto.write_text(json.dumps(fichas, ensure_ascii=False), encoding="utf-8")
        os.replace(tmp_manifesto, destino / "catalogo.json")
    print(f"{len(fichas)} fichas preparadas em {destino}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("zip", type=Path)
    parser.add_argument("destino", type=Path)
    parser.add_argument("--heif-convert", default="heif-convert")
    args = parser.parse_args()
    preparar(args.zip, args.destino, args.heif_convert)
