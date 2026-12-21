#!/usr/bin/env python3
"""Generate salted SHA-256 account entries for js/auth.js.

Usage:
    python scripts/hash_password.py
    python scripts/hash_password.py --username mentor --role "Mentor UA" --display-name "Mentor UA"
"""

from __future__ import annotations

import argparse
import getpass
import hashlib
import json
import secrets


def hash_password(password: str, salt: str | None = None) -> tuple[str, str]:
    salt_hex = salt or secrets.token_hex(16)
    digest = hashlib.sha256(f"{salt_hex}:{password}".encode("utf-8")).hexdigest()
    return salt_hex, digest


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate salted SHA-256 hash for UA Insider login gate.")
    parser.add_argument("--username", help="Login username")
    parser.add_argument("--password", help="Plaintext password (omit to prompt securely)")
    parser.add_argument("--role", default="Học viên", help="Role label shown in sidebar user bar")
    parser.add_argument("--display-name", dest="display_name", default="", help="Display name (defaults to username)")
    args = parser.parse_args()

    username = (args.username or input("Username: ")).strip()
    if not username:
        raise SystemExit("Error: username cannot be empty.")

    password = args.password if args.password is not None else getpass.getpass("Password: ")
    if not password:
        raise SystemExit("Error: password cannot be empty.")

    display_name = (args.display_name or username).strip()
    salt_hex, digest_hex = hash_password(password)

    entry = {
        "username": username,
        "displayName": display_name,
        "role": args.role.strip() or "Học viên",
        "salt": salt_hex,
        "hash": digest_hex,
    }
    print("\nPaste this entry into USERS inside js/auth.js:\n")
    print(json.dumps(entry, ensure_ascii=False, indent=2) + ",")


if __name__ == "__main__":
    main()
