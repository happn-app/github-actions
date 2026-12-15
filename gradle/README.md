## About

Reusable workflows that run a Gradle build on a pull request. They live in
[`.github/workflows`](../.github/workflows), where GitHub requires them; this file documents them.

Call them at `master`: every change is reviewed here before it merges, and a caller picks it up on
its next run, with no bump of its own. Each one checks the repository out, sets up the JDK and
Gradle, then runs its tasks. The triggers, the concurrency group and the job that aggregates the
checks stay with the caller.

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

  tests:
    name: Tests
    uses: happn-app/github-actions/.github/workflows/gradle.yml@master
    with:
      tasks: allTests test
      runs-on: arc-runner-android
      chromium: true
```

| Input          | Default           |                                                                                    |
|----------------|-------------------|------------------------------------------------------------------------------------|
| `tasks`        | required          | Gradle tasks, separated by spaces. The job is named after them                      |
| `runs-on`      | `arc-runner-java` | Runner label. Use `arc-runner-android` when a task needs the Android SDK            |
| `java-version` | `21`              | JDK that runs Gradle. A toolchain the build declares is still provisioned by Gradle |
| `chromium`     | `false`           | Install Chromium with nix and export `CHROME_BIN`, for Kotlin/Wasm or Kotlin/JS browser tests. The runner needs nix |
