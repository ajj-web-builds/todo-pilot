# Changelog

All notable changes. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Add an entry in every PR.

## [Unreleased]
- Test: Codex trigger check (do not merge).

### Fixed
- Added a regression test for temporary empty writes while restoring saved tasks (#6).
- Claude workflow: gave the job token write access to contents, pull requests and issues so @claude can push its branch and open a PR; merging stays human-only.

### Added
- Pilot 1 to-do list: add, edit, complete, delete, deadlines (local time), sorting, overdue and due-today labels, All/Active/Completed filters, and localStorage persistence (`todo-pilot:v1`). Closes #1.
- Starter app: home page and /api/health route.
- CI (lint, typecheck, unit, build, Playwright, Lighthouse, audit, secret scan), CodeQL, Dependabot.
- Claude Code workflow, issue and PR templates, builder rules (AGENTS.md, CLAUDE.md).
