# Security Policy

## Supported Versions

| Version | Supported |
| :--- | :---: |
| `1.0.x` / `1.0.0-beta.x` | Yes |

## Reporting a Vulnerability

AniMulator runs inside Adobe After Effects (CEP), serves local assets over `127.0.0.1`, stores user data in `%APPDATA%\AniMulator\`, and optionally launches portable binaries (PPSSPP and Ruffle Desktop).

If you discover a security vulnerability (such as path traversal, command injection, unsafe file handling, or update verification issues), please **do not open a public GitHub issue**.

Instead:
1. Use GitHub's **Private Vulnerability Reporting** under the **Security -> Advisories** tab on this repository.
2. Include steps to reproduce, affected After Effects version, OS, and any relevant logs.

We will acknowledge reports as quickly as possible and coordinate a fix before public disclosure.
