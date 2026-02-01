.PHONY: help install clean quality quality-fix lint lint-fix format format-check type-check test test-watch test-coverage test-all acceptance android build build-check prebuild setup fix check

# Color codes for output
RED := \033[0;31m
GREEN := \033[0;32m
YELLOW := \033[0;33m
BLUE := \033[0;34m
CYAN := \033[0;36m
NC := \033[0m # No Color

# Default target
.DEFAULT_GOAL := help

##@ Help
help: ## Show this help message
	@echo "$(BLUE)================================$(NC)"
	@echo "$(BLUE)MyApp - Build & Test Commands$(NC)"
	@echo "$(BLUE)================================$(NC)"
	@echo ""
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "$(CYAN)%-20s$(NC) %s\n", $$1, $$2}'
	@echo ""
	@echo "$(YELLOW)Examples:$(NC)"
	@echo "  make check          # Run all quality checks"
	@echo "  make fix            # Fix all issues automatically"
	@echo "  make test           # Run all tests"
	@echo "  make prebuild       # Complete pre-build check"
	@echo ""

##@ Setup & Install
install: ## Install dependencies
	@echo "$(CYAN)📦 Installing dependencies...$(NC)"
	npm install
	@echo "$(GREEN)✓ Dependencies installed$(NC)"

setup: ## Setup development environment
	@echo "$(CYAN)🚀 Setting up development environment...$(NC)"
	npm install
	npx husky install
	@echo "$(GREEN)✓ Development environment ready$(NC)"

##@ Quality Checks (Group)
quality: ## Run all quality checks (lint, format, typecheck)
	@echo "$(CYAN)🔍 Running quality checks...$(NC)"
	@echo "$(YELLOW)→ Running ESLint...$(NC)"
	@npm run lint || (echo "$(RED)❌ ESLint failed$(NC)" && exit 1)
	@echo "$(YELLOW)→ Checking Prettier formatting...$(NC)"
	@npm run format:check || (echo "$(RED)❌ Prettier formatting issues$(NC)" && exit 1)
	@echo "$(YELLOW)→ Checking TypeScript...$(NC)"
	@npm run type-check || (echo "$(RED)❌ TypeScript errors$(NC)" && exit 1)
	@echo "$(GREEN)✓ All quality checks passed$(NC)"

quality-fix: ## Fix all quality issues (lint + format)
	@echo "$(CYAN)🔧 Fixing quality issues...$(NC)"
	@echo "$(YELLOW)→ Fixing ESLint issues...$(NC)"
	npm run lint:fix
	@echo "$(YELLOW)→ Formatting with Prettier...$(NC)"
	npm run format
	@echo "$(GREEN)✓ Quality issues fixed$(NC)"

fix: quality-fix ## Alias for quality-fix

##@ Individual Quality Checks
lint: ## Run ESLint
	@echo "$(CYAN)🔍 Running ESLint...$(NC)"
	npm run lint

lint-fix: ## Fix ESLint issues automatically
	@echo "$(CYAN)🔧 Fixing ESLint issues...$(NC)"
	npm run lint:fix

format: ## Format code with Prettier
	@echo "$(CYAN)🎨 Formatting with Prettier...$(NC)"
	npm run format

format-check: ## Check Prettier formatting
	@echo "$(CYAN)✓ Checking Prettier formatting...$(NC)"
	npm run format:check

type-check: ## Check TypeScript types
	@echo "$(CYAN)📝 Checking TypeScript...$(NC)"
	npm run type-check

##@ Tests (Group)
test: ## Run all Jest unit tests
	@echo "$(CYAN)🧪 Running Jest tests...$(NC)"
	npm run test -- --passWithNoTests

test-watch: ## Run Jest tests in watch mode
	@echo "$(CYAN)🧪 Running Jest tests (watch mode)...$(NC)"
	npm run test:watch

test-coverage: ## Run Jest tests with coverage report
	@echo "$(CYAN)📊 Running Jest tests with coverage...$(NC)"
	npm run test:coverage

acceptance: ## Run Playwright acceptance tests
	@echo "$(CYAN)🎭 Running Playwright tests...$(NC)"
	npm run test:acceptance

acceptance-ui: ## Run Playwright tests with UI
	@echo "$(CYAN)🎭 Running Playwright tests (UI mode)...$(NC)"
	npm run test:acceptance:ui

acceptance-headed: ## Run Playwright tests with visible browser
	@echo "$(CYAN)🎭 Running Playwright tests (headed mode)...$(NC)"
	npm run test:acceptance:headed

acceptance-debug: ## Run Playwright tests in debug mode
	@echo "$(CYAN)🎭 Running Playwright tests (debug mode)...$(NC)"
	npm run test:acceptance:debug

test-all: ## Run all tests (unit + acceptance)
	@echo "$(CYAN)🧪 Running all tests...$(NC)"
	@echo "$(YELLOW)→ Unit tests...$(NC)"
	@npm run test:coverage || (echo "$(RED)❌ Unit tests failed$(NC)" && exit 1)
	@echo "$(YELLOW)→ Acceptance tests...$(NC)"
	@npm run test:acceptance || (echo "$(RED)❌ Acceptance tests failed$(NC)" && exit 1)
	@echo "$(GREEN)✓ All tests passed$(NC)"

##@ Build & Android
android: ## Run app on Android
	@echo "$(CYAN)📱 Building and running on Android...$(NC)"
	npm run android

android-build: ## Build Android APK (debug)
	@echo "$(CYAN)📦 Building Android APK...$(NC)"
	npm run android:build

build: android-build ## Alias for android-build

build-check: ## Check Android build compilation
	@echo "$(CYAN)🔍 Checking Android build...$(NC)"
	npm run android:build:check

##@ Complete Workflows
check: quality ## Alias for quality (run all quality checks)

prebuild: quality test-all android-build ## Complete pre-build: quality + tests + build
	@echo "$(GREEN)✅ Pre-build checks complete$(NC)"

clean: ## Clean build artifacts
	@echo "$(CYAN)🧹 Cleaning artifacts...$(NC)"
	@rm -rf build dist coverage
	@echo "$(GREEN)✓ Cleaned$(NC)"

start: ## Start Metro bundler
	@echo "$(CYAN)🚀 Starting Metro bundler...$(NC)"
	npm start

##@ Recommended Workflows
pr-check: quality test-all build-check ## Check if code is ready for PR (quality + tests + build)
	@echo "$(GREEN)✅ Code ready for PR$(NC)"

dev: lint test ## Quick check during development

full-check: quality test-all android-build ## Complete check including Android build
	@echo "$(GREEN)✅ Full check complete$(NC)"

##@ Information
info: ## Show project information
	@echo "$(BLUE)================================$(NC)"
	@echo "$(BLUE)MyApp - Project Information$(NC)"
	@echo "$(BLUE)================================$(NC)"
	@echo ""
	@echo "$(CYAN)Node:$(NC) $(shell node --version)"
	@echo "$(CYAN)npm:$(NC) $(shell npm --version)"
	@echo "$(CYAN)Git:$(NC) $(shell git --version 2>/dev/null || echo 'not installed')"
	@echo ""
	@echo "$(CYAN)Available tools:$(NC)"
	@echo "  ✓ ESLint"
	@echo "  ✓ Prettier"
	@echo "  ✓ TypeScript"
	@echo "  ✓ Jest"
	@echo "  ✓ Playwright"
	@echo ""

.PHONY: version
version: ## Show version information
	@echo "$(BLUE)Makefile Version: 1.0$(NC)"
	@echo "$(BLUE)Node: $(shell node --version)$(NC)"
	@echo "$(BLUE)npm: $(shell npm --version)$(NC)"
