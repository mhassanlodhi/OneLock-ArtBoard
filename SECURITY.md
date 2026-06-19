# Security Policy

## Reporting a Vulnerability

If you discover a security issue, please report it privately rather than opening a public issue.

Contact: [lodhihassan27@gmail.com](mailto:lodhihassan27@gmail.com)

Please include steps to reproduce and any relevant logs. Do not include secrets or `.env` contents in your report.

## Sensitive files

Never commit:

- `.env` and `client/.env`
- API keys, OAuth client secrets, or JWT secrets
- Private keys (`.pem`, `.key`, etc.)

Use the provided `*.env.example` files as templates only.
