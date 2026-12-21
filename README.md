## Collection of `Github actions` workflows

**Directory structure:**
* [gcloud](gcloud): opinionated workflows to deploy various resources on GCP
  * [cloudrun](gcloud/cloudrun): `Cloudrun` workflow
  * [pubsub](gcloud/pubsub): `Pub/sub` workflow
* [now](now): workflow to deploy on `Zeit/Now`
* [remote-testing](remote-testing): workflow to launch a remote `npm test`
* [comment](comment): workflow to add a comment on a `github` repository
* [docs-hygiene](docs-hygiene): reusable workflow checking the markdown files of a pull request for banned tokens and unresolved links
* [gradle](gradle): reusable workflows running a Gradle build on a pull request
* [gitops](gitops): workflows for the `gitops` repository
  * [deploy-changelog](gitops/deploy-changelog): write the changelog of the deployed backend releases in a pull request, and post it to Slack once merged

Each workflow must be written in YAML and have a `.yml` extension. They also need a corresponding `README.md` file to explain their purpose.