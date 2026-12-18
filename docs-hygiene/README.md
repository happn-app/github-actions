## About

Checks the markdown files a pull request changes, in two tiers of different severity:

1. **Banned tokens fail the check.** A repository bans the names that must not come back into its
   docs, such as those of a stack it left, except in the files that cite them as history.
2. **Unresolved links only warn.** A markdown link, or a backticked path under one of the
   repository's top-level folders, that points at nothing. Docs legitimately hold illustrative
   paths, and a check that cries wolf gets switched off.

The reusable workflow is [`.github/workflows/docs-hygiene.yml`](../.github/workflows/docs-hygiene.yml).
It runs [`check-docs.mts`](check-docs.mts) from this repository, at the version the caller runs, on
the files the pull request changes, compared with the point where it left its base branch. The
script is TypeScript, which Node 24 runs as is: no dependency, no build step.

## Usage

Call it at `master`, on `pull_request` and, with a merge queue, `merge_group`: on any other event
there is no base to compare with, and the job fails. Any path filter stays with the caller.

```yaml
name: Docs hygiene

on:
  pull_request:
  merge_group:

jobs:
  docs:
    name: Docs hygiene
    uses: happn-app/github-actions/.github/workflows/docs-hygiene.yml@master
    with:
      banned: 'backstage|yarn'
      allowlist: '^(README\.md|docs/adr/.*\.md)$'
      roots: 'core|server|docs|\.github'
```

| Input       | Default           |                                                                                         |
|-------------|-------------------|-----------------------------------------------------------------------------------------|
| `banned`    | empty             | Extended regular expression of the banned tokens, matched case-insensitively. Empty bans nothing |
| `allowlist` | empty             | Extended regular expression of the paths allowed to contain a banned token              |
| `roots`     | empty             | Extended regular expression of the top-level folders whose backticked paths are checked. Empty checks none |
| `runs-on`   | `arc-runner-tiny` | Runner label                                                                            |

Make the check required on the default branch, `docs / check-docs` with the job ids above, or list
`docs` in the `needs` of the job that aggregates the caller's checks. An invalid `banned`,
`allowlist` or `roots` pattern fails it.

## Running it locally

The script needs Node 24 or later, and nothing else. From the root of the repository, with the
same values as the caller, and with no argument to check every tracked markdown file:

```bash
curl -fsSLo "${TMPDIR:-/tmp}/check-docs.mts" https://raw.githubusercontent.com/happn-app/github-actions/master/docs-hygiene/check-docs.mts
DOCS_BANNED='backstage|yarn' DOCS_ALLOWLIST='^(README\.md|docs/adr/.*\.md)$' DOCS_ROOTS='core|server|docs|\.github' node "${TMPDIR:-/tmp}/check-docs.mts"
```
