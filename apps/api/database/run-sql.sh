#!/usr/bin/env bash

set -euo pipefail

if [[ $# -ne 1 ]]; then
    echo "Usage: $0 <sql-file>"
    exit 1
fi

SQL_FILE="$1"

if [[ ! -f "$SQL_FILE" ]]; then
    echo "File not found: $SQL_FILE"
    exit 1
fi

echo "Executing $SQL_FILE"

docker exec -i caseflow-postgres \
    psql \
    -X \
    -v ON_ERROR_STOP=1 \
    -v VERBOSITY=verbose \
    -U caseflow_user \
    -d caseflow \
    < "$SQL_FILE"

echo "Executed successfully."