"""Cifra (o descifra) un JSON para la revisión interna, con la clave de /review/.

El repo y GitHub Pages son públicos: el texto íntegro del libro solo se sube cifrado.
La página lo lee con `await BSReview.loadSecret("<archivo>.enc.json")` (review/shell.js).

    python tools/review_crypt.py cifrar  original.json  review/<vista>/<nombre>.enc.json
    python tools/review_crypt.py descifrar review/<vista>/<nombre>.enc.json  [salida.json]

La clave sale de la variable REVIEW_KEY o del archivo REVIEW_KEY_FILE
(por defecto /mnt/project-files/revision-privada/clave.txt). Nunca la escribas en el repo,
y guarda el original en claro fuera del repo (p. ej. /mnt/project-files/revision-privada/<vista>/).

Formato: {"v":1,"kdf":"PBKDF2-SHA256","iter":N,"salt":b64,"iv":b64,"data":b64(AES-256-GCM)}.
"""
import base64, json, os, sys
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC

ITER = 250_000
b64 = lambda b: base64.b64encode(b).decode()


def key_text():
    if os.environ.get("REVIEW_KEY"):
        return os.environ["REVIEW_KEY"].strip()
    path = os.environ.get("REVIEW_KEY_FILE", "/mnt/project-files/revision-privada/clave.txt")
    with open(path, encoding="utf-8") as f:
        return f.read().strip()


def derive(salt, iters):
    kdf = PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=salt, iterations=iters)
    return kdf.derive(key_text().encode("utf-8"))


def encrypt(src, dst):
    with open(src, encoding="utf-8") as f:
        plain = json.dumps(json.load(f), ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    salt, iv = os.urandom(16), os.urandom(12)
    data = AESGCM(derive(salt, ITER)).encrypt(iv, plain, None)
    with open(dst, "w", encoding="utf-8") as f:
        json.dump({"v": 1, "kdf": "PBKDF2-SHA256", "iter": ITER, "salt": b64(salt), "iv": b64(iv), "data": b64(data)}, f)
    print(f"{dst}: {len(plain)} bytes cifrados")


def decrypt(src):
    with open(src, encoding="utf-8") as f:
        box = json.load(f)
    raw = base64.b64decode
    plain = AESGCM(derive(raw(box["salt"]), box["iter"])).decrypt(raw(box["iv"]), raw(box["data"]), None)
    return json.loads(plain)


if __name__ == "__main__":
    if len(sys.argv) >= 4 and sys.argv[1] == "cifrar":
        encrypt(sys.argv[2], sys.argv[3])
    elif len(sys.argv) >= 3 and sys.argv[1] == "descifrar":
        out = json.dumps(decrypt(sys.argv[2]), ensure_ascii=False, indent=1)
        if len(sys.argv) > 3:
            open(sys.argv[3], "w", encoding="utf-8").write(out)
        else:
            print(out)
    else:
        sys.exit(__doc__)
