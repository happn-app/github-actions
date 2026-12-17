## About

Reusable workflows that run a Gradle build on a pull request. They live in
[`.github/workflows`](../.github/workflows), where GitHub requires them; this file documents them.

Call them at `master`: every change is reviewed here before it merges, and a caller picks it up on
its next run, with no bump of its own. Each one checks the repository out, sets up the JDK and
Gradle, then runs its tasks. The triggers, the concurrency group and the job that aggregates the
checks stay with the caller.

The arc runners have JDKs preinstalled but none on the `PATH`: `actions/setup-java` selects one, and
downloads nothing when the distribution matches the runner's. `arc-runner-java` has Temurin 11, 17,
21 and 25; `arc-runner-android` has Zulu 21 only. Gradle itself comes from the caller's wrapper, and
`gradle/actions/setup-gradle` caches `~/.gradle` between runs, with its open-source `basic` provider
on top of `actions/cache`: the default `enhanced` one is proprietary, and only in free preview for
private repositories. It writes that cache only from the default branch, and a pull request reads it:
a caller whose CI runs on pull requests only gets no cache until a workflow also runs on pushes to its
default branch.

## gradle.yml

Runs any Gradle tasks.

```yaml
jobs:
  build:
    name: Build
    uses: happn-app/github-actions/.github/workflows/gradle.yml@master
    with:
      tasks: assemble lint
      runs-on: arc-runner-android
      java-distribution: zulu

  tests:
    name: Tests
    uses: happn-app/github-actions/.github/workflows/gradle.yml@master
    with:
      tasks: allTests test
      runs-on: arc-runner-android
      java-distribution: zulu
      chromium: true

  detekt:
    name: detekt
    uses: happn-app/github-actions/.github/workflows/gradle.yml@master
    with:
      tasks: detekt
      reports: '**/build/reports/detekt/detekt.*'
```

| Input          | Default           |                                                                                    |
|----------------|-------------------|------------------------------------------------------------------------------------|
| `tasks`        | required          | Gradle tasks, separated by spaces. The job is named after them                      |
| `runs-on`      | `arc-runner-java` | Runner label. Use `arc-runner-android` when a task needs the Android SDK            |
| `java-version` | `21`              | JDK that runs Gradle. A toolchain the build declares is still provisioned by Gradle |
| `java-distribution` | `temurin`    | Distribution of that JDK. Use `zulu` on `arc-runner-android`, the one it has preinstalled |
| `chromium`     | `false`           | Export `CHROME_BIN` for Kotlin/Wasm or Kotlin/JS browser tests. It uses the runner's Chromium (`CHROME_BIN`, or `chromium`, `chromium-browser` or `google-chrome` on the `PATH`), and installs it with nix otherwise, which then needs nix on the runner |
| `reports`      | none              | Paths or globs, one per line, uploaded as the `<tasks> reports` artifact when the job fails |
