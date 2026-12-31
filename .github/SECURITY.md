English · [简体中文](SECURITY.zh-CN.md)

# Security and private information

Report privately to the repository maintainer any problem that leaks a role, a hand or a cookie, or that lets a player act as someone else. Include steps to reproduce with private details removed, the affected commit and the behaviour you expected. Do not paste a real room's full state, request cookies or access tokens into an issue.

A client should receive only its own private information. The server must check the player's identity, the phase and the target of every action. It saves state atomically against the room's revision and uses action receipts so that an action cannot run twice. Check every new public event, log entry and projected field for leaks.

Production credentials are never written into the source. The project ID and logical database binding in `.openai/hosting.json` and the Worker and database names in `scripts/deploy/qixuanchu.json` are not secrets. `.env*`, `.wrangler` and local execution profiles are ignored by Git. This repository is public, so anything committed is visible to everyone. If a credential enters the history, revoke or rotate it first, then coordinate cleaning the history.

The automated checks are not a professional security audit, and they do not prove availability under arbitrary concurrent load.
