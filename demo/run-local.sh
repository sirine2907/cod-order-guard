#!/usr/bin/env bash
# Starts n8n for the demo. All its data stays in .local/, which git ignores.
# Usage: bash demo/run-local.sh   (N8N can point to another n8n command)
cd "$(dirname "$0")/.." || exit 1
mkdir -p .local/n8n

export N8N_USER_FOLDER="$PWD/.local/n8n"
export N8N_LISTEN_ADDRESS=127.0.0.1
export N8N_PORT=5678
export N8N_DIAGNOSTICS_ENABLED=false
export N8N_VERSION_NOTIFICATIONS_ENABLED=false
export N8N_PERSONALIZATION_ENABLED=false
export GENERIC_TIMEZONE=Africa/Tunis

exec ${N8N:-npx n8n} start
