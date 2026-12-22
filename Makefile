.PHONY: dev dev-web build test

dev:
	wails dev --appargs "--db-path=db --log-output=logs.log"

dev-web:
	npm --prefix frontend run build && go run ./cmd/server --db-path=db --cddl-schemas-path=./tests/cddlschemas/default

build:
	wails build

test:
	go test ./...
	npm --prefix frontend run typecheck
	npm --prefix frontend test
