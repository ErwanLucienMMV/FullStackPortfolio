#!/usr/bin/env bash
set -Eeuo pipefail
if (($# == 0)); then
    echo 'Usage: bash scripts/scan-images.sh IMAGE [IMAGE ...]' >&2
    exit 1
fi
scanner=$(docker build --quiet -f scripts/Dockerfile.security .)
for image in "$@"; do
    docker run --rm \
        --mount type=bind,source=/var/run/docker.sock,target=/var/run/docker.sock,readonly \
        --mount type=volume,source=portfolio-security-db,target=/root/.cache/trivy \
        "$scanner" image --scanners vuln --severity HIGH,CRITICAL \
        --ignore-unfixed --exit-code 1 "$image"
done
