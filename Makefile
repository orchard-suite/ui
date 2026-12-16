# `make check` is the gate before a commit: it typechecks, runs the tests,
# builds `dist`, and fails when the built `dist` is not the one committed,
# since a member installs the package from a tag and takes `dist` as it is.
# `make land` lands: release-damnit runs this check on the tree that lands
# and signs its proof. From a worktree: make land BRANCH=<branch>.
SHELL := /bin/bash

.PHONY: check build land

check: node_modules
	npm run -s typecheck
	bun test src
	npm run -s build
	@git diff --quiet --exit-code -- dist && test -z "$$(git ls-files --others --exclude-standard dist)" || { git status --short dist; echo "check: dist is not what the source builds: commit the built dist" >&2; exit 1; }
	@if command -v hedge >/dev/null; then hedge audit; else echo "check: hedge is not installed here" >&2; fi

build: node_modules
	npm run -s build

node_modules: package.json bun.lock
	bun install --frozen-lockfile
	@touch node_modules

land:
	release-damnit land $(BRANCH)
