#!/usr/bin/env bash
# Pattern: type/[TICKET-123-]kebab-case, e.g. feature/OA-123-add-login

BRANCH_NAME=$(git symbolic-ref --short HEAD 2>/dev/null)

if [ -z "$BRANCH_NAME" ]; then
  exit 0
fi

ALLOWED_BRANCHES="^(main|master|develop|staging|production|release/.+|hotfix/.+)$"

if [[ "$BRANCH_NAME" =~ $ALLOWED_BRANCHES ]]; then
  exit 0
fi

BRANCH_PATTERN="^(feature|bugfix|fix|hotfix|chore|docs|refactor|test|ci|perf|build|style|revert)\/([A-Z]+-[0-9]+-)?[a-z0-9]+(-[a-z0-9]+)*$"

if [[ ! "$BRANCH_NAME" =~ $BRANCH_PATTERN ]]; then
  echo ""
  echo "ERROR: Invalid branch name: '$BRANCH_NAME'"
  echo ""
  echo "Branch names must follow the pattern:"
  echo "  type/ticket-description"
  echo ""
  echo "Allowed types:"
  echo "  feature, bugfix, fix, hotfix, chore, docs, refactor,"
  echo "  test, ci, perf, build, style, revert"
  echo ""
  echo "Examples:"
  echo "  feature/OA-123-add-user-authentication"
  echo "  bugfix/OA-456-fix-login-crash"
  echo "  chore/update-dependencies"
  echo "  docs/readme-update"
  echo ""
  echo "Protected branches (always allowed):"
  echo "  main, master, develop, staging, production, release/*, hotfix/*"
  echo ""
  exit 1
fi

exit 0