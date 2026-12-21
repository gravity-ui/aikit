# Releasing AIKit 2 and 3

| Branch       | Stable npm tag | Preview npm tag | Dependencies |
| ------------ | -------------- | --------------- | ------------ |
| `main`       | `latest`       | `beta-v3`       | UIKit 8      |
| `release/v2` | `release-v2`   | `beta-v2`       | UIKit 7      |

Versions and changelogs advance independently. A shared feature can ship as 3.1.0 and 2.29.0. Releases are not an atomic operation across branches.

## Proposed v4 cutover

Keep the v4 integration PR in draft. The table above applies until the cutover.
Do not merge the breaking changes or label them for backport while the current
3.x and 2.x releases are being prepared.

1. Complete the pending 3.x and 2.x releases independently. Verify each Git tag,
   npm version and distribution tag. Record the last published v3 commit.
2. Before the first v4 merge, create and protect `release/v3` from that verified
   v3 tag. Preserve its manifests, changelog and UIKit 8 test matrix. Require the
   aggregate Tests check on that branch. Keep `release/v2` on UIKit 7.
3. Prepare the release changes separately. Update branch filters, release-please,
   the major guard and its base-version tests, prereleases, recovery, GitHub Latest
   selection and backport routing. Explicitly map every branch and reject unknown
   branches. The existing fallback to `release-v2` cannot handle a third line.
4. Test the transition on the proposed merge commit before enabling publication.
   The major guard must accept the approved 3-to-4 transition only once and reject
   cross-major bumps on maintenance branches. Verify both manifest versions,
   including the lockfile root, and keep release auto-merge off during cutover.
5. After release approval, publish a v4 preview first. Verify the packed consumer
   tests and a downstream upgrade before promoting v4 to `latest`. Verify that
   recovery and maintenance publications preserve the latest stable v4 release.

| Proposed branch | Stable npm tag | Preview npm tag |
| --------------- | -------------- | --------------- |
| `main`          | `latest`       | `beta-v4`       |
| `release/v3`    | `release-v3`   | `beta-v3`       |
| `release/v2`    | `release-v2`   | `beta-v2`       |

## One-time setup

1. Apply the workflow changes to the current `main` (AIKit 3), not the old 2.28.0 checkout.
2. Create `release/v2` from `v2.28.0`. Copy the release infrastructure changes to it, including `scripts/release/check-major.cjs`. Keep its package manifests, changelog, source code and UIKit 7 dependencies. Do not merge `main` into this branch. On `main`, keep the UIKit matrix `[locked, '8.0.0']`; on `release/v2`, use `[locked]` to test its UIKit 7 lockfile. Keep the aggregate `Tests` job on both branches so branch protection uses the same check name.
3. Create the `backport-v2` label. Enable squash merging and GitHub's **Allow auto-merge** repository setting.
4. Protect both branches. Inspect active repository rulesets as well as classic branch protection; preserve existing review and merge-queue requirements. Require `Release Major`, `Verify Files`, `Tests`, `Visual Tests` and `Lint PR Title`, with checks against the latest base branch. Do not allow the automation app to bypass checks. Additional required human reviews will still require human approval; auto-merge does not bypass them.
5. Ensure the existing Gravity UI app has contents and pull request write permissions on this repository. Its installation token creates PRs so their CI workflows run.
6. Set repository variable `RELEASE_BOT_LOGIN` to the exact login of the app account that creates release-please PRs (including `[bot]` when present). The verified author of release PR #288 is `gravity-ui[bot]`; recheck the author if the app installation changes.
7. Verify that all five required check names have reported on a PR into each branch, including the aggregate `Tests` job. Only after branch protection is configured, set repository variable `RELEASE_AUTOMERGE` to `true`. Until then backport and release PRs require manual merging.
8. Test one compatible fix end to end. Verify that the backport checks run against UIKit 7 and that publishing 2.x leaves npm `latest` pointing to 3.x.

## Daily workflow

