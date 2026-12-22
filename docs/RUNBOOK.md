# Runbook

## Environments
- **Production:** Vercel production deployment of the main branch.
- **Preview:** Vercel creates a preview URL for every pull request.

## Deploy
1. Open a PR from a branch. CI and the Vercel preview run automatically.
2. Nori reviews the preview against docs/ACCEPTANCE.md. Anthony approves go-live.
3. Merge to main. Vercel deploys production automatically.
4. Check /api/health on the production URL and update CHANGELOG.md.

## Rollback
- Fastest: in Vercel, Deployments, pick the last good deployment, Promote to Production (or `vercel rollback`).
- Then revert the bad commit on main through a PR (`git revert`) so the repo matches production.

## Environment variables
Names are listed in .env.example (placeholders only). Set real values in Vercel (Project Settings, Environment Variables) for Production and Preview, and in GitHub only if CI needs them. Never commit values.

| Name | Where used | Notes |
| --- | --- | --- |
| (none yet) | | |

GitHub secret for the build agents: `CLAUDE_CODE_OAUTH_TOKEN` (Claude Code workflow).

## Monitoring
- Uptime check on /api/health (every 5 minutes) with alert to Anthony.
- Review Vercel runtime logs and error rate after each deploy.
- CI runs on every PR and on main.

## Upkeep (Nori's checklist)
- **Weekly:** review and merge Dependabot PRs after CI passes; glance at errors in Vercel logs.
- **Monthly:** run Lighthouse on production, review `npm audit`, check CodeQL and secret scan results, rotate any tokens older than 90 days, confirm backups if a database is used.
- **Per release:** update CHANGELOG.md, verify rollback target exists.
- Log notable decisions in docs/DECISIONS.md.

## Incident response
1. Roll back (above). 2. Open a Bug issue with severity. 3. Fix forward with a failing test first. 4. Record cause and prevention in docs/DECISIONS.md.

## Branch protection (public pilot)
- In `ajj-web-builds/todo-pilot`, changes to `main` require a pull request and six GitHub Actions checks: `quality`, `e2e`, `lighthouse`, `audit`, `secrets`, and `codeql`.
- Administrator bypass is disabled. Protected-branch updates are restricted: `ajjimenez12` is authorized and the Hermes App is excluded. Force pushes and branch deletion are disabled. Builders must not push to `main` or merge their own PRs.
- GitHub does not require an approving review for this pilot. Independent AI review of the exact PR head is still required by process; record the verdict and repeat review if the head changes. Nori follows the existing review and merge checklist, and Anthony approves go-live.

## Plan limits (private repositories using this template)
- This public pilot's protection does not carry over to a private copy. GitHub Free organizations cannot enforce branch protection or branch rulesets on private repositories. Follow the team process until the organization has a plan that supports those controls (GitHub Team or Enterprise Cloud) and configures them for that repository.
- Check the private repository's eligibility for GitHub secret scanning, push protection, and code scanning separately. The `secrets` CI job uses gitleaks; this template's `codeql.yml` job runs only on public repositories.

## Build agents
- **Claude Code:** comment "@claude <task>" on an issue or PR. Needs secret CLAUDE_CODE_OAUTH_TOKEN and the Claude GitHub app.
- **Codex:** "@codex review" works on PRs once the repo is connected. For "@codex <task>" in issues and PRs, create a Codex cloud environment for the repo at chatgpt.com/codex (setup script: npm ci). Codex reads AGENTS.md.
- **Vercel:** install the Vercel GitHub app on the organization and import the repo to get preview URLs.
