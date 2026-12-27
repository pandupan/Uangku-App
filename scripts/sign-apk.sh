#!/usr/bin/env bash
# Menandatangani APK dengan kunci rilis UangKU, lalu memastikan sertifikatnya benar.
# Pemakaian: sign-apk.sh <masukan.apk> <keluaran.apk>
# Lingkungan: KEYSTORE_BASE64, KEYSTORE_PASSWORD, SIDIK_JARI, ANDROID_HOME
set -euo pipefail

apksigner=$(find "$ANDROID_HOME/build-tools" -maxdepth 2 -name apksigner | sort -V | tail -n 1)
keystore=$(mktemp)
trap 'rm -f "$keystore"' EXIT
printf '%s' "$KEYSTORE_BASE64" | tr -d '[:space:]' | base64 --decode > "$keystore"

"$apksigner" sign --ks "$keystore" --ks-key-alias uangku --ks-pass env:KEYSTORE_PASSWORD \
  --v4-signing-enabled false --out "$2" "$1"

sertifikat=$("$apksigner" verify --print-certs "$2" | sed -n 's/.*certificate SHA-256 digest: //p')
if [ "$sertifikat" != "$SIDIK_JARI" ]; then
  echo "::error::APK tidak ditandatangani dengan kunci rilis UangKU. Periksa secret ANDROID_KEYSTORE_BASE64."
  exit 1
fi
echo "Tanda tangan cocok."