- Develop changes in a PR targeting `main`, using a conventional `feat:` or `fix:` title and squash merge.
- Add `backport-v2` before merging when the change should also ship in AIKit 2. If you add the label after merging or need to retry a backport, run **Backport** from `main` with the original PR number.
- After merging, release-please prepares the 3.x release PR. Backport automation separately creates a PR into `release/v2`, preserving the original title for version calculation.
- With auto-merge enabled, compatible backports and release PRs merge once required checks and reviews pass. Each branch then publishes its own release.
- Do not label release PRs for backport. Version bumps, changelogs, breaking changes and UIKit 8 migrations must not be copied to 2.x.

The privileged backport workflow checks out the trusted base branch and never installs dependencies or runs PR scripts. PR validation runs in normal pull request workflows.

## Conflicts and compatibility

A clean cherry-pick is not proof of UIKit 7 compatibility. Both branches must run build, type, unit and visual checks. Visual tests use the existing Playwright container workflow.

If cherry-picking fails, the backport workflow fails and the action reports the conflict on the original PR. Manually cherry-pick/adapt the change into a branch based on `release/v2` and open a normal PR with a conventional title. The 3.x release continues independently. Never resolve conflicts by copying the 3.x package manifest or lockfile over 2.x.

`Release Major` rejects prereleases, mismatched lockfile versions, unexpected majors and version downgrades against the PR base (or the previous push / merge-group base). A breaking change intended for a new major needs an explicit update of the branch policy; it cannot silently turn `release/v2` into 3.x or `main` into 4.x.

## Manual prereleases

Open **Actions → PR Prerelease → Run workflow** and leave **Use workflow from** set to `main`.

- To preview a pull request, enter its number, leave the source branch empty, and keep `auto`. The workflow builds the merge commit of an open PR from this repository into `main` or `release/v2` and posts the install command on the PR.
- To preview a branch, enter its name, leave the PR number empty, and select `beta-v3` for AIKit 3 or `beta-v2` for AIKit 2. A branch preview does not require a PR.

The run summary shows the source commit, npm tag, and exact install command. Install the exact version for reproducible testing. Each beta tag points to the most recently published preview in its release line.

## Operational notes

- Release Please calculates versions and changelogs and creates draft GitHub releases. Run Release Please in `github-release` mode first. The workflow publishes the draft with an explicit Latest policy, verifies that its Git tag exists, and publishes npm. Only then run Release Please in `release-pr` mode to prepare the next PR. Never use its combined mode while GitHub releases remain drafts: the next PR can lose the release tag as its history boundary. Only release PRs from the configured bot, with the expected branch prefix and release label, changing only manifests and changelog are eligible for automatic merging.
- GitHub Latest and npm dist-tags are independent. Publish 3.x GitHub releases with `make_latest=true` and 2.x with `make_latest=false`. Use `release-v2` for npm: npm rejects `v2` because it is a valid SemVer range.
- Publishing runs are serialized per branch. A failure in one release line does not block the other.
- If npm publication fails after a GitHub release was created, inspect npm before retrying. A rerun does not guarantee republication of an already-created release. Use the manual **Recover npm Release** workflow with the exact published tag (for example `v2.28.1`). It checks branch ancestry, package identity and version, and refuses versions already present on npm. It publishes 2.x under `release-v2` and 3.x under `latest`. Never bump merely to retry or republish an existing version. Before recovering an older 3.x version, ensure it is still the version intended for npm `latest`.
- To pause automatic merging, set `RELEASE_AUTOMERGE` to `false`. This does not cancel already-enabled GitHub auto-merge requests; disable those on the affected PRs as well.

## Repairing GitHub Latest

If a maintenance release was previously marked Latest, edit the intended stable 3.x GitHub release and mark it as Latest. This changes GitHub metadata only, not npm dist-tags. The explicit policy prevents future 2.x releases from taking the badge. If publication stops after draft creation, inspect the draft and its target commit before manually publishing it with the matching Latest policy; then recover npm publication from the resulting tag if necessary.

If a faulty release PR repeats old changelog entries or proposes an older version, close it without merging. Do not delete published releases or their tags. Fix the release workflow before the next run; closing the PR alone does not fix its cause.

## Experimental APIs

The `/experimental` entry may change incompatibly only in minor releases. Patch releases preserve compatibility. Record migrations in release notes and use `feat(experimental):` for incompatible experimental changes. Stable API changes still follow normal major-version rules. See [the experimental API policy](experimental.md).
