# Dependency review

Reviewed the 11 open Dependabot proposals in the public release repository on 7 December 2026.

| PR | Decision |
| --- | --- |
| [#1](https://github.com/Nsj08/origin-ksa-site/pull/1), [#3](https://github.com/Nsj08/origin-ksa-site/pull/3), [#4](https://github.com/Nsj08/origin-ksa-site/pull/4), [#5](https://github.com/Nsj08/origin-ksa-site/pull/5) | Updated setup-node and setup-python to 7.1.0, checkout to 7.0.1 and pnpm/action-setup to 6.1.1. Verified the commit pins against the upstream release tags. The workflow retains Node 24, Python 3.12, pnpm 10.34.9 and checkout without persisted credentials. |
| [#2](https://github.com/Nsj08/origin-ksa-site/pull/2) | Updated the report and Pages archive uploader to 7.0.2. The Pages archive stays in the default archived upload format. |
| [#7](https://github.com/Nsj08/origin-ksa-site/pull/7), [#10](https://github.com/Nsj08/origin-ksa-site/pull/10), [#11](https://github.com/Nsj08/origin-ksa-site/pull/11) | Updated Astro to 7.4.13, HTML Validate to 11.23.0 and Python Packaging to 26.4. |
| [#12](https://github.com/Nsj08/origin-ksa-site/pull/12) | Kept the Node 24 declarations to match the workflow's Node 24 runtime. The proposed Node 26 declarations describe APIs that are unavailable at the runtime version this workflow exercises. |
| [#13](https://github.com/Nsj08/origin-ksa-site/pull/13) | Updated Canvas to 1.2.1 for image generation. |
| [#14](https://github.com/Nsj08/origin-ksa-site/pull/14) | The refreshed QA lockfile resolves Minimatch 11.0.11, which includes the proposed fix. Its cache advisory affects 11.0.6 through 11.0.9. [GHSA-3924-r96c-gp9w](https://github.com/advisories/GHSA-3924-r96c-gp9w) |

Lighthouse CI 0.16.1 pulled an older Chrome Launcher and a vulnerable Glob through Rimraf 3. The QA manifest pins the latest Chrome Launcher version already used by Lighthouse, 1.2.3, for Lighthouse CI as well. This removes that old Glob path. [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g)
