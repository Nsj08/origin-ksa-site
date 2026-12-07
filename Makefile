PYTHON ?= python3
RUN_DATE := $(shell date -u +%F)
.PHONY: report owner-tests
report:
	npm run build
	node eval/search.mjs --use-build --date $(RUN_DATE) --label ml-reference
	$(PYTHON) -m ml.experiment --reference eval/results/$(RUN_DATE)-ml-reference.json

owner-tests:
	$(PYTHON) -m pytest -q ml/owner_contract.py
