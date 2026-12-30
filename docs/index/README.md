# MobileID Documentation

## Guide

- [Product overview](../guide/overview.md)
- [Architecture](../guide/architecture.md)
- [Repository layout](../guide/repository-layout.md)
- [Backend](../guide/backend.md)
- [Frontend](../guide/frontend.md)
- [Local development](../guide/local-development.md)

## Reference

- [Configuration](../reference/configuration.md)
- [API endpoints and payloads](../reference/api.md)
- [SQL and DynamoDB storage](../reference/data-storage.md)

## Development

- [Testing and quality](../development/testing.md)
- [CI and security](../development/ci.md)
- [Coding and change conventions](../development/conventions.md)
- [Contribution workflow](../../CONTRIBUTING.md)

## Operations

- [Deployment basics](../operations/deployment.md)
- [Production runbook](../operations/runbook.md)
- [Troubleshooting](../operations/troubleshooting.md)

## Structure Checks

Run `python3 scripts/check_structure.py` from the repository root. The checker
enforces 200 lines per text file, 8 direct files per directory, and no mixture of
direct files and subdirectories.

The repository root, frontend package root (`pages/`), and static site root
(`pages/public/`) retain their tool-required entry files. Other maintained
project directories follow the branch-or-leaf rule. Dependencies, build output,
caches, local tool metadata, and generated artifacts use the existing checker
exclusions.
