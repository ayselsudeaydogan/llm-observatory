.PHONY: setup dev-api dev-web test build

setup:
	python3 -m venv backend/.venv
	backend/.venv/bin/pip install -r backend/requirements.txt
	cd frontend && npm install

dev-api:
	cd backend && .venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000

dev-web:
	cd frontend && npm run dev

test:
	cd backend && .venv/bin/python -m pytest -q
	cd frontend && npm test

build:
	cd frontend && npm run typecheck && npm run build
