.PHONY: install lint test
install:
	npm ci
lint:
	npm run lint
test:
	npm test
